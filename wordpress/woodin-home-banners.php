<?php
/**
 * Plugin Name: Woodin home banners
 * Description: Adds a "Home banners" screen to WordPress. Each banner is one slide of the slider at the top of the eshop home page, and you pick its design: full image with a caption, two side-by-side panels, or a centered title. Read by the eshop through /wp-json/woodin/v1/home-banners.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ (same folder as woodin-shop-banners.php).
 * Must-use plugins load automatically; there is nothing to activate.
 *
 * HOW STAFF USE IT: WordPress admin > Home > Banners > Add New.
 *   - Choose a design (the three pictures at the top).
 *   - Title            = the big headline (for "Two panels" it is only a name for you: that design has no headline, just a small line, a caption and a button per panel).
 *   - Featured image   = the photo (for "Two panels": the LEFT panel). Landscape photos, at least 2400 px wide.
 *   - Photo focus      = which part of the photo stays visible when it is cropped (phones crop more than desktops).
 *   - Order            = (right column) 1 is the first slide, 2 the second...
 *   - Publish          = live. Move to Draft or Trash to take it down. Up to 6 slides are shown.
 * With no published banner, the eshop shows its built-in slides. Changes appear within about 5 minutes.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_HB_MAX = 6;

/** Sizes made whenever a photo is uploaded. Photos uploaded earlier fall back to their original size. */
add_action('after_setup_theme', function () {
    add_image_size('woodin_hero', 2400, 1600, false);
    add_image_size('woodin_hero_panel', 1400, 1800, false);
});

function woodin_hb_layouts()
{
    return [
        'caption'  => 'Full image, caption on the left',
        'split'    => 'Two panels side by side',
        'centered' => 'Centered title with links',
    ];
}

/** Photo focus choices: label => [x%, y%]. */
function woodin_hb_focus_points()
{
    return [
        'top-left'     => ['Top left', 15, 10],  'top'     => ['Top', 50, 10],      'top-right'     => ['Top right', 85, 10],
        'left'         => ['Left', 15, 35],      'center'  => ['Centre', 50, 35],   'right'         => ['Right', 85, 35],
        'bottom-left'  => ['Bottom left', 15, 90], 'bottom' => ['Bottom', 50, 90],  'bottom-right'  => ['Bottom right', 85, 90],
    ];
}

add_action('init', function () {
    register_post_type('woodin_home_banner', [
        'labels' => [
            'name'          => 'Home banners',
            'singular_name' => 'Home banner',
            'add_new_item'  => 'Add new home banner',
            'edit_item'     => 'Edit home banner',
            'all_items'     => 'Banners',
        ],
        'public'              => false,
        'show_ui'             => true,
        // Under the "Home" menu (woodin-admin-menu.php); a menu of its own if that file is not installed.
        'show_in_menu'        => function_exists('woodin_admin_parent') ? woodin_admin_parent('home') : true,
        'show_in_rest'        => false,
        'menu_icon'           => 'dashicons-format-gallery',
        'menu_position'       => 25,
        'supports'            => ['title', 'thumbnail', 'page-attributes'],
        'capability_type'     => 'post',
        'exclude_from_search' => true,
    ]);
});

add_action('admin_enqueue_scripts', function ($hook) {
    $screen = get_current_screen();
    if ($screen && $screen->post_type === 'woodin_home_banner' && in_array($hook, ['post.php', 'post-new.php'], true)) {
        wp_enqueue_media();
    }
});

add_action('add_meta_boxes', function () {
    add_meta_box('woodin_hb_fields', 'Banner design and details', 'woodin_hb_box', 'woodin_home_banner', 'normal', 'high');
});

