(function () {
  "use strict";

  var PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.parkingwhere.app";
  var HUB_URL = "./index.html";
  var SHARE_URL = "https://jeongsomi71-hash.github.io/parkingFile/play/";
  var GAME = (document.documentElement.dataset.demoGame || "puzzle").toLowerCase();
  var STORE_KEY = "sp_web_demo_v1_" + GAME;
  var IS_ZERO_INDEXED = (GAME === "puzzle" || GAME === "assign");
  var MAX_UNLOCK = IS_ZERO_INDEXED ? 2 : 3; // 0,1,2 or 1,2,3 (Stages 1..3)

  function todayKst() {
    var k = new Date(Date.now() + (new Date().getTimezoneOffset() * 60000) + 9 * 3600000);
    return k.getFullYear() + "-" +
      String(k.getMonth() + 1).padStart(2, "0") + "-" +
      String(k.getDate()).padStart(2, "0");
  }

  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function sanitizeState(st) {
    var out = Object.assign({}, st || {});
    out.dateKey = todayKst();
    out.hearts = 5;
    if (GAME === "puzzle") {
      out.unlocked = MAX_UNLOCK;
      out.freeAdvanceStage = MAX_UNLOCK;
      out.startedToday = true;
      var arr = Array.isArray(out.cleared) ? out.cleared.slice(0, 8) : [];
      while (arr.length < 8) arr.push(false);
      for (var i = 3; i < 8; i++) arr[i] = false;
      out.cleared = arr;
    } else if (GAME === "assign") {
      out.unlockedStage = MAX_UNLOCK;
      out.freeAdvanceStage = MAX_UNLOCK;
      var cs = (out.clearedStages && typeof out.clearedStages === "object") ? Object.assign({}, out.clearedStages) : {};
      for (var k = 3; k < 10; k++) delete cs[k];
      out.clearedStages = cs;
    } else {
      out.unlockedStage = MAX_UNLOCK;
      out.freeAdvanceStage = MAX_UNLOCK;
      out.startedToday = true;
      var cd = (out.cleared && typeof out.cleared === "object") ? Object.assign({}, out.cleared) : {};
      for (var n = 4; n <= 10; n++) delete cd[n];
      out.cleared = cd;
    }
    return out;
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(sanitizeState(st)));
    } catch (e) {}
  }

  function showToast(msg) {
    if (!document.body) return;
    var old = document.getElementById("web-demo-toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.id = "web-demo-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      el.classList.add("show");
    }, 10);
    setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 250);
    }, 2400);
  }

  function openModal(reason) {
    if (!document.body) return;
    var modal = document.getElementById("web-demo-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "web-demo-modal";
      modal.innerHTML =
        '<div class="wd-card" role="dialog" aria-modal="true" aria-labelledby="wd-title">' +
        '  <div class="wd-badge">웹 맛보기 안내</div>' +
        '  <h2 id="wd-title">🎉 3단계까지 맛보기 완료!</h2>' +
        '  <p class="wd-desc"><strong>4~10단계</strong>, 매일 자정 바뀌는 새 판, 전국·우리 단지 랭킹 대결, 그리고 실제 내 아파트 지하주차장 <strong>자동 위치 기록</strong>은 앱에서 무료로 이용하실 수 있어요!</p>' +
        '  <a class="wd-cta" href="' + PLAY_STORE_URL + '" target="_blank" rel="noopener">📲 Google Play 무료 설치하기</a>' +
        '  <div class="wd-actions">' +
        '    <a class="wd-btn" href="' + HUB_URL + '">🎮 다른 미니게임</a>' +
        '    <button type="button" class="wd-btn wd-close">계속 1~3단계 연습</button>' +
        '  </div>' +
        '  <p class="wd-note">※ Android 공식 출시 · iOS/PC에서는 1~3단계 웹 맛보기를 무제한 즐길 수 있어요.</p>' +
        '</div>';
      modal.addEventListener("click", function (e) {
        if (e.target === modal || (e.target.closest && e.target.closest(".wd-close"))) {
          modal.classList.remove("open");
        }
      });
      document.body.appendChild(modal);
    }
    var titleEl = modal.querySelector("#wd-title");
    if (titleEl) {
      titleEl.textContent = reason === "stage4"
        ? "🔒 4단계부터는 앱에서 무료!"
        : "🎉 3단계까지 맛보기 완료!";
    }
    modal.classList.add("open");
  }
  window.openWebDemoAppModal = openModal;

  function copyShareLink() {
    if (navigator.share) {
      navigator.share({
        title: "스마트 주차 미니게임 3종 맛보기",
        text: "설치 없이 1~3단계 무제한 체험해 보세요!",
        url: SHARE_URL
      }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SHARE_URL).then(function () {
        showToast("🔗 맛보기 링크가 복사되었어요!");
      }).catch(function () {
        showToast("링크: " + SHARE_URL);
      });
      return;
    }
    showToast("링크: " + SHARE_URL);
  }

  window.AndroidGameBridge = {
    closeGame: function () {
      window.location.href = HUB_URL;
    },
    requestRewardedAd: function (kind) {
      setTimeout(function () {
        if (typeof window.onAndroidRewardedAdResult === "function") {
          try { window.onAndroidRewardedAdResult(kind, true); } catch (e) {}
        }
        showToast("🎁 웹 맛보기에서는 보조 기능·하트가 무료예요!");
      }, 120);
    },
    shareChallenge: function () {
      copyShareLink();
    },
    requestRankingRefresh: function () {
      // Web taste demo does not connect to live rankings
    },
    onGameStateChanged: function (raw) {
      try {
        var st = typeof raw === "string" ? JSON.parse(raw) : raw;
        saveState(st);
      } catch (e) {}
      setTimeout(patchStageButtons, 40);
    },
    onStageCleared: function (raw) {
      try {
        var info = typeof raw === "string" ? JSON.parse(raw) : raw;
        var st = loadSaved() || {};
        saveState(st);
        var clearedNum = Number(info && (info.stageNumber || info.stage || 0));
        if (!clearedNum && info && typeof info.stageIndex === "number") {
          clearedNum = info.stageIndex + 1;
        }
        if (clearedNum === 3) {
          setTimeout(function () {
            showToast("🎉 3단계 클리어! [다음 단계]에서 앱 혜택을 확인해 보세요.");
          }, 450);
        }
      } catch (e) {}
      setTimeout(patchStageButtons, 60);
    }
  };

  function injectStyles() {
    var css = "" +
      ":root{--wd-bar-h:40px}" +
      "html,body{box-sizing:border-box}" +
      "body{padding-top:var(--wd-bar-h) !important}" +
      "#web-demo-bar{" +
      "  position:fixed;top:0;left:50%;transform:translateX(-50%);width:100%;max-width:440px;height:var(--wd-bar-h);" +
      "  z-index:2147483000;display:flex;align-items:center;justify-content:space-between;gap:6px;" +
      "  padding:0 8px;background:rgba(15,23,42,.95);border-bottom:1px solid rgba(56,189,248,.35);" +
      "  color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Pretendard','Malgun Gothic',sans-serif;" +
      "  box-sizing:border-box;backdrop-filter:blur(10px)" +
      "}" +
      "#web-demo-bar a{text-decoration:none;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:11.5px;line-height:1}" +
      "#web-demo-bar .wd-back{color:#cbd5e1;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.08)}" +
      "#web-demo-bar .wd-label{font-size:11.5px;font-weight:800;color:#bae6fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "#web-demo-bar .wd-install{color:#fff;padding:6px 10px;border-radius:999px;background:linear-gradient(135deg,#10b981,#059669);box-shadow:0 2px 8px rgba(16,185,129,.35)}" +
      "[data-demo-locked='1']{opacity:.52 !important;cursor:pointer !important;filter:grayscale(.25)}" +
      "#web-demo-modal{position:fixed;inset:0;z-index:2147483500;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,23,.72);backdrop-filter:blur(6px)}" +
      "#web-demo-modal.open{display:flex}" +
      "#web-demo-modal .wd-card{width:100%;max-width:356px;background:#fff;color:#0f172a;border-radius:22px;padding:22px 18px 18px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45);font-family:-apple-system,BlinkMacSystemFont,'Pretendard','Malgun Gothic',sans-serif}" +
      "#web-demo-modal .wd-badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:11px;font-weight:800;margin-bottom:8px}" +
      "#web-demo-modal h2{margin:0 0 8px;font-size:19px;font-weight:900;color:#0f172a;line-height:1.3}" +
      "#web-demo-modal .wd-desc{margin:0 0 16px;font-size:13px;line-height:1.58;color:#475569}" +
      "#web-demo-modal .wd-cta{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;border-radius:14px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;font-size:14.5px;font-weight:800;text-decoration:none;box-shadow:0 10px 22px rgba(16,185,129,.3)}" +
      "#web-demo-modal .wd-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}" +
      "#web-demo-modal .wd-btn{display:flex;align-items:center;justify-content:center;min-height:40px;border-radius:12px;border:1.5px solid #cbd5e1;background:#f8fafc;color:#1e293b;font-size:12.5px;font-weight:700;text-decoration:none;cursor:pointer;padding:0 8px}" +
      "#web-demo-modal .wd-note{margin:11px 0 0;font-size:11px;color:#64748b;line-height:1.45}" +
      "#web-demo-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,14px);opacity:0;z-index:2147483600;padding:10px 15px;border-radius:999px;background:rgba(15,23,42,.92);color:#f8fafc;font-size:12.5px;font-weight:700;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;pointer-events:none;transition:opacity .2s,transform .2s;box-shadow:0 10px 24px rgba(0,0,0,.35)}" +
      "#web-demo-toast.show{opacity:1;transform:translate(-50%,0)}" +
      "@media (min-width:520px){" +
      "  html{background:#090d16}" +
      "  body{max-width:440px !important;margin:0 auto !important;box-shadow:0 0 0 1px rgba(148,163,184,.2),0 24px 70px rgba(0,0,0,.55) !important;position:relative !important;min-height:100vh !important}" +
      "}";
    var style = document.createElement("style");
    style.id = "web-demo-styles";
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function injectTopBar() {
    if (document.getElementById("web-demo-bar") || !document.body) return;
    var bar = document.createElement("div");
    bar.id = "web-demo-bar";
    bar.innerHTML =
      '<a class="wd-back" href="' + HUB_URL + '">← 3종 선택</a>' +
      '<span class="wd-label">🎮 웹 맛보기 · 1~3단계 무제한</span>' +
      '<a class="wd-install" href="' + PLAY_STORE_URL + '" target="_blank" rel="noopener">앱 설치</a>';
    document.body.prepend(bar);
  }

  var isPatching = false;
  var patchTimer = null;

  function patchStageButtons() {
    if (isPatching) return;
    isPatching = true;
    try {
      var nodes = document.querySelectorAll(".seg[data-stage], .stage-row[data-stage], .stage-chip[data-stage], .stage-btn[data-stage]");
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var raw = parseInt(el.getAttribute("data-stage"), 10);
        if (isNaN(raw)) continue;
        var stageNum = IS_ZERO_INDEXED ? (raw + 1) : raw;
        if (stageNum >= 4) {
          if (el.hasAttribute("disabled")) el.removeAttribute("disabled");
          if (el.getAttribute("aria-disabled") !== "true") el.setAttribute("aria-disabled", "true");
          if (el.getAttribute("data-demo-locked") !== "1") el.setAttribute("data-demo-locked", "1");
        } else {
          if (el.hasAttribute("data-demo-locked")) el.removeAttribute("data-demo-locked");
          if (el.hasAttribute("aria-disabled")) el.removeAttribute("aria-disabled");
        }
      }
      var adBtns = document.querySelectorAll("#btn-heart-ad, .heart-ad-btn");
      for (var j = 0; j < adBtns.length; j++) {
        var b = adBtns[j];
        if (b.textContent !== "무제한 체험 ♥") {
          b.textContent = "무제한 체험 ♥";
        }
      }
    } finally {
      isPatching = false;
    }
  }

  function schedulePatch() {
    if (patchTimer) return;
    patchTimer = setTimeout(function () {
      patchTimer = null;
      patchStageButtons();
    }, 80);
  }

  function attachGuards() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var lockedBtn = t.closest("[data-demo-locked='1']");
      if (lockedBtn) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openModal("stage4");
        return;
      }

      var nextBtn = t.closest("#btn-next, #nextBtn");
      if (nextBtn) {
        var txt = (nextBtn.textContent || "").trim();
        var isStage4Next = txt.indexOf("4단계") !== -1 || txt.indexOf("4/") !== -1 || txt.indexOf("4 ") !== -1;
        if (isStage4Next) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          openModal("clear3");
          return;
        }
      }
    }, true);
  }

  function bootstrapDemo() {
    var saved = sanitizeState(loadSaved());
    saveState(saved);
    var payload = {
      dateKey: todayKst(),
      park: {
        floor: "B3",
        gate: "안쪽 출입문",
        dist: 36,
        complexName: "우리 아파트",
        quizCandidates: ["B2 · 주출입구", "B1 · 중앙 승강기"]
      },
      savedStateJson: JSON.stringify(saved)
    };
    if (typeof window.applyAndroidBootstrap === "function") {
      try { window.applyAndroidBootstrap(JSON.stringify(payload)); } catch (e) {}
    }
    patchStageButtons();
    setTimeout(patchStageButtons, 250);
    setTimeout(patchStageButtons, 800);
    if (window.MutationObserver && document.body) {
      var obs = new MutationObserver(function () {
        if (!isPatching) schedulePatch();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  injectStyles();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      injectTopBar();
      attachGuards();
      bootstrapDemo();
    });
  } else {
    injectTopBar();
    attachGuards();
    bootstrapDemo();
  }
})();
