<?php
/**
 * Plugin Name: Features Hotspots
 * Description: "Features" CPT with featured image and interactive hotspots (URL click-through or modal), per-hotspot color & size, and optional detached modal with animated guideline.
 * Version: 1.1.0
 * Author: ChatGPT
 * License: GPLv2 or later
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

class Features_Hotspots_Plugin {
    const META_KEY = '_feat_hotspots';
    public function __construct() {
        add_action('init', [$this, 'register_cpt']);
        add_action('add_meta_boxes', [$this, 'add_metabox']);
        add_action('save_post', [$this, 'save_meta']);
        add_action('admin_enqueue_scripts', [$this, 'admin_assets']);
        add_action('wp_enqueue_scripts', [$this, 'frontend_assets']);
        add_shortcode('features_hotspots', [$this, 'shortcode']);
    }

    public function register_cpt() {
        $labels = [
            'name' => __('Features', 'features-hotspots'),
            'singular_name' => __('Feature', 'features-hotspots'),
            'add_new_item' => __('Add New Feature','features-hotspots'),
            'edit_item' => __('Edit Feature','features-hotspots'),
        ];
        $args = [
            'labels' => $labels,
            'public' => true,
            'menu_icon' => 'dashicons-location',
            'supports' => ['title','thumbnail'],
            'show_in_rest' => true,
            'rewrite' => ['slug' => 'features'],
        ];
        register_post_type('features', $args);
    }

    public function add_metabox() {
        add_meta_box(
            'feat_hotspots_box',
            __('Hotspots', 'features-hotspots'),
            [$this, 'render_metabox'],
            'features',
            'normal',
            'high'
        );
    }

    private function default_hotspots() { return []; }

    public function render_metabox($post) {
        wp_nonce_field('feat_hotspots_save', 'feat_hotspots_nonce');
        $data = get_post_meta($post->ID, self::META_KEY, true);
        if (empty($data) || !is_array($data)) { $data = $this->default_hotspots(); }
        $thumb_id = get_post_thumbnail_id($post->ID);
        $img = $thumb_id ? wp_get_attachment_image_src($thumb_id, 'large') : false;
        ?>
        <p><?php _e('Set a Featured Image (right sidebar) – that image will be used for placing hotspots.', 'features-hotspots'); ?></p>
        <div id="feat-admin-app" data-img="<?php echo $img ? esc_url($img[0]) : ''; ?>">
            <div class="feat-admin-columns">
                <div class="feat-admin-canvas">
                    <?php if ($img): ?>
                        <div class="feat-image-stage">
                            <img id="feat-stage-img" src="<?php echo esc_url($img[0]); ?>" alt="" />
                            <div id="feat-stage-overlay"></div>
                        </div>
                        <p class="description"><?php _e('Drag the round dot to set hotspot position. If "Detached modal" is enabled, drag the square to position the popup.', 'features-hotspots'); ?></p>
                    <?php else: ?>
                        <div class="notice notice-warning inline"><p><?php _e('Please set a Featured Image to place hotspots.', 'features-hotspots'); ?></p></div>
                    <?php endif; ?>
                </div>
                <div class="feat-admin-controls">
                    <button type="button" class="button button-primary" id="feat-add-hotspot"><?php _e('Add Hotspot', 'features-hotspots'); ?></button>
                    <button type="button" class="button" id="feat-clear-hotspots"><?php _e('Remove All', 'features-hotspots'); ?></button>
                    <div id="feat-list"></div>
                </div>
            </div>
            <input type="hidden" id="feat-hotspots-field" name="feat_hotspots_field" value="<?php echo esc_attr(wp_json_encode($data)); ?>" />
        </div>
        <?php
    }

    public function save_meta($post_id) {
        if ( !isset($_POST['feat_hotspots_nonce']) || !wp_verify_nonce($_POST['feat_hotspots_nonce'], 'feat_hotspots_save') ) { return; }
        if ( defined('DOING_AUTOSAVE') && DOING_AUTOSAVE ) { return; }
        if ( isset($_POST['post_type']) && 'features' === $_POST['post_type'] ) {
            if ( ! current_user_can('edit_post', $post_id) ) { return; }
        }
        if ( isset($_POST['feat_hotspots_field']) ) {
            $json = wp_unslash($_POST['feat_hotspots_field']);
            $arr = json_decode($json, true);
            if (!is_array($arr)) { $arr = []; }
            $clean = [];
            foreach ($arr as $item) {
                $color = isset($item['color']) ? sanitize_hex_color($item['color']) : '#ff3b30';
                $size  = isset($item['size']) ? intval($item['size']) : 16;
                $url   = isset($item['url']) ? esc_url_raw($item['url']) : '';
                $clean[] = [
                    'x' => isset($item['x']) ? floatval($item['x']) : 50,
                    'y' => isset($item['y']) ? floatval($item['y']) : 50,
                    'title' => isset($item['title']) ? wp_kses_post($item['title']) : '',
                    'content' => isset($item['content']) ? wp_kses_post($item['content']) : '',
                    'detached' => !empty($item['detached']) ? 1 : 0,
                    'mx' => isset($item['mx']) ? floatval($item['mx']) : null,
                    'my' => isset($item['my']) ? floatval($item['my']) : null,
                    'url' => $url,
                    'color' => $color ?: '#ff3b30',
                    'size' => max(8, min($size, 120)),
                ];
            }
            update_post_meta($post_id, self::META_KEY, $clean);
        }
    }

    public function admin_assets($hook) {
        $screen = get_current_screen();
        if (!$screen || 'features' !== $screen->post_type) { return; }
        wp_enqueue_style('wp-color-picker');
        wp_enqueue_style('features-hotspots-admin', plugins_url('assets/admin.css', __FILE__), ['wp-color-picker'], '1.1.0');
        wp_enqueue_script('jquery');
        wp_enqueue_script('jquery-ui-draggable');
        wp_enqueue_script('wp-color-picker');
        wp_enqueue_script('features-hotspots-admin', plugins_url('assets/admin.js', __FILE__), ['jquery','jquery-ui-draggable','wp-color-picker'], '1.1.0', true);
    }

    public function frontend_assets() {
        wp_enqueue_style('features-hotspots-frontend', plugins_url('assets/frontend.css', __FILE__), [], '1.1.0');
        wp_enqueue_script('jquery');
        wp_enqueue_script('features-hotspots-frontend', plugins_url('assets/frontend.js', __FILE__), ['jquery'], '1.1.0', true);
    }

    public function shortcode($atts) {
        $atts = shortcode_atts([ 'id' => get_the_ID(), 'class' => '' ], $atts, 'features_hotspots');
        $post_id = intval($atts['id']);
        if (!$post_id) { return ''; }
        $thumb_id = get_post_thumbnail_id($post_id);
        if (!$thumb_id) { return ''; }
        $img_html = wp_get_attachment_image($thumb_id, 'full', false, [
            'class' => 'feat-image',
            'alt'   => '',
            'sizes' => '100vw',
        ]);
        if (!$img_html) { return ''; }
        $data = get_post_meta($post_id, self::META_KEY, true);
        if (!is_array($data)) { $data = []; }
        ob_start();
        ?>
        <div class="feat-wrap <?php echo esc_attr($atts['class']); ?>" data-post="<?php echo esc_attr($post_id); ?>">
            <div class="feat-image-wrap">
                <?php echo $img_html; ?>
                <div class="feat-hotspots-layer" aria-hidden="true">
                    <?php foreach ($data as $i => $h): 
                        $x = isset($h['x']) ? floatval($h['x']) : 50;
                        $y = isset($h['y']) ? floatval($h['y']) : 50;
                        $title = isset($h['title']) ? $h['title'] : '';
                        $content = isset($h['content']) ? $h['content'] : '';
                        $detached = !empty($h['detached']);
                        $mx = isset($h['mx']) ? floatval($h['mx']) : null;
                        $my = isset($h['my']) ? floatval($h['my']) : null;
                        $url = isset($h['url']) ? esc_url($h['url']) : '';
                        $color = isset($h['color']) ? $h['color'] : '#ff3b30';
                        $size = isset($h['size']) ? intval($h['size']) : 16;
                        $size = $size ? $size : 16;
                        ?>
                        <button class="feat-hotspot" type="button"
                            data-index="<?php echo esc_attr($i); ?>"
                            data-x="<?php echo esc_attr($x); ?>" data-y="<?php echo esc_attr($y); ?>"
                            data-title="<?php echo esc_attr(wp_strip_all_tags($title)); ?>"
                            data-content="<?php echo esc_attr(wp_kses_post($content)); ?>"
                            data-detached="<?php echo $detached ? '1':'0'; ?>"
                            data-mx="<?php echo $mx !== null ? esc_attr($mx) : ''; ?>"
                            data-my="<?php echo $my !== null ? esc_attr($my) : ''; ?>"
                            data-url="<?php echo esc_attr($url); ?>"
                            data-color="<?php echo esc_attr($color); ?>"
                            data-size="<?php echo esc_attr($size); ?>"
                            style="left: <?php echo esc_attr($x); ?>%; top: <?php echo esc_attr($y); ?>%; width: <?php echo esc_attr($size); ?>px; height: <?php echo esc_attr($size); ?>px;"
                            aria-label="<?php echo esc_attr(wp_strip_all_tags($title ?: __('Hotspot','features-hotspots'))); ?>"
                        ><span class="feat-pulse" style="background: <?php echo esc_attr($color); ?>; box-shadow: 0 0 0 8px <?php echo esc_attr($color); ?>30;"></span></button>
                    <?php endforeach; ?>
                </div>
                <svg class="feat-guideline" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"></svg>
                <div class="feat-modal" role="dialog" aria-modal="true" aria-hidden="true">
                    <button class="feat-close" type="button" aria-label="<?php esc_attr_e('Close', 'features-hotspots'); ?>">&times;</button>
                    <h3 class="feat-modal-title"></h3>
                    <div class="feat-modal-content"></div>
                </div>
                <div class="feat-backdrop" hidden></div>
            </div>
        </div>
        <?php
        return ob_get_clean();
    }
}

new Features_Hotspots_Plugin();
