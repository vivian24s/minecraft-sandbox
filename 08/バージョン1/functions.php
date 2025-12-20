/* ========================================================================== */
/* タイトル：ブロック生成グラフ
/* 用途　　：
/* 備考　　：
/* ========================================================================== */
add_action('wp_enqueue_scripts', function () {
  // Chart.js（CDN）
  wp_register_script(
    'chartjs',
    'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js',
    [],
    null,
    true
  );

  // 04_generation配下のJS/CSS
  wp_register_script(
    'mc-gen-chart',
    get_stylesheet_directory_uri() . '/04_generation/mc-gen-chart.js',
    ['chartjs'],
    '1.0.0',
    true
  );

  wp_register_style(
    'mc-gen-chart',
    get_stylesheet_directory_uri() . '/04_generation/mc-gen-chart.css',
    [],
    '1.0.0'
  );
});

add_shortcode('生成データ', function ($atts) {
  $atts = shortcode_atts([
    'id' => '',
    'type' => 'line',
  ], $atts, '生成データ');

  $block_id = sanitize_key($atts['id']);
  if ($block_id === '') return '';

  // JSONも子テーマ内に置く
  $json_path = get_stylesheet_directory() . '/04_generation/generation.json';
  if (!file_exists($json_path)) {
    return '<div class="mc-gen-chart__error">generation.json が見つかりません。</div>';
  }

  $json = file_get_contents($json_path);
  $data = json_decode($json, true);
  if (!is_array($data) || !isset($data[$block_id])) {
    return '<div class="mc-gen-chart__error">指定IDの生成データがありません。</div>';
  }

  $canvas_id = 'mc_gen_' . $block_id . '_' . wp_generate_uuid4();

  wp_enqueue_script('chartjs');
  wp_enqueue_script('mc-gen-chart');
  wp_enqueue_style('mc-gen-chart');

  $payload = [
    'canvasId' => $canvas_id,
    'blockId'  => $block_id,
    'type'     => $atts['type'],
    'series'   => $data[$block_id],
  ];

  $init = 'window.__mcGenCharts = window.__mcGenCharts || []; window.__mcGenCharts.push(' . wp_json_encode($payload) . ');';
  wp_add_inline_script('mc-gen-chart', $init, 'before');

  return '<div class="mc-gen-chart"><canvas id="' . esc_attr($canvas_id) . '"></canvas></div>';
});