(function() {
  var DEFAULT_CATS = ["身體", "心情", "學習", "創作", "財務", "關係"];
  var CAT_ALIAS = {
    "健康 / 運動": "身體",
    "心態 / 冥想": "心情",
    "創意": "創作",
    "生活": "身體",
    "戀愛": "關係"
  };

  function normalizeCat(cat) {
    cat = cat || "身體";
    return CAT_ALIAS[cat] || cat;
  }

  function ensureWeekLog() {
    if (typeof state === "undefined") return;
    if (!state.goalWeekLog) state.goalWeekLog = {};
  }

  function claimKeyForPeriod() {
    if (currentPeriod === "daily") return "d:" + todayKey();
    if (currentPeriod === "weekly") return "w:" + weekKey();
    return "m:" + monthKey();
  }

  function refreshAnalyticsIfOpen() {
    try {
      var panel = document.getElementById("panel-stats");
      var an = document.getElementById("statsAnalyticsView");
      if (panel && panel.classList.contains("open") && an && an.style.display !== "none") {
        renderAnalytics();
      }
    } catch (e) {}
  }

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
        if (!state.goalWeekLog[g.id]) state.goalWeekLog[g.id] = {};
        if (!state.goalWeekLog[g.id]._claimed) state.goalWeekLog[g.id]._claimed = {};
        var ck = claimKeyForPeriod();
        // Only count once per period unit (day/week/month)
        if (!state.goalWeekLog[g.id]._claimed[ck]) {
          state.goalWeekLog[g.id]._claimed[ck] = true;
          var wk = weekKey();
          state.goalWeekLog[g.id][wk] = (state.goalWeekLog[g.id][wk] || 0) + 1;
          save();
        }
      }
      refreshAnalyticsIfOpen();
    };
  }

  var _prevSwitch = window.switchStatsTab;
  window.switchStatsTab = function(btn) {
    if (typeof _prevSwitch === "function") _prevSwitch(btn);
    else {
      document.querySelectorAll(".stats-tab").forEach(function(t) { t.classList.remove("active"); });
      btn.classList.add("active");
      var tab0 = btn.dataset.stab;
      var ach = document.getElementById("statsAchView");
      var an = document.getElementById("statsAnalyticsView");
      var ml = document.getElementById("statsMonthlogView");
      if (ach) ach.style.display = tab0 === "ach" ? "block" : "none";
      if (an) an.style.display = tab0 === "analytics" ? "block" : "none";
      if (ml) ml.style.display = tab0 === "monthlog" ? "block" : "none";
    }
    if (btn.dataset.stab === "analytics") {
      setTimeout(function() { renderAnalytics(); }, 0);
    }
  };

  var _prevOpen = window.openPanel;
  if (typeof _prevOpen === "function") {
    window.openPanel = function(name) {
      _prevOpen(name);
      if (name === "stats") {
        setTimeout(function() {
          var active = document.querySelector(".stats-tab.active");
          if (active && active.dataset.stab === "analytics") renderAnalytics();
        }, 50);
      }
    };
  }

  window.renderAnalytics = function() {
    if (!state.history) state.history = {};
    ensureWeekLog();
    if (typeof updateStreaks === "function") updateStreaks();

    var wk = weekKey();
    var catMap = {};

    DEFAULT_CATS.forEach(function(name) {
      catMap[name] = { name: name, den: 0, num: 0, daily: 0, weekly: 0, isDefault: true };
    });

    (state.goals.daily || []).forEach(function(g) {
      var cat = normalizeCat(g.category);
      if (!catMap[cat]) catMap[cat] = { name: cat, den: 0, num: 0, daily: 0, weekly: 0, isDefault: false };
      catMap[cat].den += 7;
      catMap[cat].daily += 1;
      var logged = (state.goalWeekLog[g.id] && state.goalWeekLog[g.id][wk]) || 0;
      if (g.done && logged < 1) logged = 1;
      if (logged > 7) logged = 7;
      catMap[cat].num += logged;
    });

    (state.goals.weekly || []).forEach(function(g) {
      var cat = normalizeCat(g.category);
      if (!catMap[cat]) catMap[cat] = { name: cat, den: 0, num: 0, daily: 0, weekly: 0, isDefault: false };
      catMap[cat].den += 1;
      catMap[cat].weekly += 1;
      var logged = (state.goalWeekLog[g.id] && state.goalWeekLog[g.id][wk]) || 0;
      if (g.done && logged < 1) logged = 1;
      if (logged > 1) logged = 1;
      catMap[cat].num += logged;
    });

    var cats = [];
    DEFAULT_CATS.forEach(function(name) {
      if (catMap[name]) cats.push(catMap[name]);
    });
    Object.keys(catMap).forEach(function(k) {
      if (DEFAULT_CATS.indexOf(k) === -1) cats.push(catMap[k]);
    });

    var slots = [];
    for (var i = 0; i < 10; i++) slots.push(cats[i] || null);

    var grid = document.getElementById("categoryWeekGrid");
    if (!grid) return;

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
      var line1 = cat.den ? (cat.num + " / " + cat.den) : "0 / 0";
      var line2 = parts.length ? "（" + parts.join(" + ") + "）" : "（尚未加入目標）";
      return (
        '<div class="cat-slot">' +
          '<div class="cat-slot-inner">' +
            ring +
            '<div class="cat-slot-info">' +
              '<div class="cat-slot-name">' + escapeHtml(cat.name) + "</div>" +
              '<div class="cat-slot-sub">' + line1 + "</div>" +
              '<div class="cat-slot-sub2">' + line2 + "</div>" +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    var tip = document.getElementById("monthTip");
    if (tip) {
      var withGoals = cats.filter(function(c) { return c.den > 0; });
      var avg = withGoals.length
        ? Math.round(withGoals.reduce(function(s, c) { return s + c.num / c.den; }, 0) / withGoals.length * 100)
        : null;
      var msg;
      if (avg === null) msg = "先在「目標」加入每日或每週任務並設定分類，圓圈就會開始累積進度。分母：每日×7、每週×1。";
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
