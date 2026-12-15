<?php
/**
 * Plugin Name: Woodin push notifications
 * Description: Web push notifications for the Woodin eshop, run entirely from WordPress. Stores who turned notifications on, lets staff write and send an announcement (Shop > Notifications), and sends order updates (shipped, ready for collection, delivered) to the customer's phone or browser.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 * Needs the same WOODIN_LOGIN_SECRET in wp-config.php as woodin-customer-login.php (the eshop uses it to pass subscriptions on).
 * Needs PHP 7.3 or newer with the OpenSSL extension (every normal host has it).
 *
 * HOW STAFF USE IT: WordPress admin > Shop > Notifications. Write a title, a message and (optionally) a page to open, then
 * Send. It goes to everyone who turned notifications on. Order updates are sent on their own when you set an order to
 * Shipped, Ready for collection or Completed (only to customers who are signed in and turned notifications on).
 *
 * HOW IT WORKS: the keys that identify the shop to the browsers' push services (VAPID) are created the first time they are needed and
 * kept in the database (option woodin_push_vapid). The public half is served at /wp-json/woodin/v1/push-key; the private half never leaves WordPress.
 * Messages are encrypted and delivered here, so no extra service or Node package is involved.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_PUSH_DB_VERSION = '1';
const WOODIN_PUSH_BATCH      = 40; // subscriptions per run

/* ---------------------------------------------------------------- helpers */

function woodin_push_b64u($bin)
{
    return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
}

function woodin_push_unb64u($s)
{
    return base64_decode(strtr((string) $s, '-_', '+/') . str_repeat('=', (4 - strlen((string) $s) % 4) % 4), true);
}

function woodin_push_table()
{
    global $wpdb;
    return $wpdb->prefix . 'woodin_push_subs';
}

function woodin_push_shop_url()
{
    return function_exists('woodin_email_shop_url') ? woodin_email_shop_url() : home_url();
}

/** Creates the table on first use and whenever the plugin's version changes. */
function woodin_push_install()
{
    if (get_option('woodin_push_db') === WOODIN_PUSH_DB_VERSION) {
        return;
    }
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table   = woodin_push_table();
    $charset = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE $table (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        endpoint_hash char(64) NOT NULL,
        endpoint text NOT NULL,
        p256dh varchar(120) NOT NULL,
        auth varchar(40) NOT NULL,
        customer_id bigint(20) unsigned NOT NULL DEFAULT 0,
        created_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY endpoint_hash (endpoint_hash),
        KEY customer_id (customer_id)
    ) $charset;");
    update_option('woodin_push_db', WOODIN_PUSH_DB_VERSION, false);
}
add_action('init', 'woodin_push_install');

/* ------------------------------------------------------------ VAPID keys */

/** ['private' => PEM, 'public' => 65-byte point as base64url], created once. */
function woodin_push_vapid()
{
    $saved = get_option('woodin_push_vapid');
    if (is_array($saved) && !empty($saved['private']) && !empty($saved['public'])) {
        return $saved;
    }
    $key = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
    if (!$key) {
        return null;
    }
    openssl_pkey_export($key, $pem);
    $d = openssl_pkey_get_details($key);
    $public = "\x04" . str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT);
    $saved = ['private' => $pem, 'public' => woodin_push_b64u($public)];
    update_option('woodin_push_vapid', $saved, false); // autoload off: it is a secret
    return $saved;
}

/** ES256 signature in the raw r||s form JWT wants (OpenSSL gives DER). */
function woodin_push_es256($data, $pem)
{
    if (!openssl_sign($data, $der, $pem, OPENSSL_ALGO_SHA256)) {
        return null;
    }
    $off = 3;                         // 30 len 02
    $rLen = ord($der[$off]);
    $r = substr($der, $off + 1, $rLen);
    $off += 1 + $rLen + 1;            // 02
    $sLen = ord($der[$off]);
    $s = substr($der, $off + 1, $sLen);
    $fix = function ($n) {
        $n = ltrim($n, "\0");
        return str_pad($n, 32, "\0", STR_PAD_LEFT);
    };
    return $fix($r) . $fix($s);
}

