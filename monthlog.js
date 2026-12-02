(function() {
  function ensureLog() {
    if (typeof state === "undefined") return;
    if (!state.goalMonthLog) state.goalMonthLog = {};
  }

  function claimKeyForPeriod() {
    if (currentPeriod === "daily") return "d:" + todayKey();
    if (currentPeriod === "weekly") return "w:" + weekKey();
    return "m:" + monthKey();
  }

  var _toggle = window.toggleGoal;
  window.toggleGoal = function(id) {
    var g = state.goals[currentPeriod] && state.goals[currentPeriod].find(function(x) { return x.id === id; });
    var wasDone = g && g.done;
    _toggle(id);
    g = state.goals[currentPeriod] && state.goals[currentPeriod].find(function(x) { return x.id === id; });
    // Only log when newly completed AND not already claimed this period
    if (g && g.done && !wasDone) {
      ensureLog();
      var cat = g.category || "身體";
      if (!state.goalMonthLog[g.id]) {
        state.goalMonthLog[g.id] = { title: g.title, category: cat, months: {}, period: currentPeriod, claimed: {} };
      }
      var entry = state.goalMonthLog[g.id];
      entry.title = g.title;
      entry.category = cat;
      entry.period = currentPeriod;
      if (!entry.months) entry.months = {};
      if (!entry.claimed) entry.claimed = {};

      var ck = claimKeyForPeriod();
      if (entry.claimed[ck]) {
        // already counted for this period — skip
        return;
      }
      entry.claimed[ck] = true;
      var mk = monthKey();
      entry.months[mk] = (entry.months[mk] || 0) + 1;
      save();
    }
  };

  window.switchStatsTab = function(btn) {
    document.querySelectorAll(".stats-tab").forEach(function(t) { t.classList.remove("active"); });
    btn.classList.add("active");
    var tab = btn.dataset.stab;
    var ach = document.getElementById("statsAchView");
    var an = document.getElementById("statsAnalyticsView");
    var ml = document.getElementById("statsMonthlogView");
    if (ach) ach.style.display = tab === "ach" ? "block" : "none";
    if (an) an.style.display = tab === "analytics" ? "block" : "none";
    if (ml) ml.style.display = tab === "monthlog" ? "block" : "none";
    if (tab === "analytics" && typeof renderAnalytics === "function") renderAnalytics();
    if (tab === "monthlog") renderMonthlog();
  };

  window.catColor = function(cat) {
    var map = {
      "身體": "#7ec8a3",
      "心情": "#b39ddb",
      "學習": "#7eb0d4",
      "創作": "#f0a878",
      "財務": "#e8c547",
      "關係": "#e891a8",
      "健康 / 運動": "#7ec8a3",
      "心態 / 冥想": "#b39ddb",
      "創意": "#f0a878",
      "生活": "#c4a882",
      "戀愛": "#e891a8"
    };
    return map[cat] || "#c4a882";
  };

  function rateColor(ratio) {
    if (ratio <= 0) return null;
    if (ratio > 1) ratio = 1;
    var r1 = 0xf0, g1 = 0xe6, b1 = 0xd8;
    var r2 = 0x7e, g2 = 0xc8, b2 = 0xa3;
    var r = Math.round(r1 + (r2 - r1) * ratio);
    var g = Math.round(g1 + (g2 - g1) * ratio);
    var b = Math.round(b1 + (b2 - b1) * ratio);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function weeksInMonth(year, month) {
    var first = new Date(year, month - 1, 1);
    var last = new Date(year, month, 0);
    var start = first.getDay();
    var days = last.getDate();
    return Math.ceil((start + days) / 7);
  }

  function maxExpected(period, year, month) {
    if (period === "daily") return daysInMonth(year, month);
    if (period === "weekly") return weeksInMonth(year, month);
    return 1;
  }

  window.renderMonthlog = function() {
    ensureLog();
    var year = new Date().getFullYear();
    var nowM = new Date().getMonth() + 1;
    var map = {};
    ["daily", "weekly", "monthly"].forEach(function(p) {
      (state.goals[p] || []).forEach(function(g) {
        map[g.id] = { id: g.id, title: g.title, category: g.category || "身體", period: p };
      });
    });
    Object.keys(state.goalMonthLog || {}).forEach(function(id) {
      var log = state.goalMonthLog[id];
      if (!map[id]) {
        map[id] = {
          id: id,
          title: (log && log.title) || "已刪除的目標",
          category: (log && log.category) || "身體",
          period: (log && log.period) || ""
        };
      } else if (log) {
        map[id].title = log.title || map[id].title;
        map[id].category = log.category || map[id].category;
        if (log.period) map[id].period = log.period;
      }
    });
    var list = Object.keys(map).map(function(k) { return map[k]; });
    var header = document.getElementById("monthlogHeader");
    var box = document.getElementById("monthlogList");
    if (!header || !box) return;

    header.innerHTML =
      '<div style="font-weight:700;font-size:1rem;margin-bottom:4px">' + year + ' 年度完成紀錄</div>' +
      '<p class="monthlog-note">每個小格代表一個月份。淡黃 → 綠色 = 該月完成度愈高（每日／每週目標）。每月目標：完成即全綠。排序：每日 → 每週 → 每月。</p>';

    if (!list.length) {
      box.innerHTML = '<div class="empty" style="padding:24px 8px"><div class="emoji">📅</div>完成目標後，這裡會自動累積每月紀錄</div>';
      return;
    }

    list.forEach(function(item) {
      var months = (state.goalMonthLog[item.id] && state.goalMonthLog[item.id].months) || {};
      var doneMonths = 0;
      for (var m = 1; m <= nowM; m++) {
        var k = year + "-" + m;
        if (months[k] && months[k] > 0) doneMonths++;
      }
      item._done = doneMonths;
      item._pct = nowM ? Math.round(doneMonths / nowM * 100) : 0;
    });

    var periodOrder = { daily: 0, weekly: 1, monthly: 2 };
    var periodLabel = { daily: "每日", weekly: "每週", monthly: "每月" };
    list.sort(function(a, b) {
      var pa = periodOrder[a.period];
      var pb = periodOrder[b.period];
      if (pa === undefined) pa = 3;
      if (pb === undefined) pb = 3;
      if (pa !== pb) return pa - pb;
      return String(a.title).localeCompare(String(b.title), "zh");
    });

    box.innerHTML = list.map(function(item) {
      var months = (state.goalMonthLog[item.id] && state.goalMonthLog[item.id].months) || {};
      var dots = [];
      for (var m = 1; m <= 12; m++) {
        var k = year + "-" + m;
        var count = months[k] || 0;
        var cls = "month-dot";
        var style = "";
        var titleExtra = "";

        if (m > nowM) {
          cls += " future";
        } else if (count > 0) {
          var max = maxExpected(item.period, year, m);
          if (!max) max = 1;
          var ratio = count / max;
          if (ratio > 1) ratio = 1;
          if (item.period === "monthly") {
            cls += " on";
            titleExtra = " · 已完成";
          } else {
            var col = rateColor(ratio);
            if (col) style = ' style="background:' + col + ';color:' + (ratio > 0.55 ? '#fff' : '#5a4a3a') + '"';
            titleExtra = " · 完成 " + count + "/" + max + "（" + Math.round(ratio * 100) + "%）";
          }
        }

        dots.push(
          '<div class="' + cls + '"' + style + ' title="' + m + "月" + titleExtra + '">' + m + "</div>"
        );
      }
      var color = catColor(item.category);
      var pLabel = periodLabel[item.period] || "";
      var catLine = escapeHtml(item.category) + (pLabel ? " · " + pLabel : "");
      return (
        '<div class="log-card" style="border-left-color:' + color + '">' +
          '<div class="log-top"><span class="log-title">' + escapeHtml(item.title) + '</span>' +
          '<span class="log-meta">' + item._done + "/" + nowM + " · " + item._pct + "%</span></div>" +
          '<div class="log-cat">' + catLine + "</div>" +
          '<div class="month-dots">' + dots.join("") + "</div>" +
          '<div class="log-bar"><i style="width:' + item._pct + '%"></i></div>' +
        "</div>"
      );
    }).join("");
  };
})();
