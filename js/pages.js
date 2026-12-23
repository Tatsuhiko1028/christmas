// 最初の画面と4つの問題を、1つのページの中で切り替える（別のページへ移ると、曲が途切れるため）。
// どれを見せるかは、URL の最後（#q1〜#q4。なければ最初の画面）で決まる。ブラウザの「戻る」も使える。
(function () {
  var pages = Array.from(document.querySelectorAll(".page"));
  var smooth = document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;

  function find() {
    return pages.filter(function (page) { return page.id && "#" + page.id === location.hash; })[0] || pages[0];
  }

  function swap() {
    var current = find();
    pages.forEach(function (page) { page.hidden = page !== current; });
    document.title = current.getAttribute("data-title");
    window.scrollTo(0, 0);
  }

  // js/fireworks.js と js/finale.js に知らせる
  function tell() {
    document.dispatchEvent(new CustomEvent("pagechange", { detail: find().id }));
  }

  window.addEventListener("hashchange", function () {
    if (document.activeElement) document.activeElement.blur(); // 変換の途中だった文字を確定し、キーボードを閉じる
    tell();
    if (!smooth) return swap();
    document.startViewTransition(swap).ready.catch(function () {}); // ふわっと切り替える
  });

  swap();
  tell();
})();
