(function() {
  function ensureRewardLog() {
    if (typeof state === "undefined") return;
    if (!state.rewardLog) state.rewardLog = {};
  }

  if (!window._habitCatRewardLogWrapped) {
    window._habitCatRewardLogWrapped = true;
    var _prevBuy = window.buyReward;
    window.buyReward = function(id) {
      var r = state.rewards && state.rewards.find(function(x) { return x.id === id; });
      var coinsBefore = state.coins;
      _prevBuy(id);
      if (r && state.coins < coinsBefore) {
        ensureRewardLog();
        if (!state.rewardLog[r.id]) {
          state.rewardLog[r.id] = { title: r.title, months: {}, weeks: {} };
        }
        var entry = state.rewardLog[r.id];
        entry.title = r.title;
        if (!entry.months) entry.months = {};
        if (!entry.weeks) entry.weeks = {};
        var mk = monthKey();
        var wk = weekKey();
        entry.months[mk] = (entry.months[mk] || 0) + 1;
        entry.weeks[wk] = (entry.weeks[wk] || 0) + 1;
        save();
        var logView = document.getElementById("shopLogView");
        if (logView && logView.style.display !== "none") renderRewardLog();
      }
    };
  }

  window.switchShopTab = function(btn) {
    document.querySelectorAll("#panel-shop .stats-tab").forEach(function(t) { t.classList.remove("active"); });
    btn.classList.add("active");
    var tab = btn.dataset.shtab;
    var store = document.getElementById("shopStoreView");
    var log = document.getElementById("shopLogView");
    if (store) store.style.display = tab === "shop" ? "block" : "none";
    if (log) log.style.display = tab === "log" ? "block" : "none";
    if (tab === "log") renderRewardLog();
    if (tab === "shop" && typeof renderShop === "function") renderShop();
  };

  window.renderRewardLog = function() {
    ensureRewardLog();
    var year = new Date().getFullYear();
    var mk = monthKey();
    var wk = weekKey();
    var header = document.getElementById("rewardLogHeader");
    var box = document.getElementById("rewardLogList");
    if (!header || !box) return;

    header.innerHTML =
      '<p class="monthlog-note" style="margin-bottom:0">每項獎勵的本週、本月、本年兌換次數。</p>';

    var map = {};
    (state.rewards || []).forEach(function(r) {
      map[r.id] = { id: r.id, title: r.title };
    });
    Object.keys(state.rewardLog || {}).forEach(function(id) {
      var log = state.rewardLog[id];
      if (!map[id]) {
        map[id] = { id: id, title: (log && log.title) || "已刪除的獎勵" };
      } else if (log && log.title) {
        map[id].title = log.title;
      }
    });

    var list = Object.keys(map).map(function(k) { return map[k]; });
    list.sort(function(a, b) {
      return String(a.title).localeCompare(String(b.title), "zh");
    });

    if (!list.length) {
      box.innerHTML = '<div class="empty" style="padding:24px 8px"><div class="emoji">📜</div>還沒有兌換紀錄<br><span style="font-size:0.85rem">在「商店」兌換後會出現在這裡</span></div>';
      return;
    }

    box.innerHTML = list.map(function(item) {
      var log = state.rewardLog[item.id] || { months: {}, weeks: {} };
      var months = log.months || {};
      var weeks = log.weeks || {};
      var weekCount = weeks[wk] || 0;
      var monthCount = months[mk] || 0;
      var yearCount = 0;
      Object.keys(months).forEach(function(k) {
        if (k.indexOf(year + "-") === 0) yearCount += months[k] || 0;
      });

      return (
        '<div class="reward-card" style="flex-direction:column;align-items:flex-start;gap:6px">' +
          '<div style="font-weight:600;font-size:0.95rem;color:#4a3f35">' + escapeHtml(item.title) + "</div>" +
          '<div style="font-size:0.85rem;color:#6a5a4a;line-height:1.6">' +
            "本週 " + weekCount + " 次　本月 " + monthCount + " 次　本年 " + yearCount + " 次" +
          "</div>" +
        "</div>"
      );
    }).join("");
  };
})();
