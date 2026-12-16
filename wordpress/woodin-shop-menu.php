<?php
/**
 * Plugin Name: Woodin shop menu
 * Description: Adds a "Shop menu" screen where staff choose which menu items the eshop shows: Men, Women, Fabrics, T-Shirts, Insights and Stores. Each can be left on Automatic (hidden when it has nothing to show), always shown or always hidden. Read by the eshop through /wp-json/woodin/v1/shop-menu.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ (same folder as the other woodin-*.php files).
 * Must-use plugins load automatically; there is nothing to activate.
 *
 * HOW STAFF USE IT: WordPress admin > Shop > Menus. Pick Automatic, Always show or Always hide for each item and save.
 * A hidden item disappears from the header, the phone menu, the footer, the shop filters and the home page, and a link
 * to it sends visitors to the main shop. Changes appear within about 5 minutes.
 *   Automatic = Men, Women, Fabrics and T-Shirts hide when they have no products; Insights hides when there are no
 *               articles; Stores is always shown.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_SM_OPTION = 'woodin_shop_menu';

function woodin_sm_items()
{
    return [
        'men'      => ['Men', 'Hides when there are no men\'s products.'],
        'women'    => ['Women', 'Hides when there are no women\'s products.'],
        'fabrics'  => ['Fabrics', 'Hides when there are no fabrics.'],
        'tshirts'  => ['T-Shirts', 'Hides when there are no T-shirts.'],
        'insights' => ['Insights', 'Hides when there are no published articles.'],
        'stores'   => ['Stores', 'Always shown unless you hide it.'],
    ];
}

function woodin_sm_modes()
{
    return ['auto' => 'Automatic', 'show' => 'Always show', 'hide' => 'Always hide'];
}

/** key => 'auto' | 'show' | 'hide', with anything missing or unknown treated as 'auto'. */
function woodin_sm_get()
{
    $saved = get_option(WOODIN_SM_OPTION, []);
    $out   = [];
    foreach (woodin_sm_items() as $key => $_) {
        $mode        = is_array($saved) && isset($saved[$key]) ? $saved[$key] : 'auto';
        $out[$key]   = array_key_exists($mode, woodin_sm_modes()) ? $mode : 'auto';
    }
    return $out;
}

add_action('admin_menu', function () {
    if (function_exists('woodin_admin_parent')) {
        // Under the "Shop" menu (woodin-admin-menu.php).
        add_submenu_page(woodin_admin_parent('shop'), 'Shop menu', 'Menus', 'edit_pages', 'woodin-shop-menu', 'woodin_sm_screen');
    } else {
        add_menu_page('Shop menu', 'Shop menu', 'edit_pages', 'woodin-shop-menu', 'woodin_sm_screen', 'dashicons-menu-alt3', 27);
    }
});

function woodin_sm_screen()
{
    if (!current_user_can('edit_pages')) {
        return;
    }
    echo '<div class="wrap"><h1>Shop menu</h1>';
    if (isset($_POST['woodin_sm_save'])) {
        check_admin_referer('woodin_sm_save');
        $posted = isset($_POST['sm']) && is_array($_POST['sm']) ? wp_unslash($_POST['sm']) : [];
        $clean  = [];
        foreach (woodin_sm_items() as $key => $_) {
            $mode        = isset($posted[$key]) ? sanitize_key($posted[$key]) : 'auto';
            $clean[$key] = array_key_exists($mode, woodin_sm_modes()) ? $mode : 'auto';
        }
        update_option(WOODIN_SM_OPTION, $clean, false);
        echo '<div class="notice notice-success"><p>Saved. The shop updates within about 5 minutes.</p></div>';
    }
    $current = woodin_sm_get();

    echo '<p>Choose which items the shop menu shows. <strong>Automatic</strong> hides an item that has nothing to show. A hidden item also disappears from the footer, the shop filters and the home page.</p>';
    echo '<form method="post">';
    wp_nonce_field('woodin_sm_save');
    echo '<table class="widefat striped" style="max-width:820px"><thead><tr><th>Menu item</th><th>Show it?</th></tr></thead><tbody>';
    foreach (woodin_sm_items() as $key => [$label, $hint]) {
        echo '<tr><td><strong>' . esc_html($label) . '</strong><br><span class="description">' . esc_html($hint) . '</span></td><td>';
        foreach (woodin_sm_modes() as $mode => $mode_label) {
            printf(
                '<label style="margin-right:18px"><input type="radio" name="sm[%s]" value="%s"%s> %s</label>',
                esc_attr($key),
                esc_attr($mode),
                checked($current[$key], $mode, false),
                esc_html($mode_label)
            );
        }
        echo '</td></tr>';
    }
    echo '</tbody></table><p><button type="submit" name="woodin_sm_save" value="1" class="button button-primary button-large">Save changes</button></p></form></div>';
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/shop-menu */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/shop-menu', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            return rest_ensure_response(woodin_sm_get());
        },
    ]);
});
