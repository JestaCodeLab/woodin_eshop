<?php
/**
 * Plugin Name: Woodin home fabrics section
 * Description: Adds Home > Fabrics, where staff edit the brown "The print is the story" section on the eshop home page: its text, its button, and the two tall tiles on the right (photo, small line, title, link). Read by the eshop through /wp-json/woodin/v1/home-fabrics.
 * Version: 1.0.0
 *
 * INSTALL: upload to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 *
 * HOW STAFF USE IT: WordPress admin > Home > Fabrics. Change anything and press Save; changes appear within about 5 minutes.
 *   - Tiles: give each tile a photo. A tile without a photo is not shown. If NO tile has a photo, the eshop shows two fabrics from
 *     the catalogue instead.
 *   - Clear a text box to hide that line (the headline and button text fall back to the standard wording when empty).
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_HF_OPTION = 'woodin_home_fabrics';

add_action('after_setup_theme', function () {
    add_image_size('woodin_fabric_tile', 1000, 1400, false);
});

function woodin_hf_defaults()
{
    return [
        'eyebrow'      => 'Fabrics',
        'heading'      => 'The print is the story.',
        'highlight'    => 'story',
        'text'         => 'Shop Woodin prints by the piece and have them tailored your way. Every print online, with stock checked at your nearest store.',
        'button_label' => 'Shop fabrics',
        'button_url'   => '/shop?cat=fabrics',
        'tiles'        => [
            1 => ['image' => 0, 'eyebrow' => '', 'title' => '', 'button_label' => 'Shop now', 'url' => ''],
            2 => ['image' => 0, 'eyebrow' => '', 'title' => '', 'button_label' => 'Shop now', 'url' => ''],
        ],
    ];
}

/** Saved values over the defaults. A key that was never saved keeps its default; one saved empty stays empty. */
function woodin_hf_get()
{
    $d     = woodin_hf_defaults();
    $saved = get_option(WOODIN_HF_OPTION, []);
    $saved = is_array($saved) ? $saved : [];
    $out   = array_merge($d, array_intersect_key($saved, $d));
    foreach ([1, 2] as $n) {
        $tile            = isset($saved['tiles'][$n]) && is_array($saved['tiles'][$n]) ? $saved['tiles'][$n] : [];
        $out['tiles'][$n] = array_merge($d['tiles'][$n], array_intersect_key($tile, $d['tiles'][$n]));
    }
    return $out;
}

/** A site path ("/shop?cat=fabrics") or an https URL; anything else is dropped. */
function woodin_hf_link($raw)
{
    $raw = trim(sanitize_text_field((string) $raw));
    return (($raw !== '' && preg_match('#^/(?![/\\\\])#', $raw)) || stripos($raw, 'https://') === 0) ? $raw : '';
}

add_action('admin_enqueue_scripts', function ($hook) {
    if (strpos((string) $hook, 'woodin-home-fabrics') !== false) {
        wp_enqueue_media();
    }
});

add_action('admin_menu', function () {
    if (function_exists('woodin_admin_parent')) {
        add_submenu_page(woodin_admin_parent('home'), 'Home: fabrics section', 'Fabrics', 'edit_pages', 'woodin-home-fabrics', 'woodin_hf_screen');
    } else {
        add_menu_page('Home: fabrics section', 'Home fabrics', 'edit_pages', 'woodin-home-fabrics', 'woodin_hf_screen', 'dashicons-admin-home', 25);
    }
}, 12); // after "Featured looks", the order they appear on the home page

function woodin_hf_input($name, $label, $value, $placeholder = '', $max = 200, $hint = '')
{
    printf(
        '<p><label for="%1$s"><strong>%2$s</strong></label><br><input type="text" class="large-text" id="%1$s" name="%1$s" value="%3$s" placeholder="%4$s" maxlength="%5$d" />%6$s</p>',
        esc_attr($name), esc_html($label), esc_attr($value), esc_attr($placeholder), (int) $max,
        $hint ? '<span class="description">' . esc_html($hint) . '</span>' : ''
    );
}

