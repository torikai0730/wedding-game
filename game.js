"use strict";

// 仮の思い出データ。後から実際のエピソードに変更する。
const memories = {
  SSR: [
    { title: "運命の出会い", episode: "ふたりの物語は、ここから始まりました。" },
    { title: "特別な思い出", episode: "何年経っても忘れられない大切な一日。" }
  ],
  SR: [
    { title: "思い出の旅行", episode: "ハプニングも今では最高の思い出！" },
    { title: "プロポーズ", episode: "緊張と感動が詰まった忘れられない瞬間。" }
  ],
  R: [
    { title: "友人との思い出", episode: "みんなで笑ったあの時間が宝物です。" },
    { title: "初めてのデート", episode: "少し緊張していたのは内緒です。" }
  ],
  N: [
    { title: "いつもの日常", episode: "何気ない日々が一番の幸せ。" },
    { title: "ありがとう", episode: "今日来てくれたあなたに感謝！" }
  ]
};

const button = document.getElementById("draw-button");
const symbol = document.getElementById("symbol");
const message = document.getElementById("message");
const result = document.getElementById("result");
const rarityLabel = document.getElementById("rarity");
const title = document.getElementById("result-title");
const episode = document.getElementById("episode");
const countLabel = document.getElementById("count");

let count = 0;

// レア度を抽選する
function drawRarity() {
  const random = Math.random() * 100;
  if (random < 3) return "SSR";
  if (random < 18) return "SR";
  if (random < 55) return "R";
  return "N";
}

// ガチャを引く
function drawGacha() {
  button.disabled = true;
  button.textContent = "抽選中...";
  result.hidden = true;
  message.textContent = "思い出を探しています...";
  symbol.classList.add("spinning");

  const rarity = drawRarity();
  const candidates = memories[rarity];
  const memory = candidates[
    Math.floor(Math.random() * candidates.length)
  ];

  setTimeout(() => {
    symbol.classList.remove("spinning");
    symbol.textContent = rarity === "SSR" ? "✦" : "♡";
    rarityLabel.textContent = rarity;
    rarityLabel.className = "rarity " + rarity;
    title.textContent = memory.title;
    episode.textContent = memory.episode;

    message.textContent = "あなたが引いた思い出は...";
    result.hidden = false;
    count++;
    countLabel.textContent = count;

    button.disabled = false;
    button.textContent = "もう一度引く";
  }, 1200);
}

button.addEventListener("click", drawGacha);
