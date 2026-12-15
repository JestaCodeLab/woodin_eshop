<?php
/**
 * Plugin Name: Woodin admin menu
 * Description: Groups the eshop's WordPress screens under two menus: "Home" (Banners, Featured looks, Fabrics) and "Shop" (Banners, Menus, Sign in & register). The other woodin-*.php plugins put their screens here.
 * Version: 1.0.0
 *
 * INSTALL: upload to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 * If this file is missing, the other plugins fall back to their own top-level menus, so nothing disappears.
 *
 *   Home  >  Banners             (woodin-home-banners.php)    the slider at the top of the home page
 *         >  Featured looks      (woodin-home-featured.php)   the four-tile "Featured looks" section under "New in"
 *         >  Fabrics             (woodin-home-fabrics.php)    the fabrics section further down the home page
 *   Shop  >  Banners             (woodin-shop-banners.php)    the banners at the top of the Men, Women and Fabrics pages
 *         >  Menus               (woodin-shop-menu.php)       which menu items the shop shows
 *         >  Sign in & register  (woodin-account-images.php)  the photos beside the sign-in and register forms
 *         >  Notifications       (woodin-push.php)            write and send push notifications
 */

if (!defined('ABSPATH')) {
    exit;
}

/** The other plugins check this to know the groups exist. */
const WOODIN_ADMIN_MENU = true;

/** Menu slug of the "Home" or "Shop" group. */
function woodin_admin_parent($group)
{
    return $group === 'shop' ? 'woodin-shop' : 'woodin-home';
}

add_action('admin_menu', function () {
    // The groups are only containers: clicking one opens its first screen.
    add_menu_page('Home', 'Home', 'edit_pages', 'woodin-home', '__return_null', 'dashicons-admin-home', 25);
    add_menu_page('Shop', 'Shop', 'edit_pages', 'woodin-shop', '__return_null', 'dashicons-cart', 26);
}, 5);

add_action('admin_menu', function () {
    // WordPress adds a duplicate first entry named after the group, and an "Add New" entry for each banner list.
    // Neither is needed: the list screens have their own "Add New" button.
    remove_submenu_page('woodin-home', 'woodin-home');
    remove_submenu_page('woodin-shop', 'woodin-shop');
    remove_submenu_page('woodin-home', 'post-new.php?post_type=woodin_home_banner');
    remove_submenu_page('woodin-shop', 'post-new.php?post_type=woodin_banner');
}, 99);
