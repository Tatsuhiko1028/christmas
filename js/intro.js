// サイトに入ったときの演出。動き自体は css/style.css の .intro と .opening にある。
// 包みのまま待ち、画面を押すと開く（ブラウザは、押すまで音を出せないため）。30秒たっても開かれないと「Tap」と出る。
// 開き直したときに毎回流れないよう、同じタブでは1回だけ再生する。
(function () {
  if (/^#q\d$/.test(location.hash)) return; // 問題の画面を開き直したとき

  var root = document.documentElement;
  var seen = false;
  try {
    seen = sessionStorage.getItem("introSeen") === "1";
    sessionStorage.setItem("introSeen", "1");
  } catch (e) {}

  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  root.classList.add("intro");

  var openedAt;

  function onClick() {
    if (!openedAt) {
      openedAt = Date.now();
      root.classList.add("opening");
    } else if (Date.now() - openedAt > 600) {
      finish(); // もう一度押すと飛ばせる
    }
  }
  function onKey(e) {
    if (e.key === "Enter" || e.key === " ") onClick();
  }
  function finish() {
    root.classList.remove("intro", "opening");
    document.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("animationend", onEnd);
    document.dispatchEvent(new Event("introend")); // js/finale.js に知らせる
  }
  function onEnd(e) {
    if (e.animationName === "intro-last") finish();
  }
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  document.addEventListener("animationend", onEnd);
})();
