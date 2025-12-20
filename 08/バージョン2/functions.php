/* ========================================================================== */
/* タイトル：ブロック生成グラフ
/* 用途　　：
/* 備考　　：
/* ========================================================================== */
add_action('wp_enqueue_scripts', function () {
  $base_url  = get_stylesheet_directory_uri() . '/04_generation';
  $base_path = get_stylesheet_directory() . '/04_generation';

  // Chart.js（CDN）
  if (!wp_script_is('chartjs', 'registered')) {
    wp_register_script(
      'chartjs',
      'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js',
      [],
      '4.4.3',
      true
    );
  }

  // mc-gen-chart.js（キャッシュ殺しのため filemtime）
  $js_path = $base_path . '/mc-gen-chart.js';
  wp_register_script(
    'mc-gen-chart',
    $base_url . '/mc-gen-chart.js',
    ['chartjs'],
    file_exists($js_path) ? filemtime($js_path) : null,
    true
  );

  // mc-gen-chart.css（キャッシュ殺しのため filemtime）
  $css_path = $base_path . '/mc-gen-chart.css';
  wp_register_style(
    'mc-gen-chart',
    $base_url . '/mc-gen-chart.css',
    [],
    file_exists($css_path) ? filemtime($css_path) : null
  );
});


add_shortcode('生成データ', function ($atts) {
  $atts = shortcode_atts([
    'id'   => '',
    'type' => 'line',
  ], $atts, '生成データ');

  $block_id = sanitize_key($atts['id']);
  if ($block_id === '') return '';

  $json_path = get_stylesheet_directory() . '/04_generation/generation.json';
  if (!file_exists($json_path)) {
    return '<div class="mc-gen-chart__error">generation.json が見つかりません。</div>';
  }

  $data = json_decode(file_get_contents($json_path), true);
  if (!is_array($data)) {
    return '<div class="mc-gen-chart__error">generation.json の形式が不正です。</div>';
  }

  // ✅ 新形式 meta / blocks 前提
  if (!isset($data['blocks']) || !is_array($data['blocks']) || !isset($data['blocks'][$block_id])) {
    return '<div class="mc-gen-chart__error">指定IDの生成データがありません。</div>';
  }

  $meta  = isset($data['meta']) && is_array($data['meta']) ? $data['meta'] : [];
  $block = $data['blocks'][$block_id];

  $canvas_id = 'mc_gen_' . $block_id . '_' . wp_generate_uuid4();

  // 必要な資産を読み込み
  wp_enqueue_script('chartjs');
  wp_enqueue_script('mc-gen-chart');
  wp_enqueue_style('mc-gen-chart');

  // JSへ渡す（mc-gen-chart.js は cfg.meta / cfg.block を読む想定）
  $payload = [
    'canvasId' => $canvas_id,
    'blockId'  => $block_id,
    'type'     => $atts['type'],
    'meta'     => $meta,
    'block'    => $block,
  ];

  // 先にキューに積む（mc-gen-chart.js が DOMContentLoaded で描画）
  $inline = 'window.__mcGenCharts = window.__mcGenCharts || [];'
          . 'window.__mcGenCharts.push(' . wp_json_encode($payload) . ');';

  wp_add_inline_script('mc-gen-chart', $inline, 'before');

  return '<div class="mc-gen-chart"><div class="mc-gen-chart__inner"><canvas id="' . esc_attr($canvas_id) . '"></canvas></div></div>';
});