function woodin_push_vapid_header($endpoint)
{
    $v = woodin_push_vapid();
    if (!$v) {
        return null;
    }
    $p = wp_parse_url($endpoint);
    if (empty($p['scheme']) || empty($p['host'])) {
        return null;
    }
    $aud = $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '');
    $head   = woodin_push_b64u(wp_json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
    $claims = woodin_push_b64u(wp_json_encode(['aud' => $aud, 'exp' => time() + 12 * 3600, 'sub' => 'mailto:' . get_option('admin_email')]));
    $sig    = woodin_push_es256("$head.$claims", $v['private']);
    if ($sig === null) {
        return null;
    }
    return 'vapid t=' . "$head.$claims." . woodin_push_b64u($sig) . ', k=' . $v['public'];
}

/* ------------------------------------------------- encryption (RFC 8291) */

/** The raw 65-byte point wrapped as a PEM public key, so OpenSSL can use it for the key agreement. */
function woodin_push_peer_key($point)
{
    $spki = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $point;
    return openssl_pkey_get_public("-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($spki), 64, "\n") . "-----END PUBLIC KEY-----\n");
}

/** aes128gcm body for one subscription, or null when its keys are unusable. */
function woodin_push_encrypt($payload, $p256dh_b64u, $auth_b64u)
{
    $uaPublic = woodin_push_unb64u($p256dh_b64u);
    $authSecret = woodin_push_unb64u($auth_b64u);
    if ($uaPublic === false || strlen($uaPublic) !== 65 || $uaPublic[0] !== "\x04" || $authSecret === false || strlen($authSecret) < 8) {
        return null;
    }
    $peer = woodin_push_peer_key($uaPublic);
    $eph  = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);
    if (!$peer || !$eph) {
        return null;
    }
    $d = openssl_pkey_get_details($eph);
    $asPublic = "\x04" . str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT) . str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT);
    $shared = openssl_pkey_derive($peer, $eph, 32);
    if ($shared === false) {
        return null;
    }
    $salt   = random_bytes(16);
    $ikm    = hash_hkdf('sha256', $shared, 32, "WebPush: info\0" . $uaPublic . $asPublic, $authSecret);
    $cek    = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt);
    $nonce  = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt);
    $tag    = '';
    $cipher = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
    if ($cipher === false) {
        return null;
    }
    return $salt . pack('N', 4096) . chr(65) . $asPublic . $cipher . $tag;
}

/* ---------------------------------------------------------------- sending */

/**
 * Sends one message to one subscription row. Returns 'sent', 'gone' (the browser no longer wants it: delete it) or 'failed'.
 */
function woodin_push_send_one($sub, $message)
{
    $body = woodin_push_encrypt(wp_json_encode($message), $sub->p256dh, $sub->auth);
    $auth = woodin_push_vapid_header($sub->endpoint);
    if ($body === null || $auth === null) {
        return 'gone';
    }
    $res = wp_remote_post($sub->endpoint, [
        'timeout'   => 8,
        'headers'   => [
            'Authorization'    => $auth,
            'Content-Encoding' => 'aes128gcm',
            'Content-Type'     => 'application/octet-stream',
            'TTL'              => (string) (3 * DAY_IN_SECONDS),
            'Urgency'          => 'normal',
        ],
        'body'      => $body,
        'sslverify' => true,
    ]);
    if (is_wp_error($res)) {
        return 'failed';
    }
    $code = (int) wp_remote_retrieve_response_code($res);
    if ($code >= 200 && $code < 300) {
        return 'sent';
    }
    return ($code === 404 || $code === 410) ? 'gone' : 'failed';
}

function woodin_push_delete($id)
{
    global $wpdb;
    $wpdb->delete(woodin_push_table(), ['id' => (int) $id]);
}

/** Builds the payload shown by the service worker. */
function woodin_push_message($title, $body, $url, $tag = 'woodin')
{
    $shop = woodin_push_shop_url();
    $path = '/';
    if ($url !== '') {
        $u = wp_parse_url($url);
        // Only pages of the shop itself.
        $path = (isset($u['path']) ? $u['path'] : '/') . (isset($u['query']) ? '?' . $u['query'] : '');
        if ($path === '' || $path[0] !== '/') {
            $path = '/';
        }
    }
    return [
        'title' => mb_substr($title, 0, 80),
        'body'  => mb_substr($body, 0, 240),
        'url'   => $path,
        'tag'   => $tag,
    ];
}

