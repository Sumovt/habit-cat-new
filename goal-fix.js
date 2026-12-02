(function() {
  function claimKeyForPeriod() {
    if (currentPeriod === "daily") return "d:" + todayKey();
    if (currentPeriod === "weekly") return "w:" + weekKey();
    return "m:" + monthKey();
  }

  function removeXp(amount) {
    if (!amount) return;
    state.xp = (state.xp || 0) - amount;
    while (state.xp < 0 && state.level > 1) {
      state.level -= 1;
      state.xp += xpForLevel(state.level);
    }
    if (state.xp < 0) state.xp = 0;
  }

  function reverseMonthLog(g) {
    if (!state.goalMonthLog) state.goalMonthLog = {};
    if (!state.goalMonthLog[g.id]) return;
    var entry = state.goalMonthLog[g.id];
    if (!entry.claimed) entry.claimed = {};
    if (!entry.months) entry.months = {};
    var ck = claimKeyForPeriod();
    delete entry.claimed[ck];
    var mk = monthKey();
    if ((entry.months[mk] || 0) > 0) {
      entry.months[mk] = entry.months[mk] - 1;
      if (entry.months[mk] <= 0) delete entry.months[mk];
    }
  }

  function reverseWeekLog(g) {
    if (!state.goalWeekLog) state.goalWeekLog = {};
    if (!state.goalWeekLog[g.id]) return;
    var entry = state.goalWeekLog[g.id];
    if (!entry._claimed) entry._claimed = {};
    var ck = claimKeyForPeriod();
    delete entry._claimed[ck];
    var wk = weekKey();
    if ((entry[wk] || 0) > 0) {
      entry[wk] = entry[wk] - 1;
      if (entry[wk] <= 0) delete entry[wk];
    }
  }

  function reverseStats(g) {
    // Coins
    state.coins = Math.max(0, (state.coins || 0) - (g.coin || 0));
    // Achievement total count
    state.completedCount = Math.max(0, (state.completedCount || 0) - 1);
    // Daily history
    var key = todayKey();
    if (state.history && state.history[key]) {
      state.history[key] = Math.max(0, state.history[key] - 1);
      if (state.history[key] === 0) delete state.history[key];
    }
    // Category lifetime stats
    var cat = g.category || "身體";
    if (state.categoryStats && state.categoryStats[cat] != null) {
      state.categoryStats[cat] = Math.max(0, state.categoryStats[cat] - 1);
      if (state.categoryStats[cat] === 0) delete state.categoryStats[cat];
    }
    // XP (and level if needed)
    removeXp(g.xp || 0);
    // Monthlog + weekly analytics counts
    reverseMonthLog(g);
    reverseWeekLog(g);
  }

  var _prevResets = window.checkResets;
  window.checkResets = function() {
    if (typeof state === "undefined") {
      if (typeof _prevResets === "function") _prevResets();
      return;
    }
    var t = todayKey(), w = weekKey(), m = monthKey();
    var willDaily = state.lastDailyReset !== t;
    var willWeekly = state.lastWeeklyReset !== w;
    var willMonthly = state.lastMonthlyReset !== m;
    if (typeof _prevResets === "function") _prevResets();
    if (willDaily) (state.goals.daily || []).forEach(function(g) { g.rewarded = false; });
    if (willWeekly) (state.goals.weekly || []).forEach(function(g) { g.rewarded = false; });
    if (willMonthly) (state.goals.monthly || []).forEach(function(g) { g.rewarded = false; });
    if (willDaily || willWeekly || willMonthly) save();
  };

  var _prevToggle = window.toggleGoal;
  window.toggleGoal = function(id) {
    var list = state.goals[currentPeriod];
    if (!list) return;
    var g = list.find(function(x) { return x.id === id; });
    if (!g) return;

    // ===== CANCEL =====
    if (g.done) {
      g.done = false;
      g.rewarded = false;
      reverseStats(g);
      if (typeof updateStreaks === "function") updateStreaks();
      if (typeof checkAchievements === "function") checkAchievements();
      save();
      if (typeof renderAll === "function") renderAll();
      // Refresh open analytics / monthlog views
      try {
        var an = document.getElementById("statsAnalyticsView");
        if (an && an.style.display !== "none" && typeof renderAnalytics === "function") renderAnalytics();
        var ml = document.getElementById("statsMonthlogView");
        if (ml && ml.style.display !== "none" && typeof renderMonthlog === "function") renderMonthlog();
      } catch (e) {}
      toast("已取消，已扣回 " + (g.xp || 0) + " XP · " + (g.coin || 0) + " 金幣");
      return;
    }

    // ===== COMPLETE =====
    _prevToggle(id);
    g = list.find(function(x) { return x.id === id; });
    if (g && g.done) {
      g.rewarded = true;
      save();
    }
  };

  function tryMigrate() {
    if (typeof state === "undefined" || !state.goals) {
      setTimeout(tryMigrate, 200);
      return;
    }
    ["daily", "weekly", "monthly"].forEach(function(p) {
      (state.goals[p] || []).forEach(function(g) {
        if (g.done && g.rewarded == null) g.rewarded = true;
      });
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tryMigrate);
  } else {
    tryMigrate();
  }
})();
