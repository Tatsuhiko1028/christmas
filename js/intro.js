// サイトに入ったときの演出。動き自体は css/style.css の .intro にある。
// 問題ページから戻ったときに毎回流れないよう、同じタブでは1回だけ再生する。
(function () {
  var root = document.documentElement;
  var seen = false;
  try {
    seen = sessionStorage.getItem("introSeen") === "1";
    sessionStorage.setItem("introSeen", "1");
  } catch (e) {}

  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  root.classList.add("intro");

  function finish() {
    root.classList.remove("intro");
    document.removeEventListener("click", finish);
    document.removeEventListener("animationend", onEnd);
  }
  function onEnd(e) {
    if (e.animationName === "intro-last") finish();
  }
  document.addEventListener("click", finish); // 画面を押すと飛ばせる
  document.addEventListener("animationend", onEnd);
})();