/** A small picture of each design, drawn with CSS so there is nothing to upload. */
function woodin_hb_wireframe($layout)
{
    $img  = 'background:#cdbfae;';
    $line = 'display:block;background:#521B0A;border-radius:1px;';
    $btn  = 'display:block;background:#E2C57A;border-radius:1px;';
    if ($layout === 'caption') {
        return '<span style="position:relative;display:block;height:78px;' . $img . '">'
            . '<span style="' . $line . 'position:absolute;left:8px;bottom:26px;width:34px;height:3px;opacity:.5"></span>'
            . '<span style="' . $line . 'position:absolute;left:8px;bottom:14px;width:62px;height:9px"></span>'
            . '<span style="' . $btn . 'position:absolute;right:8px;bottom:8px;width:30px;height:11px"></span></span>';
    }
    if ($layout === 'split') {
        return '<span style="display:grid;grid-template-columns:1fr 1fr;gap:2px;height:78px">'
            . '<span style="position:relative;display:block;' . $img . '"><span style="' . $line . 'position:absolute;left:50%;bottom:24px;width:22px;height:3px;margin-left:-11px;opacity:.5"></span><span style="' . $line . 'position:absolute;left:50%;bottom:16px;width:34px;height:4px;margin-left:-17px"></span><span style="' . $btn . 'position:absolute;left:50%;bottom:6px;width:20px;height:6px;margin-left:-10px"></span></span>'
            . '<span style="position:relative;display:block;background:#b9c4cf"><span style="' . $line . 'position:absolute;left:50%;bottom:24px;width:22px;height:3px;margin-left:-11px;opacity:.5"></span><span style="' . $line . 'position:absolute;left:50%;bottom:16px;width:34px;height:4px;margin-left:-17px"></span><span style="' . $btn . 'position:absolute;left:50%;bottom:6px;width:20px;height:6px;margin-left:-10px"></span></span></span>';
    }
    return '<span style="position:relative;display:block;height:78px;' . $img . '">'
        . '<span style="' . $line . 'position:absolute;left:50%;bottom:30px;width:70px;height:9px;margin-left:-35px"></span>'
        . '<span style="' . $line . 'position:absolute;left:50%;bottom:22px;width:40px;height:3px;margin-left:-20px;opacity:.5"></span>'
        . '<span style="' . $btn . 'position:absolute;left:18px;bottom:7px;width:24px;height:9px"></span>'
        . '<span style="' . $line . 'position:absolute;left:52px;bottom:9px;width:18px;height:3px;opacity:.6"></span>'
        . '<span style="' . $line . 'position:absolute;left:78px;bottom:9px;width:18px;height:3px;opacity:.6"></span></span>';
}

function woodin_hb_field($post, $key, $label, $placeholder = '', $max = 120, $hint = '')
{
    printf(
        '<div class="hb-row"><label for="%1$s">%2$s</label><input type="text" id="%1$s" name="%1$s" value="%3$s" placeholder="%4$s" maxlength="%5$d" />%6$s</div>',
        esc_attr($key),
        esc_html($label),
        esc_attr((string) get_post_meta($post->ID, $key, true)),
        esc_attr($placeholder),
        (int) $max,
        $hint ? '<div class="hb-hint">' . esc_html($hint) . '</div>' : ''
    );
}

function woodin_hb_focus_select($post, $key, $label)
{
    $current = (string) get_post_meta($post->ID, $key, true);
    $current = array_key_exists($current, woodin_hb_focus_points()) ? $current : 'center';
    echo '<div class="hb-row"><label for="' . esc_attr($key) . '">' . esc_html($label) . '</label><select id="' . esc_attr($key) . '" name="' . esc_attr($key) . '">';
    foreach (woodin_hb_focus_points() as $k => $p) {
        printf('<option value="%s"%s>%s</option>', esc_attr($k), selected($current, $k, false), esc_html($p[0]));
    }
    echo '</select><div class="hb-hint">The part of the photo that stays in view when it is cropped (phones crop the sides).</div></div>';
}

