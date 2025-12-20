(() => {
  function buildLabels(yMin, yMax) {
    const labels = [];
    for (let y = yMin; y <= yMax; y++) labels.push(y);
    return labels;
  }

  function renderOne(cfg) {
    const el = document.getElementById(cfg.canvasId);
    if (!el) return;

    const series = cfg.series || {};
    const yMin = Number(series.yMin ?? -64);
    const yMax = Number(series.yMax ?? 319);
    const values = Array.isArray(series.values) ? series.values : [];

    const labels = buildLabels(yMin, yMax);

    // valuesが足りない/多いときの保険
    const n = labels.length;
    const data = values.slice(0, n);
    while (data.length < n) data.push(0);

    const ctx = el.getContext("2d");

    new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: cfg.blockId,
            data,
            pointRadius: 0,
            borderWidth: 2,
            tension: 0.25,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => `高度Y=${items[0].label}`,
              label: (item) => `生成量: ${item.formattedValue}`,
            },
          },
        },
        scales: {
          // 横軸：高度(Y)
          x: {
            title: { display: true, text: "高度 (Y)" },
            ticks: {
              // -60, -40, -20, 0, 20... のみ表示（20刻み）
              callback: function (value) {
                const y = Number(this.getLabelForValue(value));

                // 20刻み & -60から表示（-64は出さない）
                if (Number.isFinite(y) && y >= -60 && y % 20 === 0) {
                  return y;
                }
                return "";
              },
              // autoSkipは切ってOK（callbackで間引くため）
              autoSkip: false,
              maxRotation: 0,
              minRotation: 0,
            },
          },

          // 縦軸：生成量
          y: {
            beginAtZero: true,
            title: { display: true, text: "生成量" },
          },
        },
      },
    });
  }

  function boot() {
    const list = window.__mcGenCharts || [];
    list.forEach(renderOne);
    window.__mcGenCharts = []; // 再描画防止
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
