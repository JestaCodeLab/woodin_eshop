<?php
/**
 * Plugin Name: Woodin fix featured images (one-off)
 * Description: Run once after moving posts from the old WordPress. Posts that arrived pointing at an image which does not exist here get that image downloaded from the old site and set as their featured image. Delete this file when it reports nothing left to fix.
 * Version: 1.0.0
 *
 * INSTALL: upload to wp-content/mu-plugins/ on the NEW site (shop.woodinfashion.com), open Tools > Fix featured images and press the button.
 * The OLD site must still be online. Optional, in wp-config.php: define('WOODIN_OLD_SITE', 'https://cms.woodinfashion.store');
 *
 * Safe to run again: posts that already have a working featured image are skipped, and a run stops after about 20 seconds
 * (the old site is slow), so press the button again until it says nothing is left.
 */

if (!defined('ABSPATH')) {
    exit;
}

function woodin_ffi_old_site()
{
    return rtrim(defined('WOODIN_OLD_SITE') ? WOODIN_OLD_SITE : 'https://cms.woodinfashion.store', '/');
}

/** Posts whose featured image id points at nothing here. */
function woodin_ffi_broken_posts()
{
    $broken = [];
    $posts  = get_posts(['post_type' => 'post', 'post_status' => 'any', 'numberposts' => -1, 'meta_key' => '_thumbnail_id', 'suppress_filters' => true]);
    foreach ($posts as $p) {
        $thumb = (int) get_post_meta($p->ID, '_thumbnail_id', true);
        if ($thumb > 0 && get_post_type($thumb) !== 'attachment') {
            $broken[$p->ID] = $thumb;
        }
    }
    return $broken;
}

/**
 * Fixes as many posts as fit in $seconds. Returns ['fixed' => [...], 'failed' => [...], 'left' => n].
 * $broken: post id => old image id.
 */
function woodin_ffi_run(array $broken, $seconds = 20)
{
    $start  = time();
    $done   = []; // old image id => new attachment id (a picture used by several posts is downloaded once)
    $result = ['fixed' => [], 'failed' => [], 'left' => 0];

    foreach ($broken as $post_id => $old_id) {
        if (time() - $start >= $seconds) {
            $result['left']++;
            continue;
        }
        if (!isset($done[$old_id])) {
            $new = woodin_ffi_copy_image($old_id, $post_id);
            if (is_wp_error($new)) {
                $result['failed'][$post_id] = $new->get_error_message();
                continue;
            }
            $done[$old_id] = $new;
        }
        set_post_thumbnail($post_id, $done[$old_id]);
        $result['fixed'][$post_id] = $done[$old_id];
    }
    return $result;
}

/** Downloads one image from the old site's media library and adds it to this one. Returns the new attachment id. */
function woodin_ffi_copy_image($old_id, $post_id)
{
    $res  = wp_remote_get(woodin_ffi_old_site() . '/wp-json/wp/v2/media/' . (int) $old_id . '?_fields=source_url,alt_text,title', ['timeout' => 30]);
    $body = is_wp_error($res) ? null : json_decode(wp_remote_retrieve_body($res), true);
    if (empty($body['source_url'])) {
        return new WP_Error('woodin_ffi_old', 'The old site has no image ' . (int) $old_id . ' (is it online?).');
    }

    $tmp = download_url($body['source_url'], 60);
    if (is_wp_error($tmp)) {
        return $tmp;
    }
    $file = ['name' => basename(parse_url($body['source_url'], PHP_URL_PATH)), 'tmp_name' => $tmp];
    $id   = media_handle_sideload($file, $post_id, isset($body['title']['rendered']) ? wp_strip_all_tags($body['title']['rendered']) : '');
    if (is_wp_error($id)) {
        @unlink($tmp);
        return $id;
    }
    if (!empty($body['alt_text'])) {
        update_post_meta($id, '_wp_attachment_image_alt', $body['alt_text']);
    }
    return $id;
}

add_action('admin_menu', function () {
    add_management_page('Fix featured images', 'Fix featured images', 'manage_options', 'woodin-fix-featured-images', function () {
        require_once ABSPATH . 'wp-admin/includes/file.php';
        require_once ABSPATH . 'wp-admin/includes/media.php';
        require_once ABSPATH . 'wp-admin/includes/image.php';

        echo '<div class="wrap"><h1>Fix featured images</h1>';
        if (isset($_POST['woodin_ffi_run'])) {
            check_admin_referer('woodin_ffi');
            $r = woodin_ffi_run(woodin_ffi_broken_posts());
            echo '<div class="notice notice-success"><p>Fixed ' . count($r['fixed']) . ' post(s).' . ($r['left'] ? ' ' . (int) $r['left'] . ' more to go: press the button again.' : '') . '</p></div>';
            foreach ($r['failed'] as $pid => $msg) {
                echo '<div class="notice notice-error"><p>Post ' . (int) $pid . ' (' . esc_html(get_the_title($pid)) . '): ' . esc_html($msg) . '</p></div>';
            }
        }
        $left = count(woodin_ffi_broken_posts());
        echo '<p>' . ($left ? '<strong>' . (int) $left . '</strong> post(s) point at a featured image that does not exist on this site.' : 'Nothing left to fix. You can delete this file now.') . '</p>';
        if ($left) {
            echo '<form method="post">';
            wp_nonce_field('woodin_ffi');
            echo '<p>Images are downloaded from <code>' . esc_html(woodin_ffi_old_site()) . '</code>, which must still be online.</p>';
            echo '<button type="submit" name="woodin_ffi_run" value="1" class="button button-primary button-large">Fix featured images</button></form>';
        }
        echo '</div>';
    });
});