function woodin_hb_box($post)
{
    wp_nonce_field('woodin_hb_save', 'woodin_hb_nonce');
    $layout = (string) get_post_meta($post->ID, 'hb_layout', true);
    $layout = array_key_exists($layout, woodin_hb_layouts()) ? $layout : 'caption';

    echo '<style>
        .hb-layouts{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 20px}
        .hb-layout{display:block;border:2px solid #c3c4c7;padding:8px;cursor:pointer;background:#fff}
        .hb-layout input{position:absolute;opacity:0}
        .hb-layout.on{border-color:#521B0A;box-shadow:0 0 0 1px #521B0A}
        .hb-layout strong{display:block;margin-top:8px;font-size:13px}
        .hb-row{margin:0 0 14px}.hb-row label{display:block;font-weight:600;margin-bottom:4px}
        .hb-row input[type=text],.hb-row textarea,.hb-row select{width:100%}
        .hb-hint{color:#646970;font-size:12px;margin-top:3px}
        .hb-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}
        .hb-group{border-top:1px solid #dcdcde;padding-top:14px;margin-top:6px}
        .hb-group h3{margin:0 0 12px}
    </style>';

    echo '<div class="hb-layouts" role="radiogroup" aria-label="Design">';
    foreach (woodin_hb_layouts() as $key => $label) {
        printf(
            '<label class="hb-layout%s"><input type="radio" name="hb_layout" value="%s"%s />%s<strong>%s</strong></label>',
            $key === $layout ? ' on' : '',
            esc_attr($key),
            checked($layout, $key, false),
            woodin_hb_wireframe($key), // built from constants above
            esc_html($label)
        );
    }
    echo '</div>';

    // Single image designs: caption and centered.
    echo '<div class="hb-group" data-layouts="caption centered"><h3>Text and photo</h3>';
    echo '<div class="hb-hint" style="margin:-6px 0 12px">The headline is the <strong>Title</strong> at the top of this page. The photo is the <strong>Featured image</strong> box on the right.</div>';
    woodin_hb_field($post, 'hb_eyebrow', 'Small line above the headline', 'NEW FABRIC COLLECTION', 60);
    echo '<div data-layouts="caption">';
    printf(
        '<div class="hb-row"><label for="hb_text">Short description</label><textarea id="hb_text" name="hb_text" rows="3" maxlength="220">%s</textarea><div class="hb-hint">One or two sentences, up to about 200 characters.</div></div>',
        esc_textarea((string) get_post_meta($post->ID, 'hb_text', true))
    );
    echo '</div>';
    woodin_hb_focus_select($post, 'hb_focus', 'Photo focus');
    echo '<div class="hb-grid">';
    woodin_hb_field($post, 'hb_link1_label', 'Button text', 'EXPLORE COLLECTION', 40);
    woodin_hb_field($post, 'hb_link1_url', 'Button link', '/shop?cat=fabrics', 300);
    echo '</div>';
    echo '<div data-layouts="centered"><div class="hb-grid">';
    woodin_hb_field($post, 'hb_link2_label', 'Link 2 text (optional)', 'MEN', 40);
    woodin_hb_field($post, 'hb_link2_url', 'Link 2 address', '/shop?cat=men', 300);
    woodin_hb_field($post, 'hb_link3_label', 'Link 3 text (optional)', 'FABRICS', 40);
    woodin_hb_field($post, 'hb_link3_url', 'Link 3 address', '/shop?cat=fabrics', 300);
    woodin_hb_field($post, 'hb_link4_label', 'Link 4 text (optional)', 'EXPLORE NOW', 40);
    woodin_hb_field($post, 'hb_link4_url', 'Link 4 address', '/shop', 300);
    echo '</div></div>';
    echo '<div class="hb-hint">Addresses: a page on the eshop such as <code>/shop?cat=men</code> or a full <code>https://</code> address.</div>';
    echo '</div>';

    // Two panels.
    echo '<div data-layouts="split">';
    foreach ([1, 2] as $n) {
        echo '<div class="hb-group"><h3>' . ($n === 1 ? 'Left panel' : 'Right panel') . '</h3>';
        if ($n === 1) {
            echo '<div class="hb-hint" style="margin:-6px 0 12px">The left photo is the <strong>Featured image</strong> box on the right of this page.</div>';
        } else {
            $img_id = (int) get_post_meta($post->ID, 'hb_p2_image', true);
            echo '<div class="hb-row"><label>Photo for the right panel</label>';
            echo '<div id="hb_p2_preview" style="margin-bottom:6px">' . ($img_id ? wp_get_attachment_image($img_id, [160, 120]) : '') . '</div>';
            printf('<input type="hidden" id="hb_p2_image" name="hb_p2_image" value="%d" />', $img_id);
            echo '<button type="button" class="button" id="hb_p2_pick">Choose photo</button> <button type="button" class="button-link" id="hb_p2_clear"' . ($img_id ? '' : ' style="display:none"') . '>Remove</button></div>';
        }
        $p = $n === 1 ? 'hb_p1_' : 'hb_p2_';
        woodin_hb_focus_select($post, $n === 1 ? 'hb_focus_p1' : 'hb_focus_p2', 'Photo focus');
        echo '<div class="hb-grid">';
        woodin_hb_field($post, $p . 'sub', 'Small line (optional)', 'SINCE 1846', 40);
        woodin_hb_field($post, $p . 'caption', 'Caption', $n === 1 ? 'The original prints' : 'Ready to wear', 60);
        woodin_hb_field($post, $p . 'link_label', 'Link text', 'DISCOVER', 40);
        echo '</div>';
        woodin_hb_field($post, $p . 'link_url', 'Link address', '/shop?cat=fabrics', 300);
        echo '</div>';
    }
    echo '</div>';

    echo '<script>
    jQuery(function ($) {
        function sync() {
            var layout = $("input[name=hb_layout]:checked").val();
            $(".hb-layout").removeClass("on").has("input:checked").addClass("on");
            $("[data-layouts]").each(function () { $(this).toggle((" " + $(this).data("layouts") + " ").indexOf(" " + layout + " ") > -1); });
        }
        $("input[name=hb_layout]").on("change", sync); sync();
        var frame;
        $("#hb_p2_pick").on("click", function (e) {
            e.preventDefault();
            frame = frame || wp.media({ title: "Right panel photo", button: { text: "Use this photo" }, library: { type: "image" }, multiple: false });
            frame.off("select").on("select", function () {
                var a = frame.state().get("selection").first().toJSON();
                $("#hb_p2_image").val(a.id);
                var u = (a.sizes && a.sizes.thumbnail) ? a.sizes.thumbnail.url : a.url;
                $("#hb_p2_preview").html("<img src=\"" + u + "\" style=\"max-width:160px;height:auto\" alt=\"\">");
                $("#hb_p2_clear").show();
            });
            frame.open();
        });
        $("#hb_p2_clear").on("click", function () { $("#hb_p2_image").val(0); $("#hb_p2_preview").empty(); $(this).hide(); });
    });
    </script>';
}

add_action('save_post_woodin_home_banner', function ($post_id) {
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
        return;
    }
    if (!isset($_POST['woodin_hb_nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['woodin_hb_nonce'])), 'woodin_hb_save')) {
        return;
    }
    if (!current_user_can('edit_post', $post_id)) {
        return;
    }

    $layout = isset($_POST['hb_layout']) ? sanitize_key(wp_unslash($_POST['hb_layout'])) : 'caption';
    update_post_meta($post_id, 'hb_layout', array_key_exists($layout, woodin_hb_layouts()) ? $layout : 'caption');

    $text_fields = ['hb_eyebrow', 'hb_link1_label', 'hb_link2_label', 'hb_link3_label', 'hb_link4_label',
        'hb_p1_sub', 'hb_p1_caption', 'hb_p1_link_label', 'hb_p2_sub', 'hb_p2_caption', 'hb_p2_link_label'];
    foreach ($text_fields as $k) {
        update_post_meta($post_id, $k, isset($_POST[$k]) ? sanitize_text_field(wp_unslash($_POST[$k])) : '');
    }
    update_post_meta($post_id, 'hb_text', isset($_POST['hb_text']) ? sanitize_textarea_field(wp_unslash($_POST['hb_text'])) : '');

    foreach (['hb_focus', 'hb_focus_p1', 'hb_focus_p2'] as $k) {
        $v = isset($_POST[$k]) ? sanitize_key(wp_unslash($_POST[$k])) : 'center';
        update_post_meta($post_id, $k, array_key_exists($v, woodin_hb_focus_points()) ? $v : 'center');
    }

    $p2 = isset($_POST['hb_p2_image']) ? absint($_POST['hb_p2_image']) : 0;
    update_post_meta($post_id, 'hb_p2_image', ($p2 && wp_attachment_is_image($p2)) ? $p2 : 0);

    // Links: a site path ("/shop?cat=men") or an https URL. Anything else is dropped.
    foreach (['hb_link1_url', 'hb_link2_url', 'hb_link3_url', 'hb_link4_url', 'hb_p1_link_url', 'hb_p2_link_url'] as $k) {
        $raw = isset($_POST[$k]) ? trim(sanitize_text_field(wp_unslash($_POST[$k]))) : '';
        $ok  = ($raw !== '' && preg_match('#^/(?![/\\\\])#', $raw)) || stripos($raw, 'https://') === 0;
        update_post_meta($post_id, $k, $ok ? $raw : '');
    }
});

add_filter('manage_woodin_home_banner_posts_columns', function ($cols) {
    return ['cb' => $cols['cb'], 'title' => 'Name', 'hb_layout' => 'Design', 'hb_image' => 'Image', 'menu_order' => 'Order', 'date' => $cols['date']];
});
add_action('manage_woodin_home_banner_posts_custom_column', function ($col, $post_id) {
    if ($col === 'hb_layout') {
        $all = woodin_hb_layouts();
        echo esc_html($all[get_post_meta($post_id, 'hb_layout', true)] ?? '-');
    } elseif ($col === 'hb_image') {
        echo has_post_thumbnail($post_id) ? get_the_post_thumbnail($post_id, [80, 50]) : '<em>no image</em>';
    } elseif ($col === 'menu_order') {
        echo (int) get_post_field('menu_order', $post_id);
    }
}, 10, 2);
add_filter('manage_edit-woodin_home_banner_sortable_columns', function ($cols) {
    $cols['menu_order'] = 'menu_order';
    return $cols;
});

/** [url, width, height, alt] for an attachment id at a size, or null when it is not an image. */
function woodin_hb_image($id, $size)
{
    if (!$id || !wp_attachment_is_image($id)) {
        return null;
    }
    $src = wp_get_attachment_image_src($id, $size);
    if (!$src) {
        return null;
    }
    return ['url' => $src[0], 'width' => (int) $src[1], 'height' => (int) $src[2], 'alt' => (string) get_post_meta($id, '_wp_attachment_image_alt', true)];
}

function woodin_hb_focus_css($key)
{
    $all = woodin_hb_focus_points();
    $p   = $all[$key] ?? $all['center'];
    return $p[1] . '% ' . $p[2] . '%';
}

/** Public read-only endpoint for the eshop: GET /wp-json/woodin/v1/home-banners */
add_action('rest_api_init', function () {
    register_rest_route('woodin/v1', '/home-banners', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => function () {
            $posts = get_posts([
                'post_type'      => 'woodin_home_banner',
                'post_status'    => 'publish',
                'posts_per_page' => WOODIN_HB_MAX,
                'orderby'        => ['menu_order' => 'ASC', 'date' => 'DESC'],
            ]);

            $out = [];
            foreach ($posts as $p) {
                $m      = function ($k) use ($p) {
                    return (string) get_post_meta($p->ID, $k, true);
                };
                $layout = array_key_exists($m('hb_layout'), woodin_hb_layouts()) ? $m('hb_layout') : 'caption';
                $item   = ['id' => $p->ID, 'layout' => $layout];

                if ($layout === 'split') {
                    $panels = [];
                    foreach ([1, 2] as $n) {
                        $img = woodin_hb_image($n === 1 ? (int) get_post_thumbnail_id($p->ID) : (int) $m('hb_p2_image'), 'woodin_hero_panel');
                        if (!$img) {
                            continue 2; // both photos are needed, or the slide is skipped
                        }
                        $k        = 'hb_p' . $n . '_';
                        $panels[] = [
                            'image'     => $img,
                            'focus'     => woodin_hb_focus_css($m($n === 1 ? 'hb_focus_p1' : 'hb_focus_p2')),
                            'sub'       => $m($k . 'sub'),
                            'caption'   => $m($k . 'caption'),
                            'linkLabel' => $m($k . 'link_label'),
                            'linkUrl'   => $m($k . 'link_url'),
                        ];
                    }
                    $item['panels'] = $panels;
                } else {
                    $img = woodin_hb_image((int) get_post_thumbnail_id($p->ID), 'woodin_hero');
                    if (!$img) {
                        continue; // a slide without a photo is not shown
                    }
                    $links = [];
                    foreach ([1, 2, 3, 4] as $n) {
                        if ($m("hb_link{$n}_label") !== '' && $m("hb_link{$n}_url") !== '') {
                            $links[] = ['label' => $m("hb_link{$n}_label"), 'url' => $m("hb_link{$n}_url")];
                        }
                        if ($layout === 'caption') {
                            break; // one button
                        }
                    }
                    $item += [
                        'image'   => $img,
                        'focus'   => woodin_hb_focus_css($m('hb_focus')),
                        'eyebrow' => $m('hb_eyebrow'),
                        'heading' => html_entity_decode(get_the_title($p), ENT_QUOTES, 'UTF-8'),
                        'text'    => $layout === 'caption' ? $m('hb_text') : '',
                        'links'   => $links,
                    ];
                }
                $out[] = $item;
            }
            return rest_ensure_response($out);
        },
    ]);
});
