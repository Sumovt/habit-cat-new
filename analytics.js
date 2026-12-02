(function() {
  window.renderAnalytics = function() {
    if (!state.history) state.history = {};
    updateStreaks();
    var rates = calcRates();

    var catMap = {};
    ["daily", "weekly"].forEach(function(p) {
      (state.goals[p] || []).forEach(function(g) {
        var cat = g.category || "生活";
        if (!catMap[cat]) catMap[cat] = { name: cat, total: 0, done: 0 };
        catMap[cat].total += 1;
        if (g.done) catMap[cat].done += 1;
      });
    });

    var cats = Object.keys(catMap).map(function(k) { return catMap[k]; });
    cats.sort(function(a, b) {
      var pa = a.total ? a.done / a.total : 0;
      var pb = b.total ? b.done / b.total : 0;
      return pb - pa || a.name.localeCompare(b.name, "zh");
    });

    var slots = [];
    for (var i = 0; i < 10; i++) slots.push(cats[i] || null);

    var grid = document.getElementById("categoryWeekGrid");
    if (grid) {
      grid.innerHTML = slots.map(function(cat) {
        if (!cat) {
          return '<div class="cat-slot empty-slot"><div class="cat-slot-inner"><span class="empty-label">未使用</span></div></div>';
        }
        var pct = cat.total ? Math.round(cat.done / cat.total * 100) : 0;
        var color = (typeof catColor === "function") ? catColor(cat.name) : "#7ec8a3";
        var ring =
          '<svg class="cat-ring" viewBox="0 0 36 36" aria-hidden="true">' +
            '<circle class="cat-ring-bg" cx="18" cy="18" r="15" pathLength="100" />' +
            '<circle class="cat-ring-fg" cx="18" cy="18" r="15" pathLength="100" stroke="' + color + '" stroke-dasharray="' + pct + ' 100" />' +
            '<text x="18" y="19.5" class="cat-ring-text">' + pct + "%</text>" +
          "</svg>";
        var sub = cat.done + " / " + cat.total + " 項已完成";
        return (
          '<div class="cat-slot">' +
            '<div class="cat-slot-inner">' +
              ring +
              '<div class="cat-slot-info">' +
                '<div class="cat-slot-name">' + escapeHtml(cat.name) + "</div>" +
                '<div class="cat-slot-sub">' + sub + "</div>" +
              "</div>" +
            "</div>" +
          "</div>"
        );
      }).join("");
    }

    var tip = document.getElementById("monthTip");
    if (tip) {
      var avg = cats.length
        ? Math.round(cats.reduce(function(s, c) { return s + (c.total ? c.done / c.total : 0); }, 0) / cats.length * 100)
        : null;
      var msg;
      if (avg === null) msg = "先在「目標」加入每日或每週任務並設定分類，這裡就會出現進度圓圈。";
      else if (avg >= 80) msg = "本週各分類平均約 " + avg + "%，節奏很穩，繼續溫柔地照顧自己。";
      else if (avg >= 40) msg = "本週平均約 " + avg + "%。不需要一次做完美，慢慢補上缺的那一角就好。";
      else msg = "本週平均約 " + avg + "%。先從一個分類開始，完成一項也值得為自己鼓掌。";
      tip.textContent = msg;
    }

    var metrics = document.getElementById("metricCards");
    if (metrics) metrics.innerHTML = "";
    var monthBox = document.getElementById("monthGoalsProgress");
    if (monthBox) monthBox.innerHTML = "";
  };
})();
