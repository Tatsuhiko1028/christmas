// 右上の三本線のメニュー。もう一度押すか、ほかの所を押すと閉じる。
(function () {
  var menu = document.querySelector(".menu");
  var button = menu.querySelector("button");
  var sheet = menu.querySelector(".sheet");

  function open(value) {
    sheet.hidden = !value;
    button.setAttribute("aria-expanded", value);
  }

  button.addEventListener("click", function () { open(sheet.hidden); });
  document.addEventListener("click", function (e) {
    if (!menu.contains(e.target)) open(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || sheet.hidden) return;
    open(false);
    button.focus();
  });
  window.addEventListener("hashchange", function () { open(false); });
})();
