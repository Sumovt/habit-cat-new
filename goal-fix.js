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
    if (!state.goalMonthLog || !state.goalMonthLog[g.id]) return;
    var entry = state.goalMonthLog[g.id];
    if (!entry.claimed) entry.claimed = {};
    var ck = claimKeyForPeriod();
    if (!entry.claimed[ck]) return;
    delete entry.claimed[ck];
    var mk = monthKey();
    if (!entry.months) entry.months = {};
    entry.months[mk] = Math.max(0, (entry.months[mk] || 0) - 1);
    if (entry.months[mk] === 0) delete entry.months[mk];
  }

  function reverseWeekLog(g) {
    if (!state.goalWeekLog || !state.goalWeekLog[g.id]) return;
    var entry = state.goalWeekLog[g.id];
    if (!entry._claimed) entry._claimed = {};
    var ck = claimKeyForPeriod();
    if (!entry._claimed[ck]) return;
    delete entry._claimed[ck];
    var wk = weekKey();
    entry[wk] = Math.max(0, (entry[wk] || 0) - 1);
    if (entry[wk] === 0) delete entry[wk];
  }

  function reverseStats(g) {
    state.coins = Math.max(0, (state.coins || 0) - (g.coin || 0));
    state.completedCount = Math.max(0, (state.completedCount || 0) - 1);
    var key = todayKey();
    if (state.history && state.history[key]) {
      state.history[key] = Math.max(0, state.history[key] - 1);
      if (state.history[key] === 0) delete state.history[key];
    }
    var cat = g.category || "身體";
    if (state.categoryStats && state.categoryStats[cat]) {
      state.categoryStats[cat] = Math.max(0, state.categoryStats[cat] - 1);
      if (state.categoryStats[cat] === 0) delete state.categoryStats[cat];
    }
    removeXp(g.xp || 0);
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

    // Cancel → refund XP/coins and reverse all counts
    if (g.done) {
      g.done = false;
      g.rewarded = false;
      reverseStats(g);
      if (typeof updateStreaks === "function") updateStreaks();
      if (typeof checkAchievements === "function") checkAchievements();
      save();
      if (typeof renderAll === "function") renderAll();
      toast("已取消，已扣回 +" + (g.xp || 0) + " XP · +" + (g.coin || 0) + " 金幣");
      return;
    }

    // Complete → original award + logs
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