/** Sends to every subscription of one customer (order updates). Returns the number delivered. */
function woodin_push_send_to_customer($customer_id, $message)
{
    global $wpdb;
    if ((int) $customer_id <= 0) {
        return 0;
    }
    $rows = $wpdb->get_results($wpdb->prepare('SELECT * FROM ' . woodin_push_table() . ' WHERE customer_id = %d LIMIT 10', (int) $customer_id));
    $sent = 0;
    foreach ((array) $rows as $row) {
        $r = woodin_push_send_one($row, $message);
        if ($r === 'sent') {
            $sent++;
        } elseif ($r === 'gone') {
            woodin_push_delete($row->id);
        }
    }
    return $sent;
}

/* ------------------------------------------------------ announcements queue */

function woodin_push_campaigns()
{
    $c = get_option('woodin_push_campaigns', []);
    return is_array($c) ? $c : [];
}

function woodin_push_save_campaigns($list)
{
    update_option('woodin_push_campaigns', array_slice(array_values($list), 0, 12), false);
}

/** Sends the next slice of a campaign; schedules itself again until everyone has been tried. */
function woodin_push_run_batch($campaign_id)
{
    global $wpdb;
    $list = woodin_push_campaigns();
    $i = null;
    foreach ($list as $k => $c) {
        if ($c['id'] === $campaign_id) {
            $i = $k;
            break;
        }
    }
    if ($i === null || $list[$i]['status'] !== 'sending') {
        return;
    }
    $c = $list[$i];
    $rows = $wpdb->get_results($wpdb->prepare('SELECT * FROM ' . woodin_push_table() . ' WHERE id > %d ORDER BY id ASC LIMIT %d', (int) $c['last_id'], WOODIN_PUSH_BATCH));
    $message = woodin_push_message($c['title'], $c['body'], $c['url'], 'woodin-news');
    $started = time();
    foreach ((array) $rows as $row) {
        $r = woodin_push_send_one($row, $message);
        if ($r === 'sent') {
            $c['sent']++;
        } else {
            $c['failed']++;
            if ($r === 'gone') {
                woodin_push_delete($row->id);
            }
        }
        $c['last_id'] = (int) $row->id;
        if (time() - $started > 20) {
            break; // keep inside the PHP time limit; the next run carries on
        }
    }
    $more = $wpdb->get_var($wpdb->prepare('SELECT COUNT(*) FROM ' . woodin_push_table() . ' WHERE id > %d', (int) $c['last_id']));
    if ((int) $more === 0) {
        $c['status'] = 'done';
    }
    $list[$i] = $c;
    woodin_push_save_campaigns($list);
    if ($c['status'] === 'sending') {
        wp_schedule_single_event(time() + 5, 'woodin_push_batch', [$campaign_id]);
    }
}
add_action('woodin_push_batch', 'woodin_push_run_batch');

/* ------------------------------------------------------------ REST routes */

function woodin_push_authorised(WP_REST_Request $req)
{
    if (!defined('WOODIN_LOGIN_SECRET') || strlen(WOODIN_LOGIN_SECRET) < 20) {
        return new WP_Error('woodin_not_configured', 'WOODIN_LOGIN_SECRET is not set in wp-config.php.', ['status' => 503]);
    }
    $given = (string) $req->get_header('x-woodin-secret');
    if ($given === '' || !hash_equals(WOODIN_LOGIN_SECRET, $given)) {
        return new WP_Error('woodin_forbidden', 'Forbidden.', ['status' => 403]);
    }
    return true;
}

