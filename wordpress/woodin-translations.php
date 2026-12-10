<?php
/**
 * Plugin Name: Woodin translations
 * Description: Adds a "Translations" menu where the shop team edits the eshop's English and French text, page by page, and switches French on or off. Read by the eshop through /wp-json/woodin/v1/translations.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ on the site the eshop reads its catalogue from (WC_STORE_URL).
 * Must-use plugins load automatically; there is nothing to activate.
 *
 * SETTINGS (optional, in wp-config.php):
 *   define('WOODIN_SHOP_URL', 'https://www.woodinfashion.store');   // where the eshop lives
 *
 * HOW IT WORKS: the list of text comes from the eshop itself ({shop}/api/translations/catalog). Only what you CHANGE
 * is stored here; everything else keeps the eshop's built-in wording. Changes appear within about 5 minutes.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_TR_OPTION   = 'woodin_translations';
const WOODIN_TR_SETTINGS = 'woodin_translation_settings';
const WOODIN_TR_CAP      = 'edit_pages'; // editors, shop managers, administrators

function woodin_tr_shop_url()
{
    return rtrim(defined('WOODIN_SHOP_URL') ? WOODIN_SHOP_URL : 'https://www.woodinfashion.store', '/');
}

function woodin_tr_saved()
{
    $saved = get_option(WOODIN_TR_OPTION, []);
    return [
        'en' => isset($saved['en']) && is_array($saved['en']) ? $saved['en'] : [],
        'fr' => isset($saved['fr']) && is_array($saved['fr']) ? $saved['fr'] : [],
    ];
}

function woodin_tr_settings()
{
    $s = get_option(WOODIN_TR_SETTINGS, []);
    return [
        'french'  => !isset($s['french']) || (bool) $s['french'],
        'welcome' => !isset($s['welcome']) || (bool) $s['welcome'],
    ];
}

/** The eshop's list of text, grouped by page. Cached 5 minutes; the last good copy is kept if the shop is down. */
function woodin_tr_catalog($refresh = false)
{
    $cached = get_transient('woodin_tr_catalog');
    if (!$refresh && is_array($cached)) {
        return $cached;
    }
    $res  = wp_remote_get(woodin_tr_shop_url() . '/api/translations/catalog', ['timeout' => 15]);
    $body = !is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200 ? json_decode(wp_remote_retrieve_body($res), true) : null;
    if (isset($body['pages']) && is_array($body['pages'])) {
        set_transient('woodin_tr_catalog', $body['pages'], 5 * MINUTE_IN_SECONDS);
        update_option('woodin_tr_catalog_backup', $body['pages'], false);
        return $body['pages'];
    }
    return get_option('woodin_tr_catalog_backup', []);
}

add_action('admin_menu', function () {
    add_menu_page('Translations', 'Translations', WOODIN_TR_CAP, 'woodin-translations', 'woodin_tr_pages_screen', 'dashicons-translation', 21);
    add_submenu_page('woodin-translations', 'Translations: pages', 'Pages', WOODIN_TR_CAP, 'woodin-translations', 'woodin_tr_pages_screen');
    add_submenu_page('woodin-translations', 'Translations: settings', 'Settings', WOODIN_TR_CAP, 'woodin-translations-settings', 'woodin_tr_settings_screen');
});

/** {name}-style placeholders in a sentence, sorted. */
function woodin_tr_placeholders($text)
{
    preg_match_all('/\{\w+\}/', $text, $m);
    $found = $m[0];
    sort($found);
    return $found;
}

/** Plain text only: no HTML. Unlike sanitize_text_field it leaves characters such as % and < alone. */
function woodin_tr_clean($value)
{
    return trim(preg_replace('/\s+/u', ' ', wp_check_invalid_utf8((string) $value)));
}

function woodin_tr_save(array $strings)
{
    $saved    = woodin_tr_saved();
    $posted   = isset($_POST['tr']) && is_array($_POST['tr']) ? wp_unslash($_POST['tr']) : [];
    $rejected = [];

    foreach ($strings as $s) {
        $id = md5($s['en']);
        if (!isset($posted[$id])) {
            continue;
        }
        foreach (['en', 'fr'] as $lang) {
            $value   = woodin_tr_clean($posted[$id][$lang] ?? '');
            $default = $s[$lang];
            if ($value === '' || $value === $default) {
                unset($saved[$lang][$s['en']]); // back to the built-in wording
            } elseif (woodin_tr_placeholders($value) !== woodin_tr_placeholders($default)) {
                $rejected[] = $default; // a missing {amount} would break the sentence on the shop
            } else {
                $saved[$lang][$s['en']] = $value;
            }
        }
    }

    update_option(WOODIN_TR_OPTION, $saved, false);
    return $rejected;
}