function woodin_hf_screen()
{
    if (!current_user_can('edit_pages')) {
        return;
    }
    echo '<div class="wrap"><h1>Home: fabrics section</h1>';

    if (isset($_POST['woodin_hf_save'])) {
        check_admin_referer('woodin_hf_save');
        $p     = wp_unslash($_POST);
        $d     = woodin_hf_defaults();
        $heading = trim(sanitize_text_field($p['hf_heading'] ?? ''));
        $label   = trim(sanitize_text_field($p['hf_button_label'] ?? ''));
        $new   = [
            'eyebrow'      => sanitize_text_field($p['hf_eyebrow'] ?? ''),
            'heading'      => $heading !== '' ? $heading : $d['heading'],
            'highlight'    => sanitize_text_field($p['hf_highlight'] ?? ''),
            'text'         => sanitize_textarea_field($p['hf_text'] ?? ''),
            'button_label' => $label !== '' ? $label : $d['button_label'],
            'button_url'   => woodin_hf_link($p['hf_button_url'] ?? '') ?: $d['button_url'],
            'tiles'        => [],
        ];
        foreach ([1, 2] as $n) {
            $img                = isset($p["hf_t{$n}_image"]) ? absint($p["hf_t{$n}_image"]) : 0;
            $tlabel             = trim(sanitize_text_field($p["hf_t{$n}_label"] ?? ''));
            $new['tiles'][$n] = [
                'image'        => ($img && wp_attachment_is_image($img)) ? $img : 0,
                'eyebrow'      => sanitize_text_field($p["hf_t{$n}_eyebrow"] ?? ''),
                'title'        => sanitize_text_field($p["hf_t{$n}_title"] ?? ''),
                'button_label' => $tlabel !== '' ? $tlabel : $d['tiles'][$n]['button_label'],
                'url'          => woodin_hf_link($p["hf_t{$n}_url"] ?? ''),
            ];
        }
        update_option(WOODIN_HF_OPTION, $new, false);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
    }

    $v = woodin_hf_get();
    echo '<form method="post">';
    wp_nonce_field('woodin_hf_save');

    echo '<h2>Text on the left</h2>';
    woodin_hf_input('hf_eyebrow', 'Small line above the headline', $v['eyebrow'], 'Fabrics', 60);
    woodin_hf_input('hf_heading', 'Headline', $v['heading'], 'The print is the story.', 100);
    woodin_hf_input('hf_highlight', 'Word shown in gold italics (optional)', $v['highlight'], 'story', 40, 'Must appear in the headline exactly as written.');
    printf('<p><label for="hf_text"><strong>Description</strong></label><br><textarea class="large-text" rows="4" id="hf_text" name="hf_text" maxlength="300">%s</textarea></p>', esc_textarea($v['text']));
    echo '<table class="form-table"><tr><td style="padding:0 20px 0 0">';
    woodin_hf_input('hf_button_label', 'Button text', $v['button_label'], 'Shop fabrics', 40);
    echo '</td><td style="padding:0">';
    woodin_hf_input('hf_button_url', 'Button link', $v['button_url'], '/shop?cat=fabrics', 300, 'A page on the eshop such as /shop?cat=fabrics, or a full https:// address.');
    echo '</td></tr></table>';

    echo '<h2>The two tiles on the right</h2><p class="description">Tall photos side by side. A tile without a photo is not shown. With no photos at all, two fabrics from the catalogue are shown.</p>';
    echo '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;max-width:1000px">';
    foreach ([1, 2] as $n) {
        $t = $v['tiles'][$n];
        echo '<div style="background:#fff;border:1px solid #c3c4c7;padding:16px"><h3 style="margin-top:0">' . ($n === 1 ? 'Left tile' : 'Right tile') . '</h3>';
        echo '<div id="hf_t' . $n . '_preview" style="margin-bottom:8px">' . ($t['image'] ? wp_get_attachment_image($t['image'], [160, 200]) : '') . '</div>';
        printf('<input type="hidden" id="hf_t%1$d_image" name="hf_t%1$d_image" value="%2$d" />', $n, (int) $t['image']);
        echo '<p><button type="button" class="button hf-pick" data-n="' . $n . '">Choose photo</button> <button type="button" class="button-link hf-clear" data-n="' . $n . '"' . ($t['image'] ? '' : ' style="display:none"') . '>Remove</button></p>';
        woodin_hf_input("hf_t{$n}_eyebrow", 'Small line (optional)', $t['eyebrow'], 'TENDRESSE DE WOODIN', 60);
        woodin_hf_input("hf_t{$n}_title", 'Title', $t['title'], '83000A-3', 60);
        woodin_hf_input("hf_t{$n}_label", 'Button text', $t['button_label'], 'Shop now', 40);
        woodin_hf_input("hf_t{$n}_url", 'Link', $t['url'], '/product/83000a-3', 300, 'Where the tile and its button go. Leave empty for no link.');
        echo '</div>';
    }
    echo '</div>';
    echo '<p style="margin-top:20px"><button type="submit" name="woodin_hf_save" value="1" class="button button-primary button-large">Save changes</button></p></form></div>';

    echo '<script>jQuery(function ($) {
        var frames = {};
        $(".hf-pick").on("click", function (e) {
            e.preventDefault();
            var n = $(this).data("n");
            frames[n] = frames[n] || wp.media({ title: "Tile photo", button: { text: "Use this photo" }, library: { type: "image" }, multiple: false });
            frames[n].off("select").on("select", function () {
                var a = frames[n].state().get("selection").first().toJSON();
                $("#hf_t" + n + "_image").val(a.id);
                var u = (a.sizes && a.sizes.thumbnail) ? a.sizes.thumbnail.url : a.url;
                $("#hf_t" + n + "_preview").html("<img src=\"" + u + "\" style=\"max-width:160px;height:auto\" alt=\"\">");
                $(".hf-clear[data-n=" + n + "]").show();
            });
            frames[n].open();
        });
        $(".hf-clear").on("click", function () { var n = $(this).data("n"); $("#hf_t" + n + "_image").val(0); $("#hf_t" + n + "_preview").empty(); $(this).hide(); });
    });</script>';
}