add_action('rest_api_init', function () {
    // Public: the shop needs the public key to ask the browser for a subscription.
    register_rest_route('woodin/v1', '/push-key', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $v = woodin_push_vapid();
            return new WP_REST_Response(['key' => $v ? $v['public'] : null], $v ? 200 : 503);
        },
    ]);

    register_rest_route('woodin/v1', '/push-subscribe', [
        'methods'             => 'POST',
        'permission_callback' => 'woodin_push_authorised',
        'callback'            => function (WP_REST_Request $req) {
            global $wpdb;
            woodin_push_install();
            $b        = $req->get_json_params();
            $endpoint = isset($b['endpoint']) ? (string) $b['endpoint'] : '';
            $p256dh   = isset($b['p256dh']) ? (string) $b['p256dh'] : '';
            $auth     = isset($b['auth']) ? (string) $b['auth'] : '';
            if (!preg_match('#^https://#', $endpoint) || strlen($endpoint) > 1000 || !preg_match('/^[A-Za-z0-9_-]{80,100}$/', $p256dh) || !preg_match('/^[A-Za-z0-9_-]{16,32}$/', $auth)) {
                return new WP_REST_Response(['ok' => false], 400);
            }
            $hash = hash('sha256', $endpoint);
            $cid  = isset($b['customer_id']) ? max(0, (int) $b['customer_id']) : 0;
            $table = woodin_push_table();
            $exists = $wpdb->get_var($wpdb->prepare("SELECT id FROM $table WHERE endpoint_hash = %s", $hash));
            if ($exists) {
                // Same browser again (maybe now signed in): keep one row, refresh the keys and owner.
                $wpdb->update($table, ['p256dh' => $p256dh, 'auth' => $auth, 'customer_id' => $cid], ['id' => (int) $exists]);
            } else {
                $wpdb->insert($table, ['endpoint_hash' => $hash, 'endpoint' => $endpoint, 'p256dh' => $p256dh, 'auth' => $auth, 'customer_id' => $cid, 'created_at' => current_time('mysql', true)]);
            }
            return new WP_REST_Response(['ok' => true], 200);
        },
    ]);

    register_rest_route('woodin/v1', '/push-unsubscribe', [
        'methods'             => 'POST',
        'permission_callback' => 'woodin_push_authorised',
        'callback'            => function (WP_REST_Request $req) {
            global $wpdb;
            $b = $req->get_json_params();
            $endpoint = isset($b['endpoint']) ? (string) $b['endpoint'] : '';
            if ($endpoint !== '') {
                $wpdb->delete(woodin_push_table(), ['endpoint_hash' => hash('sha256', $endpoint)]);
            }
            return new WP_REST_Response(['ok' => true], 200);
        },
    ]);
});

/* ------------------------------------------------------------- order updates */

/** One notification per order step, never repeated. */
function woodin_push_order($order_id, $kind)
{
    $order = wc_get_order($order_id);
    if (!$order || !$order->get_customer_id()) {
        return;
    }
    $flag = 'woodin_push_sent_' . $kind;
    if ($order->get_meta($flag)) {
        return;
    }
    $n = $order->get_id();
    $texts = [
        'shipped'    => ['Your order is on its way', "Order #$n has been handed to our courier."],
        'ready'      => ['Ready for collection', "Order #$n is ready. Bring your order number."],
        'completed'  => ['Order delivered', "Order #$n has arrived. Thank you for shopping with Woodin."],
    ];
    if (!isset($texts[$kind])) {
        return;
    }
    $msg  = woodin_push_message($texts[$kind][0], $texts[$kind][1], '/track?order=' . $n, 'woodin-order-' . $n);
    if (woodin_push_send_to_customer($order->get_customer_id(), $msg) > 0) {
        $order->update_meta_data($flag, time());
        $order->save();
    }
}
add_action('woocommerce_order_status_shipped', function ($id) { woodin_push_order($id, 'shipped'); });
add_action('woocommerce_order_status_ready-collection', function ($id) { woodin_push_order($id, 'ready'); });
add_action('woocommerce_order_status_completed', function ($id) { woodin_push_order($id, 'completed'); });

/* ------------------------------------------------------------------ admin */

add_action('admin_menu', function () {
    if (function_exists('woodin_admin_parent')) {
        add_submenu_page(woodin_admin_parent('shop'), 'Notifications', 'Notifications', 'edit_pages', 'woodin-push', 'woodin_push_screen');
    } else {
        add_menu_page('Notifications', 'Notifications', 'edit_pages', 'woodin-push', 'woodin_push_screen', 'dashicons-megaphone', 28);
    }
}, 13);

