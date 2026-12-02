(function() {
  function migrateRewardedFlags() {
    if (typeof state === "undefined" || !state.goals) return;
    ["daily", "weekly", "monthly"].forEach(function(p) {
      (state.goals[p] || []).forEach(function(g) {
        if (g.done && g.rewarded == null) g.rewarded = true;
      });
    });
  }

  function periodClaimKey() {
    if (currentPeriod === "daily") return "d:" + todayKey();
    if (currentPeriod === "weekly") return "w:" + weekKey();
    return "m:" + monthKey();
  }

  // Clear rewarded when period resets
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

    // Uncheck: clear done only, keep rewarded so re-complete won't re-award
    if (g.done) {
      g.done = false;
      save();
      if (typeof renderAll === "function") renderAll();
      toast("已取消完成狀態");
      return;
    }

    // Already rewarded this period → mark done only, no XP / counts / logs
    if (g.rewarded) {
      g.done = true;
      save();
      if (typeof renderAll === "function") renderAll();
      toast("已重新標記完成");
      return;
    }

    // First complete this period
    _prevToggle(id);
    g = list.find(function(x) { return x.id === id; });
    if (g && g.done) {
      g.rewarded = true;
      save();
    }
  };

  function tryMigrate() {
    if (typeof state !== "undefined" && state.goals) {
      migrateRewardedFlags();
    } else {
      setTimeout(tryMigrate, 200);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tryMigrate);
  } else {
    tryMigrate();
  }
})();
