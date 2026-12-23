<?php
/**
 * Plugin Name: Woodin translations (Verbvo)
 * Description: Tells the Verbvo plugin which fields in the Woodin routes hold text, so the eshop gets them in French. Only text is listed: links, photos and ids are left as they are.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ (same folder as the other woodin-*.php files).
 * Must-use plugins load automatically; there is nothing to activate. It does nothing without the Verbvo plugin.
 *
 * THEN, ONCE:
 *   1. In wp-config.php add:  define( 'VERBVO_HEADLESS', true );
 *   2. WordPress admin > Verbvo > Headless: tick "Headless mode".
 *   3. Under "Routes that can be translated" put, one per line:
 *        /wp/v2/posts
 *        /wp/v2/categories
 *        /woodin/v1/home-banners
 *        /woodin/v1/home-featured
 *        /woodin/v1/home-fabrics
 *        /woodin/v1/banners
 *   4. Under "Where items live on your site" put:
 *        /wp/v2/posts => /insights/{slug}
 *
 * A new field with words in it, in one of those routes, needs adding below.
 */

if (!defined('ABSPATH')) {
    exit;
}

add_filter('verbvo_headless_fields', function ($map) {
    // Lists (banners) are read one item at a time, so their paths start inside the item. "*" means every entry.
    $map['/woodin/v1/home-banners'] = [
        'eyebrow'            => 'text',
        'heading'            => 'text',
        'text'               => 'text',
        'links.*.label'      => 'text',
        'image.alt'          => 'text',
        'panels.*.sub'       => 'text',
        'panels.*.caption'   => 'text',
        'panels.*.linkLabel' => 'text',
        'panels.*.image.alt' => 'text',
    ];
    $map['/woodin/v1/home-featured'] = [
        'eyebrow'             => 'text',
        'heading'             => 'text',
        'buttonLabel'         => 'text',
        'tiles.*.eyebrow'     => 'text',
        'tiles.*.title'       => 'text',
        'tiles.*.buttonLabel' => 'text',
        'tiles.*.image.alt'   => 'text',
    ];
    $map['/woodin/v1/home-fabrics'] = [
        'eyebrow'             => 'text',
        'heading'             => 'text',
        'highlight'           => 'text',
        'text'                => 'text',
        'buttonLabel'         => 'text',
        'tiles.*.eyebrow'     => 'text',
        'tiles.*.title'       => 'text',
        'tiles.*.buttonLabel' => 'text',
        'tiles.*.image.alt'   => 'text',
    ];
    $map['/woodin/v1/banners'] = [
        'heading'   => 'text',
        'badge'     => 'text',
        'eyebrow'   => 'text',
        'text'      => 'text',
        'ctaLabel'  => 'text',
        'linkLabel' => 'text',
        'image.alt' => 'text',
    ];
    return $map;
});
