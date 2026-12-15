<?php
/**
 * Plugin Name: Woodin product hover image
 * Description: Adds a "Hover image" box to each product (right-hand column of the product screen). The eshop shows that photo when a customer hovers over the product in the shop. Leave it empty and the eshop uses the product's second photo.
 * Version: 1.0.0
 *
 * INSTALL: upload this file to wp-content/mu-plugins/ with the other woodin-*.php files. Nothing to activate.
 *
 * HOW STAFF USE IT: Products > edit a product > "Hover image" (right column) > Set hover image, choose any photo from the media
 * library (a model shot works well) > Update. "Remove" goes back to the automatic choice. Changes show in the shop within about 5 minutes.
 */

if (!defined('ABSPATH')) {
    exit;
}

const WOODIN_HOVER_META = '_woodin_hover_image_id';

/* ----------------------------------------------------------- product screen */

add_action('add_meta_boxes', function () {
    add_meta_box('woodin_hover', 'Hover image', 'woodin_hover_box', 'product', 'side', 'low');
});

add_action('admin_enqueue_scripts', function ($hook) {
    if ($hook === 'post.php' || $hook === 'post-new.php') {
        $screen = get_current_screen();
        if ($screen && $screen->post_type === 'product') {
            wp_enqueue_media();
        }
    }
});

function woodin_hover_box($post)
{
    $id  = (int) get_post_meta($post->ID, WOODIN_HOVER_META, true);
    $url = $id ? wp_get_attachment_image_url($id, 'medium') : '';
    wp_nonce_field('woodin_hover_save', 'woodin_hover_nonce');
    ?>
    <div id="woodin-hover">
        <p class="description" style="margin-top:0">The photo shown when a customer hovers over this product in the shop. Leave empty to use the product's second photo.</p>
        <p><img id="woodin-hover-preview" src="<?php echo esc_url($url); ?>" alt="" style="max-width:100%;height:auto;<?php echo $url ? '' : 'display:none'; ?>"></p>
        <input type="hidden" name="woodin_hover_id" id="woodin-hover-id" value="<?php echo (int) $id; ?>">
        <p>
            <button type="button" class="button" id="woodin-hover-set"><?php echo $id ? 'Change hover image' : 'Set hover image'; ?></button>
            <button type="button" class="button-link-delete" id="woodin-hover-remove" style="<?php echo $id ? '' : 'display:none'; ?>">Remove</button>
        </p>
    </div>
    <script>
    (function () {
        var set = document.getElementById('woodin-hover-set'), rm = document.getElementById('woodin-hover-remove'),
            input = document.getElementById('woodin-hover-id'), img = document.getElementById('woodin-hover-preview'), frame;
        set.addEventListener('click', function (e) {
            e.preventDefault();
            if (!frame) {
                frame = wp.media({ title: 'Choose the hover image', button: { text: 'Use this photo' }, library: { type: 'image' }, multiple: false });
                frame.on('select', function () {
                    var a = frame.state().get('selection').first().toJSON();
                    input.value = a.id;
                    img.src = (a.sizes && a.sizes.medium ? a.sizes.medium.url : a.url);
                    img.style.display = '';
                    rm.style.display = '';
                    set.textContent = 'Change hover image';
                });
            }
            frame.open();
        });
        rm.addEventListener('click', function (e) {
            e.preventDefault();
            input.value = '';
            img.style.display = 'none';
            rm.style.display = 'none';
            set.textContent = 'Set hover image';
        });
    })();
    </script>
    <?php
}

add_action('woocommerce_process_product_meta', function ($post_id) {
    if (!isset($_POST['woodin_hover_nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['woodin_hover_nonce'])), 'woodin_hover_save')) {
        return;
    }
    if (!current_user_can('edit_product', $post_id)) {
        return;
    }
    $id = isset($_POST['woodin_hover_id']) ? absint($_POST['woodin_hover_id']) : 0;
    if ($id && wp_attachment_is_image($id)) {
        update_post_meta($post_id, WOODIN_HOVER_META, $id);
    } else {
        delete_post_meta($post_id, WOODIN_HOVER_META);
    }
});

/* ------------------------------------------------ read by the eshop (Store API) */

/** The hover photo's address, or '' when none is set. Large enough for a shop card on a sharp screen. */
function woodin_hover_url($product_id)
{
    $id = (int) get_post_meta($product_id, WOODIN_HOVER_META, true);
    if (!$id) {
        return '';
    }
    $url = wp_get_attachment_image_url($id, 'large');
    return $url ? $url : '';
}

// Adds extensions.woodin.hover to every product the public Store API returns (/wp-json/wc/store/v1/products).
add_action('woocommerce_blocks_loaded', function () {
    if (!function_exists('woocommerce_store_api_register_endpoint_data') || !class_exists('Automattic\WooCommerce\StoreApi\Schemas\V1\ProductSchema')) {
        return;
    }
    woocommerce_store_api_register_endpoint_data([
        'endpoint'        => Automattic\WooCommerce\StoreApi\Schemas\V1\ProductSchema::IDENTIFIER,
        'namespace'       => 'woodin',
        'data_callback'   => function ($product) {
            return ['hover' => woodin_hover_url($product->get_id())];
        },
        'schema_callback' => function () {
            return ['hover' => ['description' => 'Photo shown when hovering over the product in the shop.', 'type' => 'string', 'context' => ['view'], 'readonly' => true]];
        },
        'schema_type'     => ARRAY_A,
    ]);
});