/** [url, width, height, alt] for an attachment id, or null when it is not an image. */
function woodin_hf_image($id)
{
    if (!$id || !wp_attachment_is_image($id)) {
        return null;
    }
    $src = wp_get_attachment_image_src($id, 'woodin_fabric_tile');
    return $src ? ['url' => $src[0], 'width' => (int) $src[1], 'height' => (int) $src[2], 'alt' => (string) get_post_meta($id, '_wp_attachment_image_alt', true)] : null;
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/home-fabrics */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/home-fabrics', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $v     = woodin_hf_get();
            $tiles = [];
            foreach ([1, 2] as $n) {
                $t   = $v['tiles'][$n];
                $img = woodin_hf_image((int) $t['image']);
                if (!$img) {
                    continue; // a tile without a photo is not shown
                }
                $tiles[] = ['image' => $img, 'eyebrow' => $t['eyebrow'], 'title' => $t['title'], 'buttonLabel' => $t['button_label'], 'url' => $t['url']];
            }
            return rest_ensure_response([
                'eyebrow'     => $v['eyebrow'],
                'heading'     => $v['heading'],
                'highlight'   => $v['highlight'],
                'text'        => $v['text'],
                'buttonLabel' => $v['button_label'],
                'buttonUrl'   => $v['button_url'],
                'tiles'       => $tiles,
            ]);
        },
    ]);
});
