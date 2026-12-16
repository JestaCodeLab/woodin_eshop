<?php
/**
 * Plugin Name: Woodin home featured looks
 * Description: Adds Home > Featured looks, where staff edit the four-tile "Featured looks" section on the eshop home page: its heading and button, and each tile's photo, small line, title, button text and link. Read by the eshop through /wp-json/woodin/v1/home-featured.
 * Version: 1.0.0
 *
 * INSTALL: upload to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 *
 * HOW STAFF USE IT: WordPress admin > Home > Featured looks. Change anything and press Save; changes appear within about 5 minutes.
 *   - The layout is fixed: one tall tile on the left, a wide one and two small ones on the right.
 *   - A tile with no photo chosen keeps the eshop's standard photo for that place.
 *   - A tile with no link is a plain picture (no button). A tile whose link goes to a section hidden under Shop > Menus is left out.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_HFE_OPTION = 'woodin_home_featured';

add_action('after_setup_theme', function () {
    add_image_size('woodin_featured_tile', 1400, 1400, false);
});

function woodin_hfe_tile_names()
{
    return [1 => 'Tall tile (left)', 2 => 'Wide tile (top right)', 3 => 'Small tile (bottom, middle)', 4 => 'Small tile (bottom, right)'];
}

/** These match the eshop's built-in wording, so the section looks the same until staff change something. */
function woodin_hfe_defaults()
{
    return [
        'eyebrow'      => 'Our styles',
        'heading'      => 'Featured looks',
        'button_label' => 'View more',
        'button_url'   => '/shop',
        'tiles'        => [
            1 => ['image' => 0, 'focus' => 'center', 'eyebrow' => 'Ready to wear', 'title' => 'Bold Fusion', 'button_label' => 'Discover more', 'url' => '/shop'],
            2 => ['image' => 0, 'focus' => 'center', 'eyebrow' => 'Men', 'title' => 'Heritage', 'button_label' => 'Shop now', 'url' => '/shop?cat=men'],
            3 => ['image' => 0, 'focus' => 'center', 'eyebrow' => 'Shirts', 'title' => 'The weekend shirt', 'button_label' => 'Shop now', 'url' => '/shop?cat=men'],
            4 => ['image' => 0, 'focus' => 'center', 'eyebrow' => 'Women', 'title' => 'Elegance', 'button_label' => 'Shop now', 'url' => '/shop?cat=women'],
        ],
    ];
}

function woodin_hfe_focus_points()
{
    return ['top' => ['Top', 50, 10], 'center' => ['Centre', 50, 35], 'bottom' => ['Bottom', 50, 90], 'left' => ['Left', 15, 35], 'right' => ['Right', 85, 35]];
}

/** Saved values over the defaults. A key that was never saved keeps its default; one saved empty stays empty. */
function woodin_hfe_get()
{
    $d     = woodin_hfe_defaults();
    $saved = get_option(WOODIN_HFE_OPTION, []);
    $saved = is_array($saved) ? $saved : [];
    $out   = array_merge($d, array_intersect_key($saved, $d));
    foreach ($d['tiles'] as $n => $tile_default) {
        $tile             = isset($saved['tiles'][$n]) && is_array($saved['tiles'][$n]) ? $saved['tiles'][$n] : [];
        $out['tiles'][$n] = array_merge($tile_default, array_intersect_key($tile, $tile_default));
    }
    return $out;
}

/** A site path ("/shop?cat=men") or an https URL; anything else is dropped. */
function woodin_hfe_link($raw)
{
    $raw = trim(sanitize_text_field((string) $raw));
    return (($raw !== '' && preg_match('#^/(?![/\\\\])#', $raw)) || stripos($raw, 'https://') === 0) ? $raw : '';
}

add_action('admin_enqueue_scripts', function ($hook) {
    if (strpos((string) $hook, 'woodin-home-featured') !== false) {
        wp_enqueue_media();
    }
});

add_action('admin_menu', function () {
    if (function_exists('woodin_admin_parent')) {
        add_submenu_page(woodin_admin_parent('home'), 'Home: featured looks', 'Featured looks', 'edit_pages', 'woodin-home-featured', 'woodin_hfe_screen');
    } else {
        add_menu_page('Home: featured looks', 'Featured looks', 'edit_pages', 'woodin-home-featured', 'woodin_hfe_screen', 'dashicons-admin-home', 25);
    }
}, 10);

