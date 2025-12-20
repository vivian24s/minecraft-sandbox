(() => {
  function buildLabels(yMin, yMax, step = 1) {
    const labels = [];
    for (let y = yMin; y <= yMax; y += step) labels.push(y);
    return labels;
  }

  function normalize(cfg) {
    const meta = cfg.meta || {};
    const block = cfg.block || {};

    return {
      yMin: Number(meta.yMin ?? -64),
      yMax: Number(meta.yMax ?? 319),
      step: Number(meta.step ?? 1),
      version: String(meta.version ?? ""),
      unit: String(meta.unit ?? "生成量"),
      label: String(block.label ?? cfg.blockId ?? ""),
      values: Array.isArray(block.values) ? block.values : [],
    };
  }

  function waitForChartThen(fn, tries = 60) {
    if (window.Chart) return fn();
    if (tries <= 0) return;
    setTimeout(() => waitForChartThen(fn, tries - 1), 100);
  }

  function renderOne(cfg) {
    const el = document.getElementById(cfg.canvasId);
    if (!el) return;

    waitForChartThen(() => {
      const s = normalize(cfg);

      const labels = buildLabels(s.yMin, s.yMax, s.step);
      const n = labels.length;

      const data = s.values.slice(0, n);
      while (data.length < n) data.push(0);

      const ctx = el.getContext("2d");

      new Chart(ctx, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: s.label,
              data,
              pointRadius: 0,          // 点は見せない
              pointHoverRadius: 0,     // ホバーしても点は出さない
              pointHitRadius: 25,      // ✅ 当たり判定だけ大きくして操作しやすく
              borderWidth: 1,          // ✅ 線を細く
              tension: 0.25,
              borderCapStyle: "round",
              borderJoinStyle: "round",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,

          // ✅ どこにカーソルを置いても、X（高度）基準で拾う
          interaction: {
            mode: "index",
            intersect: false, // ← 点に当てなくてOK
            axis: "x",
          },

          plugins: {
            legend: { display: false },

            // タイトル（version表示）
            title: {
              display: true,
              text: s.version
                ? `${s.label} の生成分布（${s.version}）`
                : `${s.label} の生成分布`,
              padding: { top: 8, bottom: 4 },
            },

            // サブタイトル（unit表示）
            subtitle: {
              display: true,
              text: `${s.unit}`,
              padding: { bottom: 10 },
              font: { size: 12 },
            },

            tooltip: {
              // ✅ tooltip も同じ挙動に
              mode: "index",
              intersect: false,

              callbacks: {
                title: (items) => `高度Y=${items[0].label}`,
                label: (item) => `${s.unit}: ${item.formattedValue}`,
              },
            },
          },

          scales: {
            x: {
              title: { display: true, text: "高度 (Y)" },

              // メモリ文字は20刻みだけ表示（-60以上）
              ticks: {
                callback: function (value) {
                  const y = Number(this.getLabelForValue(value));
                  if (!Number.isFinite(y)) return "";
                  return y >= -60 && y % 20 === 0 ? y : "";
                },
                autoSkip: false,
                maxRotation: 0,
                minRotation: 0,
              },

              // ✅ 1刻み補助線を消して、20刻みだけ線を出す
              grid: {
                drawTicks: false,
                color: (ctx) => {
                  const y = ctx.tick.value;
                  return y >= -60 && y % 20 === 0
                    ? "rgba(0,0,0,0.12)"
                    : "rgba(0,0,0,0)";
                },
              },
            },

            y: {
              beginAtZero: true,
              title: { display: false }, // 左の縦軸タイトルは出さない
            },
          },
        },
      });
    });
  }

  function boot() {
    const list = window.__mcGenCharts || [];
    list.forEach(renderOne);
    window.__mcGenCharts = [];
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
