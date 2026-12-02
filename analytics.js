(function() {
  function ensureWeekLog() {
    if (typeof state === "undefined") return;
    if (!state.goalWeekLog) state.goalWeekLog = {};
  }

  // Wrap toggleGoal once to accumulate weekly completion counts for daily goals
  if (!window._habitCatWeekLogWrapped) {
    window._habitCatWeekLogWrapped = true;
    var _prevToggle = window.toggleGoal;
    window.toggleGoal = function(id) {
      var g = state.goals[currentPeriod] && state.goals[currentPeriod].find(function(x) { return x.id === id; });
      var wasDone = g && g.done;
      _prevToggle(id);
      g = state.goals[currentPeriod] && state.goals[currentPeriod].find(function(x) { return x.id === id; });
      if (g && g.done && !wasDone) {
        ensureWeekLog();
        var wk = weekKey();
        if (!state.goalWeekLog[g.id]) state.goalWeekLog[g.id] = {};
        state.goalWeekLog[g.id][wk] = (state.goalWeekLog[g.id][wk] || 0) + 1;
        save();
      }
    };
  }

  window.renderAnalytics = function() {
    if (!state.history) state.history = {};
    ensureWeekLog();
    updateStreaks();

    var wk = weekKey();
    var catMap = {};

    // Daily goals: each contributes 7 to denominator (once per day in a week)
    (state.goals.daily || []).forEach(function(g) {
      var cat = g.category || "生活";
      if (!catMap[cat]) catMap[cat] = { name: cat, den: 0, num: 0, daily: 0, weekly: 0 };
      catMap[cat].den += 7;
      catMap[cat].daily += 1;
      var logged = (state.goalWeekLog[g.id] && state.goalWeekLog[g.id][wk]) || 0;
      // Fallback: if done today but log empty (old data), count at least 1
      if (g.done && logged < 1) logged = 1;
      if (logged > 7) logged = 7;
      catMap[cat].num += logged;
    });

    // Weekly goals: each contributes 1 to denominator
    (state.goals.weekly || []).forEach(function(g) {
      var cat = g.category || "生活";
      if (!catMap[cat]) catMap[cat] = { name: cat, den: 0, num: 0, daily: 0, weekly: 0 };
      catMap[cat].den += 1;
      catMap[cat].weekly += 1;
      var logged = (state.goalWeekLog[g.id] && state.goalWeekLog[g.id][wk]) || 0;
      if (g.done && logged < 1) logged = 1;
      if (logged > 1) logged = 1;
      catMap[cat].num += logged;
    });

    var cats = Object.keys(catMap).map(function(k) { return catMap[k]; });
    cats.sort(function(a, b) {
      var pa = a.den ? a.num / a.den : 0;
      var pb = b.den ? b.num / b.den : 0;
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
        var pct = cat.den ? Math.round(cat.num / cat.den * 100) : 0;
        if (pct > 100) pct = 100;
        var color = (typeof catColor === "function") ? catColor(cat.name) : "#7ec8a3";
        var ring =
          '<svg class="cat-ring" viewBox="0 0 36 36" aria-hidden="true">' +
            '<circle class="cat-ring-bg" cx="18" cy="18" r="15" pathLength="100" />' +
            '<circle class="cat-ring-fg" cx="18" cy="18" r="15" pathLength="100" stroke="' + color + '" stroke-dasharray="' + pct + ' 100" />' +
            '<text x="18" y="19.5" class="cat-ring-text">' + pct + "%</text>" +
          "</svg>";
        var parts = [];
        if (cat.daily) parts.push(cat.daily + " 每日×7");
        if (cat.weekly) parts.push(cat.weekly + " 每週×1");
        var sub = cat.num + " / " + cat.den + "（" + parts.join(" + ") + "）";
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
        ? Math.round(cats.reduce(function(s, c) { return s + (c.den ? c.num / c.den : 0); }, 0) / cats.length * 100)
        : null;
      var msg;
      if (avg === null) msg = "先在「目標」加入每日或每週任務並設定分類，這裡就會出現進度圓圈。分母：每日目標算 7、每週目標算 1。";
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