function woodin_tr_pages_screen()
{
    if (!current_user_can(WOODIN_TR_CAP)) {
        return;
    }
    $pages = woodin_tr_catalog(isset($_GET['refresh']));
    $base  = admin_url('admin.php?page=woodin-translations');

    echo '<div class="wrap"><h1>Translations</h1>';
    if (!$pages) {
        echo '<div class="notice notice-error"><p>Could not read the list of text from the shop at <code>' . esc_html(woodin_tr_shop_url()) . '</code>. Check that the shop is online (or set <code>WOODIN_SHOP_URL</code> in wp-config.php), then <a href="' . esc_url($base . '&refresh=1') . '">try again</a>.</p></div></div>';
        return;
    }

    $index = isset($_GET['section']) ? (int) $_GET['section'] : -1;
    if (!isset($pages[$index])) {
        $saved = woodin_tr_saved();
        echo '<p>Choose a page to see its English and French text. <a href="' . esc_url($base . '&refresh=1') . '">Refresh the list</a></p>';
        echo '<table class="widefat striped" style="max-width:720px"><thead><tr><th>Page</th><th>Texts</th><th>Changed by you</th></tr></thead><tbody>';
        foreach ($pages as $i => $p) {
            $changed = 0;
            foreach ($p['strings'] as $s) {
                if (isset($saved['en'][$s['en']]) || isset($saved['fr'][$s['en']])) {
                    $changed++;
                }
            }
            echo '<tr><td><a href="' . esc_url($base . '&section=' . $i) . '"><strong>' . esc_html($p['title']) . '</strong></a></td><td>' . count($p['strings']) . '</td><td>' . ($changed ? (int) $changed : '–') . '</td></tr>';
        }
        echo '</tbody></table></div>';
        return;
    }

    $page = $pages[$index];
    if (isset($_POST['woodin_tr_save'])) {
        check_admin_referer('woodin_tr_save');
        $rejected = woodin_tr_save($page['strings']);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
        if ($rejected) {
            echo '<div class="notice notice-warning"><p>Not saved, because the words in {curly brackets} must stay exactly as they are:</p><ul style="list-style:disc;margin-left:20px">';
            foreach ($rejected as $text) {
                echo '<li>' . esc_html($text) . '</li>';
            }
            echo '</ul></div>';
        }
    }

    $saved = woodin_tr_saved();
    echo '<p><a href="' . esc_url($base) . '">&larr; All pages</a></p><h2>' . esc_html($page['title']) . '</h2>';
    echo '<p>Edit either column and press Save. Keep words in {curly brackets}: the shop fills them in. Clear a box to return to the original text.</p>';
    echo '<p><input type="search" id="woodin-tr-filter" placeholder="Find text on this page" class="regular-text"></p>';
    echo '<form method="post" action="' . esc_url($base . '&section=' . $index) . '">';
    wp_nonce_field('woodin_tr_save');
    echo '<table class="widefat striped" id="woodin-tr-table"><thead><tr><th style="width:50%">English</th><th style="width:50%">French</th></tr></thead><tbody>';
    foreach ($page['strings'] as $s) {
        $id = md5($s['en']);
        echo '<tr>';
        foreach (['en' => 'English', 'fr' => 'French'] as $lang => $label) {
            $value = $saved[$lang][$s['en']] ?? $s[$lang];
            $rows  = max(1, (int) ceil(strlen($value) / 70));
            echo '<td><textarea name="tr[' . esc_attr($id) . '][' . esc_attr($lang) . ']" aria-label="' . esc_attr($label . ': ' . $s['en']) . '" rows="' . (int) $rows . '" style="width:100%">' . esc_textarea($value) . '</textarea></td>';
        }
        echo '</tr>';
    }
    echo '</tbody></table>';
    echo '<p style="position:sticky;bottom:0;background:#f0f0f1;padding:12px 0"><button type="submit" name="woodin_tr_save" value="1" class="button button-primary button-large">Save changes</button></p>';
    echo '</form></div>';
    // Hides rows that do not contain the search text. Hidden rows are still saved.
    echo "<script>document.getElementById('woodin-tr-filter').addEventListener('input',function(){var q=this.value.toLowerCase();document.querySelectorAll('#woodin-tr-table tbody tr').forEach(function(r){var t=Array.prototype.map.call(r.querySelectorAll('textarea'),function(a){return a.value}).join(' ').toLowerCase();r.style.display=t.indexOf(q)>-1?'':'none'})})</script>";
}

function woodin_tr_settings_screen()
{
    if (!current_user_can(WOODIN_TR_CAP)) {
        return;
    }
    echo '<div class="wrap"><h1>Translation settings</h1>';
    if (isset($_POST['woodin_tr_settings'])) {
        check_admin_referer('woodin_tr_settings');
        update_option(WOODIN_TR_SETTINGS, ['french' => !empty($_POST['french']), 'welcome' => !empty($_POST['welcome'])], false);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
    }
    $s = woodin_tr_settings();
    echo '<form method="post">';
    wp_nonce_field('woodin_tr_settings');
    echo '<table class="form-table"><tbody>';
    echo '<tr><th scope="row">French</th><td><label><input type="checkbox" name="french" value="1"' . checked($s['french'], true, false) . '> Offer French on the shop (shows the EN | FR switch)</label></td></tr>';
    echo '<tr><th scope="row">Welcome window</th><td><label><input type="checkbox" name="welcome" value="1"' . checked($s['welcome'], true, false) . '> Ask first-time visitors to choose a language</label></td></tr>';
    echo '</tbody></table><p><button type="submit" name="woodin_tr_settings" value="1" class="button button-primary">Save settings</button></p></form></div>';
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/translations */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/translations', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $saved = woodin_tr_saved();
            return rest_ensure_response([
                'en'       => (object) $saved['en'],
                'fr'       => (object) $saved['fr'],
                'settings' => woodin_tr_settings(),
            ]);
        },
    ]);
});
