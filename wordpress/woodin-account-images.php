<?php
/**
 * Plugin Name: Woodin sign in and register photos
 * Description: Adds Shop > Sign in & register, where staff choose the photo shown beside the eshop's sign-in form and a different one beside the register form. Read by the eshop through /wp-json/woodin/v1/account-images.
 * Version: 1.0.0
 *
 * INSTALL: upload to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 *
 * HOW STAFF USE IT: WordPress admin > Shop > Sign in & register. Choose a photo for each page and save. A page with no photo keeps the
 * eshop's standard photo. The photo shows on large screens only (phones show just the form). Changes appear within about 5 minutes.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_AI_OPTION = 'woodin_account_images';

add_action('after_setup_theme', function () {
    add_image_size('woodin_account_photo', 1400, 1800, false);
});

function woodin_ai_focus_points()
{
    return ['top' => ['Top', 50, 10], 'center' => ['Centre', 50, 35], 'bottom' => ['Bottom', 50, 90], 'left' => ['Left', 15, 35], 'right' => ['Right', 85, 35]];
}

function woodin_ai_pages()
{
    return ['sign_in' => 'Sign in page', 'register' => 'Register page'];
}

function woodin_ai_get()
{
    $saved = get_option(WOODIN_AI_OPTION, []);
    $saved = is_array($saved) ? $saved : [];
    $out   = [];
    foreach (woodin_ai_pages() as $k => $_) {
        $out[$k] = ['image' => absint($saved[$k]['image'] ?? 0), 'focus' => array_key_exists($saved[$k]['focus'] ?? '', woodin_ai_focus_points()) ? $saved[$k]['focus'] : 'center'];
    }
    return $out;
}

add_action('admin_enqueue_scripts', function ($hook) {
    if (strpos((string) $hook, 'woodin-account-images') !== false) {
        wp_enqueue_media();
    }
});

add_action('admin_menu', function () {
    if (function_exists('woodin_admin_parent')) {
        add_submenu_page(woodin_admin_parent('shop'), 'Sign in and register photos', 'Sign in & register', 'edit_pages', 'woodin-account-images', 'woodin_ai_screen');
    } else {
        add_menu_page('Sign in and register photos', 'Sign in & register', 'edit_pages', 'woodin-account-images', 'woodin_ai_screen', 'dashicons-admin-users', 28);
    }
}, 11); // after the other Shop screens

function woodin_ai_screen()
{
    if (!current_user_can('edit_pages')) {
        return;
    }
    echo '<div class="wrap"><h1>Sign in &amp; register photos</h1>';
    if (isset($_POST['woodin_ai_save'])) {
        check_admin_referer('woodin_ai_save');
        $p   = wp_unslash($_POST);
        $new = [];
        foreach (woodin_ai_pages() as $k => $_) {
            $id         = isset($p["ai_{$k}_image"]) ? absint($p["ai_{$k}_image"]) : 0;
            $focus      = isset($p["ai_{$k}_focus"]) ? sanitize_key($p["ai_{$k}_focus"]) : 'center';
            $new[$k]    = ['image' => ($id && wp_attachment_is_image($id)) ? $id : 0, 'focus' => array_key_exists($focus, woodin_ai_focus_points()) ? $focus : 'center'];
        }
        update_option(WOODIN_AI_OPTION, $new, false);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
    }
    $v = woodin_ai_get();
    echo '<p>The photo beside the form. Use a tall (portrait) photo, at least 1400 px high. It shows on large screens only.</p><form method="post">';
    wp_nonce_field('woodin_ai_save');
    echo '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;max-width:900px">';
    foreach (woodin_ai_pages() as $k => $label) {
        $id = $v[$k]['image'];
        echo '<div style="background:#fff;border:1px solid #c3c4c7;padding:16px"><h3 style="margin-top:0">' . esc_html($label) . '</h3>';
        echo '<div id="ai_' . $k . '_preview" style="margin-bottom:8px">' . ($id ? wp_get_attachment_image($id, [160, 200]) : '<em>Standard photo</em>') . '</div>';
        printf('<input type="hidden" id="ai_%1$s_image" name="ai_%1$s_image" value="%2$d" />', esc_attr($k), $id);
        echo '<p><button type="button" class="button ai-pick" data-k="' . esc_attr($k) . '">Choose photo</button> <button type="button" class="button-link ai-clear" data-k="' . esc_attr($k) . '"' . ($id ? '' : ' style="display:none"') . '>Use the standard photo</button></p>';
        echo '<p><label for="ai_' . esc_attr($k) . '_focus"><strong>Photo focus</strong></label><br><select id="ai_' . esc_attr($k) . '_focus" name="ai_' . esc_attr($k) . '_focus">';
        foreach (woodin_ai_focus_points() as $fk => $fp) {
            printf('<option value="%s"%s>%s</option>', esc_attr($fk), selected($v[$k]['focus'], $fk, false), esc_html($fp[0]));
        }
        echo '</select></p></div>';
    }
    echo '</div><p style="margin-top:20px"><button type="submit" name="woodin_ai_save" value="1" class="button button-primary button-large">Save changes</button></p></form></div>';
    echo '<script>jQuery(function ($) {
        var frames = {};
        $(".ai-pick").on("click", function (e) {
            e.preventDefault();
            var k = $(this).data("k");
            frames[k] = frames[k] || wp.media({ title: "Photo", button: { text: "Use this photo" }, library: { type: "image" }, multiple: false });
            frames[k].off("select").on("select", function () {
                var a = frames[k].state().get("selection").first().toJSON();
                $("#ai_" + k + "_image").val(a.id);
                var u = (a.sizes && a.sizes.thumbnail) ? a.sizes.thumbnail.url : a.url;
                $("#ai_" + k + "_preview").html("<img src=\"" + u + "\" style=\"max-width:160px;height:auto\" alt=\"\">");
                $(".ai-clear[data-k=" + k + "]").show();
            });
            frames[k].open();
        });
        $(".ai-clear").on("click", function () { var k = $(this).data("k"); $("#ai_" + k + "_image").val(0); $("#ai_" + k + "_preview").html("<em>Standard photo</em>"); $(this).hide(); });
    });</script>';
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/account-images */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/account-images', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $out = [];
            foreach (woodin_ai_get() as $k => $v) {
                $img = null;
                if ($v['image'] && wp_attachment_is_image($v['image'])) {
                    $src = wp_get_attachment_image_src($v['image'], 'woodin_account_photo');
                    $img = $src ? ['url' => $src[0], 'width' => (int) $src[1], 'height' => (int) $src[2], 'alt' => (string) get_post_meta($v['image'], '_wp_attachment_image_alt', true)] : null;
                }
                $pt     = woodin_ai_focus_points()[$v['focus']];
                $out[$k === 'sign_in' ? 'signIn' : 'register'] = $img ? ['image' => $img, 'focus' => $pt[1] . '% ' . $pt[2] . '%'] : null;
            }
            return rest_ensure_response($out);
        },
    ]);
});
