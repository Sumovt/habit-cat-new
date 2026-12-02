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
        if (!state.rewardLog[r.id]) state.rewardLog[r.id] = { title: r.title, months: {} };
        state.rewardLog[r.id].title = r.title;
        var mk = monthKey();
        state.rewardLog[r.id].months[mk] = (state.rewardLog[r.id].months[mk] || 0) + 1;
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
    var nowM = new Date().getMonth() + 1;
    var header = document.getElementById("rewardLogHeader");
    var box = document.getElementById("rewardLogList");
    if (!header || !box) return;

    header.innerHTML =
      '<div style="font-weight:700;font-size:1rem;margin-bottom:8px">' + year + ' 兌換紀錄</div>';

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
      var months = (state.rewardLog[item.id] && state.rewardLog[item.id].months) || {};
      var totalYear = 0;
      var dots = [];
      for (var m = 1; m <= 12; m++) {
        var k = year + "-" + m;
        var count = months[k] || 0;
        totalYear += count;
        var cls = "month-dot";
        if (m > nowM) cls += " future";
        else if (count > 0) cls += " on";
        dots.push(
          '<div class="' + cls + '" title="' + m + "月" + (count ? " · 兌換 " + count + " 次" : "") + '">' +
          (count > 0 ? count : m) +
          "</div>"
        );
      }
      return (
        '<div class="log-card" style="border-left-color:#f0c14a">' +
          '<div class="log-top"><span class="log-title">' + escapeHtml(item.title) + "</span>" +
          '<span class="log-meta">本年 ' + totalYear + " 次</span></div>" +
          '<div class="month-dots">' + dots.join("") + "</div>" +
        "</div>"
      );
    }).join("");
  };
})();
