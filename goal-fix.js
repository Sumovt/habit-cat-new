(function() {
  // Mark already-done goals as rewarded so old sessions don't double-pay once
  function migrateRewardedFlags() {
    if (typeof state === "undefined" || !state.goals) return;
    ["daily", "weekly", "monthly"].forEach(function(p) {
      (state.goals[p] || []).forEach(function(g) {
        if (g.done && g.rewarded == null) g.rewarded = true;
      });
    });
  }

  // Clear rewarded flags when the period rolls over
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

  // Intercept toggle: only award XP/coins once per period
  var _prevToggle = window.toggleGoal;
  window.toggleGoal = function(id) {
    var list = state.goals[currentPeriod];
    if (!list) return;
    var g = list.find(function(x) { return x.id === id; });
    if (!g) return;

    // Uncheck → just clear done, keep rewarded flag
    if (g.done) {
      g.done = false;
      save();
      if (typeof renderAll === "function") renderAll();
      toast("已取消完成狀態");
      return;
    }

    // Re-complete after cancel in same period → no extra rewards / logs
    if (g.rewarded) {
      g.done = true;
      save();
      if (typeof renderAll === "function") renderAll();
      toast("已重新標記完成");
      return;
    }

    // First complete this period → run original (awards + month/week logs)
    _prevToggle(id);
    g = list.find(function(x) { return x.id === id; });
    if (g && g.done) {
      g.rewarded = true;
      save();
    }
  };

  // Run migration after state is likely loaded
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