function woodin_hfe_input($name, $label, $value, $placeholder = '', $max = 200, $hint = '')
{
    printf(
        '<p style="margin:0 0 10px"><label for="%1$s"><strong>%2$s</strong></label><br><input type="text" class="large-text" id="%1$s" name="%1$s" value="%3$s" placeholder="%4$s" maxlength="%5$d" />%6$s</p>',
        esc_attr($name), esc_html($label), esc_attr($value), esc_attr($placeholder), (int) $max,
        $hint ? '<span class="description">' . esc_html($hint) . '</span>' : ''
    );
}

function woodin_hfe_screen()
{
    if (!current_user_can('edit_pages')) {
        return;
    }
    echo '<div class="wrap"><h1>Home: featured looks</h1>';

    if (isset($_POST['woodin_hfe_save'])) {
        check_admin_referer('woodin_hfe_save');
        $p       = wp_unslash($_POST);
        $d       = woodin_hfe_defaults();
        $heading = trim(sanitize_text_field($p['hfe_heading'] ?? ''));
        $label   = trim(sanitize_text_field($p['hfe_button_label'] ?? ''));
        $new     = [
            'eyebrow'      => sanitize_text_field($p['hfe_eyebrow'] ?? ''),
            'heading'      => $heading !== '' ? $heading : $d['heading'],
            'button_label' => $label !== '' ? $label : $d['button_label'],
            'button_url'   => woodin_hfe_link($p['hfe_button_url'] ?? ''),
            'tiles'        => [],
        ];
        foreach (array_keys($d['tiles']) as $n) {
            $img    = isset($p["hfe_t{$n}_image"]) ? absint($p["hfe_t{$n}_image"]) : 0;
            $focus  = isset($p["hfe_t{$n}_focus"]) ? sanitize_key($p["hfe_t{$n}_focus"]) : 'center';
            $tlabel = trim(sanitize_text_field($p["hfe_t{$n}_label"] ?? ''));
            $new['tiles'][$n] = [
                'image'        => ($img && wp_attachment_is_image($img)) ? $img : 0,
                'focus'        => array_key_exists($focus, woodin_hfe_focus_points()) ? $focus : 'center',
                'eyebrow'      => sanitize_text_field($p["hfe_t{$n}_eyebrow"] ?? ''),
                'title'        => sanitize_text_field($p["hfe_t{$n}_title"] ?? ''),
                'button_label' => $tlabel !== '' ? $tlabel : $d['tiles'][$n]['button_label'],
                'url'          => woodin_hfe_link($p["hfe_t{$n}_url"] ?? ''),
            ];
        }
        update_option(WOODIN_HFE_OPTION, $new, false);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
    }

    $v = woodin_hfe_get();
    echo '<form method="post">';
    wp_nonce_field('woodin_hfe_save');

    echo '<h2>Heading</h2><div style="max-width:900px;display:grid;grid-template-columns:1fr 1fr;gap:0 24px">';
    woodin_hfe_input('hfe_eyebrow', 'Small line above the heading', $v['eyebrow'], 'Our styles', 60);
    woodin_hfe_input('hfe_heading', 'Heading', $v['heading'], 'Featured looks', 80);
    woodin_hfe_input('hfe_button_label', 'Button text', $v['button_label'], 'View more', 40);
    woodin_hfe_input('hfe_button_url', 'Button link', $v['button_url'], '/shop', 300, 'A page on the eshop such as /shop, or a full https:// address. Empty = no button.');
    echo '</div>';

    echo '<h2>The four tiles</h2><p class="description">Left to right, top to bottom, as they appear on the home page. A tile with no photo chosen keeps the standard photo for its place.</p>';
    echo '<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;max-width:1000px">';
    foreach (woodin_hfe_tile_names() as $n => $name) {
        $t = $v['tiles'][$n];
        echo '<div style="background:#fff;border:1px solid #c3c4c7;padding:16px"><h3 style="margin-top:0">' . esc_html($name) . '</h3>';
        echo '<div id="hfe_t' . $n . '_preview" style="margin-bottom:8px">' . ($t['image'] ? wp_get_attachment_image($t['image'], [160, 160]) : '<em>Standard photo</em>') . '</div>';
        printf('<input type="hidden" id="hfe_t%1$d_image" name="hfe_t%1$d_image" value="%2$d" />', $n, (int) $t['image']);
        echo '<p><button type="button" class="button hfe-pick" data-n="' . $n . '">Choose photo</button> <button type="button" class="button-link hfe-clear" data-n="' . $n . '"' . ($t['image'] ? '' : ' style="display:none"') . '>Use the standard photo</button></p>';
        echo '<p style="margin:0 0 10px"><label for="hfe_t' . $n . '_focus"><strong>Photo focus</strong></label><br><select id="hfe_t' . $n . '_focus" name="hfe_t' . $n . '_focus">';
        foreach (woodin_hfe_focus_points() as $fk => $fp) {
            printf('<option value="%s"%s>%s</option>', esc_attr($fk), selected($t['focus'], $fk, false), esc_html($fp[0]));
        }
        echo '</select></p>';
        woodin_hfe_input("hfe_t{$n}_eyebrow", 'Small line', $t['eyebrow'], 'MEN', 60);
        woodin_hfe_input("hfe_t{$n}_title", 'Title', $t['title'], 'Heritage', 60);
        woodin_hfe_input("hfe_t{$n}_label", 'Button text', $t['button_label'], 'Shop now', 40);
        woodin_hfe_input("hfe_t{$n}_url", 'Link', $t['url'], '/shop?cat=men', 300, 'Empty = a plain picture with no button.');
        echo '</div>';
    }
    echo '</div><p style="margin-top:20px"><button type="submit" name="woodin_hfe_save" value="1" class="button button-primary button-large">Save changes</button></p></form></div>';

    echo '<script>jQuery(function ($) {
        var frames = {};
        $(".hfe-pick").on("click", function (e) {
            e.preventDefault();
            var n = $(this).data("n");
            frames[n] = frames[n] || wp.media({ title: "Tile photo", button: { text: "Use this photo" }, library: { type: "image" }, multiple: false });
            frames[n].off("select").on("select", function () {
                var a = frames[n].state().get("selection").first().toJSON();
                $("#hfe_t" + n + "_image").val(a.id);
                var u = (a.sizes && a.sizes.thumbnail) ? a.sizes.thumbnail.url : a.url;
                $("#hfe_t" + n + "_preview").html("<img src=\"" + u + "\" style=\"max-width:160px;height:auto\" alt=\"\">");
                $(".hfe-clear[data-n=" + n + "]").show();
            });
            frames[n].open();
        });
        $(".hfe-clear").on("click", function () { var n = $(this).data("n"); $("#hfe_t" + n + "_image").val(0); $("#hfe_t" + n + "_preview").html("<em>Standard photo</em>"); $(this).hide(); });
    });</script>';
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/home-featured */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/home-featured', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $v     = woodin_hfe_get();
            $tiles = [];
            foreach ($v['tiles'] as $t) {
                $img = null;
                if ($t['image'] && wp_attachment_is_image($t['image'])) {
                    $src = wp_get_attachment_image_src($t['image'], 'woodin_featured_tile');
                    $img = $src ? ['url' => $src[0], 'width' => (int) $src[1], 'height' => (int) $src[2], 'alt' => (string) get_post_meta($t['image'], '_wp_attachment_image_alt', true)] : null;
                }
                $pt      = woodin_hfe_focus_points()[$t['focus']] ?? woodin_hfe_focus_points()['center'];
                $tiles[] = ['image' => $img, 'focus' => $pt[1] . '% ' . $pt[2] . '%', 'eyebrow' => $t['eyebrow'], 'title' => $t['title'], 'buttonLabel' => $t['button_label'], 'url' => $t['url']];
            }
            return rest_ensure_response([
                'eyebrow'     => $v['eyebrow'],
                'heading'     => $v['heading'],
                'buttonLabel' => $v['button_label'],
                'buttonUrl'   => $v['button_url'],
                'tiles'       => $tiles,
            ]);
        },
    ]);
});