function woodin_push_screen()
{
    if (!current_user_can('edit_pages')) {
        wp_die('You do not have permission to open this page.');
    }
    woodin_push_install();
    global $wpdb;
    $table = woodin_push_table();
    $notice = '';

    if (isset($_POST['woodin_push_send']) && check_admin_referer('woodin_push_send')) {
        $title = sanitize_text_field(wp_unslash($_POST['push_title'] ?? ''));
        $body  = sanitize_textarea_field(wp_unslash($_POST['push_body'] ?? ''));
        $url   = esc_url_raw(wp_unslash($_POST['push_url'] ?? ''));
        $count = (int) $wpdb->get_var("SELECT COUNT(*) FROM $table");
        if ($title === '' || $body === '') {
            $notice = '<div class="notice notice-error"><p>Write a title and a message first.</p></div>';
        } elseif ($count === 0) {
            $notice = '<div class="notice notice-warning"><p>Nobody has turned notifications on yet, so there is nobody to send to.</p></div>';
        } else {
            $id = wp_generate_uuid4();
            $list = woodin_push_campaigns();
            array_unshift($list, ['id' => $id, 'title' => $title, 'body' => $body, 'url' => $url, 'time' => time(), 'status' => 'sending', 'sent' => 0, 'failed' => 0, 'last_id' => 0, 'total' => $count]);
            woodin_push_save_campaigns($list);
            woodin_push_run_batch($id); // the first slice right now, the rest in the background
            $notice = '<div class="notice notice-success"><p>Sending to ' . (int) $count . ' subscriber' . ($count === 1 ? '' : 's') . '. Larger lists continue in the background.</p></div>';
        }
    }
    if (isset($_POST['woodin_push_continue']) && check_admin_referer('woodin_push_continue')) {
        woodin_push_run_batch(sanitize_text_field(wp_unslash($_POST['campaign'] ?? '')));
        $notice = '<div class="notice notice-success"><p>Sent the next batch.</p></div>';
    }

    $subs      = (int) $wpdb->get_var("SELECT COUNT(*) FROM $table");
    $signedIn  = (int) $wpdb->get_var("SELECT COUNT(*) FROM $table WHERE customer_id > 0");
    $campaigns = woodin_push_campaigns();
    ?>
    <div class="wrap">
        <h1>Notifications</h1>
        <?php echo $notice; // phpcs:ignore WordPress.Security.EscapeOutput ?>
        <p><strong><?php echo (int) $subs; ?></strong> people have notifications on (<?php echo (int) $signedIn; ?> signed in, who also get order updates).</p>

        <h2>Send an announcement</h2>
        <form method="post" style="max-width:560px">
            <?php wp_nonce_field('woodin_push_send'); ?>
            <p><label><strong>Title</strong><br><input type="text" name="push_title" maxlength="80" class="regular-text" style="width:100%" placeholder="New prints are in" required></label></p>
            <p><label><strong>Message</strong><br><textarea name="push_body" maxlength="240" rows="3" style="width:100%" placeholder="Fresh wax prints just landed. Tap to see them." required></textarea></label></p>
            <p><label><strong>Page to open</strong> (optional)<br><input type="url" name="push_url" class="regular-text" style="width:100%" placeholder="<?php echo esc_attr(woodin_push_shop_url()); ?>/shop?section=fabrics"></label><br>
            <span class="description">Leave empty to open the home page. Only the address path is used, so it always opens the shop.</span></p>
            <p><button type="submit" name="woodin_push_send" value="1" class="button button-primary">Send now</button></p>
        </form>

        <h2>Recent announcements</h2>
        <table class="widefat striped" style="max-width:900px">
            <thead><tr><th>When</th><th>Title</th><th>Sent</th><th>Not delivered</th><th></th></tr></thead>
            <tbody>
            <?php if (!$campaigns) : ?>
                <tr><td colspan="5">Nothing sent yet.</td></tr>
            <?php endif; ?>
            <?php foreach ($campaigns as $c) : ?>
                <tr>
                    <td><?php echo esc_html(wp_date('j M Y, H:i', (int) $c['time'])); ?></td>
                    <td><?php echo esc_html($c['title']); ?></td>
                    <td><?php echo (int) $c['sent']; ?> of <?php echo (int) $c['total']; ?></td>
                    <td><?php echo (int) $c['failed']; ?></td>
                    <td>
                        <?php if ($c['status'] === 'sending') : ?>
                            <form method="post" style="display:inline"><?php wp_nonce_field('woodin_push_continue'); ?>
                                <input type="hidden" name="campaign" value="<?php echo esc_attr($c['id']); ?>">
                                <button type="submit" name="woodin_push_continue" value="1" class="button">Sending… send the next batch</button>
                            </form>
                        <?php else : ?>
                            Done
                        <?php endif; ?>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
        <p class="description" style="max-width:700px">"Not delivered" counts people whose browser refused the message or who turned notifications off. They are removed from the list automatically when their browser says so.</p>
    </div>
    <?php
}
