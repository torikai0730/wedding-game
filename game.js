"use strict";

(function () {
  const config = window.WEDDING_GACHA;
  const storagePrefix = "wedding-gacha-2027-v2:";
  const $ = (id) => document.getElementById(id);

  let currentSlide = 0;
  let drawing = false;
  let drawCount = readStorage("drawCount", 0);
  let prizeHistory = readStorage("prizeHistory", []);
  let currentTicket = null;

  if (!Array.isArray(prizeHistory)) prizeHistory = [];
  if (!Number.isInteger(drawCount) || drawCount < 0) drawCount = 0;

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(storagePrefix + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(storagePrefix + key, JSON.stringify(value)); }
    catch { /* 閲覧モード等で保存できない場合もゲームは続行 */ }
  }

  function showIntro() {
    $("game").hidden = true;
    $("intro").hidden = false;
    currentSlide = 0;
    refreshSlides();
    window.scrollTo(0, 0);
  }

  function showGame() {
    $("intro").hidden = true;
    $("game").hidden = false;
    writeStorage("introSeen", true);
    window.scrollTo(0, 0);
  }

  function refreshSlides() {
    document.querySelectorAll("[data-slide]").forEach((element, index) => {
      element.hidden = index !== currentSlide;
    });
    document.querySelectorAll(".dot").forEach((element, index) => {
      element.classList.toggle("active", index === currentSlide);
    });
    $("introBack").disabled = currentSlide === 0;
    $("introNext").textContent = currentSlide === 2 ? "ゲームを始める" : "次へ";
  }

  function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0] / 4294967296;
    }
    return Math.random();
  }

  function drawRarity() {
    const value = secureRandom();
    let threshold = 0;
    for (const entry of config.rarityRates) {
      threshold += entry.rate;
      if (value < threshold) return entry.key;
    }
    return config.rarityRates[config.rarityRates.length - 1].key;
  }

  function pickContent(rarity) {
    const candidates = config.contents[rarity];
    if (!Array.isArray(candidates) || candidates.length === 0) {
      throw new Error("レア度 " + rarity + " にコンテンツがありません。");
    }
    return candidates[Math.floor(secureRandom() * candidates.length)];
  }

  function generateTicketId() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.floor(secureRandom() * 0x100000000).toString(36).toUpperCase().padStart(7, "0");
    return "WG-" + timestamp + "-" + random;
  }

  function renderResult(rarity, content, ticket) {
    $("symbol").textContent = rarity === "SSSR" ? "✦" : rarity === "MEISAKU" ? "☆" : "♡";
    $("rarityLabel").textContent = rarity === "MEISAKU" ? "迷作" : rarity;
    $("rarityLabel").className = "rarity-chip " + rarity.toLowerCase();
    $("resultTitle").textContent = content.title;
    $("resultEpisode").textContent = content.episode;
    $("resultImage").hidden = !content.image;
    if (content.image) {
      $("resultImage").src = content.image;
      $("resultImage").alt = content.title;
    } else {
      $("resultImage").removeAttribute("src");
    }

    currentTicket = ticket;
    $("prizeArea").hidden = !ticket;
    if (ticket) {
      $("ticketId").textContent = ticket.ticketId;
      $("prizeTerms").textContent = content.terms || "景品条件は新郎新婦から後日ご案内します。";
      $("emailHint").textContent = config.contactEmail
        ? "メールアプリが開かない場合は、スクショを新郎新婦へ送ってください。"
        : "現在、申請先メールの宛先は未設定です。新郎新婦の連絡先を指定して送信してください。";
    }
    $("message").textContent = "あなたが引いたのは…";
    $("result").hidden = false;
    $("game").classList.toggle("has-prize", Boolean(ticket));
  }

  function draw() {
    if (drawing) return;
    drawing = true;
    $("drawButton").disabled = true;
    $("drawButton").textContent = "抽選中…";
    $("result").hidden = true;
    $("symbol").textContent = "✦";
    $("symbol").classList.add("spinning");
    $("message").textContent = "思い出を探しています…";
    $("game").classList.remove("has-prize");

    let rarity, content;
    try {
      rarity = drawRarity();
      content = pickContent(rarity);
    } catch (error) {
      console.error(error);
      $("symbol").classList.remove("spinning");
      $("message").textContent = "抽選できませんでした。データ設定を確認してください。";
      $("drawButton").disabled = false;
      $("drawButton").textContent = "もう一度試す";
      drawing = false;
      return;
    }

    window.setTimeout(() => {
      let ticket = null;
      if (rarity === "SSSR" || rarity === "SSR") {
        ticket = {
          ticketId: generateTicketId(), rarity, contentId: content.id,
          title: content.title, createdAt: new Date().toISOString()
        };
        prizeHistory.unshift(ticket);
        writeStorage("prizeHistory", prizeHistory);
        refreshHistory();
      }
      $("symbol").classList.remove("spinning");
      renderResult(rarity, content, ticket);
      drawCount += 1;
      writeStorage("drawCount", drawCount);
      $("drawCount").textContent = drawCount;
      $("drawButton").disabled = false;
      $("drawButton").textContent = "もう一度引く";
      drawing = false;
    }, 1200);
  }

  function getClaimText(ticket) {
    return [
      "【WEDDING GACHA 当選申請】",
      "レア度：" + ticket.rarity,
      "景品：" + ticket.title,
      "当選番号：" + ticket.ticketId,
      "当選日時：" + new Date(ticket.createdAt).toLocaleString("ja-JP"),
      "", "お名前：", "", "複数当選した場合、希望する景品は後日確認します。",
      "景品は申請先着順・数量限定です。受付確定前の引換は保証されません。"
    ].join("\n");
  }

  function openMail() {
    if (!currentTicket) return;
    const subject = "【WEDDING GACHA】" + currentTicket.rarity + " 当選申請";
    const mail = "mailto:" + config.contactEmail + "?subject=" + encodeURIComponent(subject)
      + "&body=" + encodeURIComponent(getClaimText(currentTicket));
    window.location.href = mail;
  }

  async function copyClaim() {
    if (!currentTicket) return;
    const text = getClaimText(currentTicket);
    try {
      await navigator.clipboard.writeText(text);
      $("copyButton").textContent = "コピーしました";
      window.setTimeout(() => { $("copyButton").textContent = "当選情報をコピー"; }, 1800);
    } catch {
      window.prompt("下記の当選情報をコピーしてください。", text);
    }
  }

  function refreshHistory() {
    $("showHistory").hidden = prizeHistory.length === 0;
    const list = $("historyList");
    list.replaceChildren();
    for (const ticket of prizeHistory) {
      const button = document.createElement("button");
      button.className = "history-item";
      button.type = "button";
      button.textContent = ticket.rarity + "｜" + ticket.title + "（" + ticket.ticketId + "）";
      button.addEventListener("click", () => {
        const item = (config.contents[ticket.rarity] || []).find(p => p.id === ticket.contentId);
        if (!item) {
          window.alert("この景品データは見つかりません。保存済みスクショを確認してください。");
          return;
        }
        renderResult(ticket.rarity, item, ticket);
        $("history").hidden = true;
        $("result").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      list.appendChild(button);
    }
  }

  $("introBack").addEventListener("click", () => {
    currentSlide = Math.max(0, currentSlide - 1);
    refreshSlides();
  });
  $("introNext").addEventListener("click", () => {
    if (currentSlide < 2) { currentSlide += 1; refreshSlides(); }
    else showGame();
  });
  $("showHelp").addEventListener("click", showIntro);
  $("drawButton").addEventListener("click", draw);
  $("emailButton").addEventListener("click", openMail);
  $("copyButton").addEventListener("click", copyClaim);
  $("showHistory").addEventListener("click", () => {
    $("history").hidden = !$("history").hidden;
  });

  $("drawCount").textContent = drawCount;
  refreshHistory();
  if (readStorage("introSeen", false)) showGame();
  else showIntro();
})();
