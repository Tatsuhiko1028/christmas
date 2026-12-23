// 入力された答えを覚えておき、□に表示する。
// 3文字埋まっていれば（正解かどうかは見ない）、左から見て最初の、まだ埋まっていない□を光らせる。
(function () {
  var KEY = "answers";
  var boxes = document.querySelectorAll(".box");
  var isHome = document.body.classList.contains("home");
  var current = document.body.getAttribute("data-question");
  var answers = {};

  function load() {
    try {
      answers = JSON.parse(localStorage.getItem(KEY)) || {};
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(answers));
    } catch (e) {}
  }

  // 次に光らせる□の番号（なければ 0）。どのページでも、左から見て最初の埋まっていないもの。
  // 問題ページでは、今の問題が埋まるまで光らせない
  function findNext() {
    if (!isHome && !answers[current]) return 0;
    for (var n = 1; n <= boxes.length; n++) {
      if (!answers[n]) return n;
    }
    return 0;
  }

  function update() {
    var next = findNext();
    boxes.forEach(function (box, i) {
      var answer = answers[i + 1] || "";
      box.textContent = answer;
      box.setAttribute("aria-label", i + 1 + "つ目の問題" + (answer ? "（" + answer + "）" : ""));
      box.classList.toggle("next", i + 1 === next);
    });
  }

  load();
  update();
  // ブラウザの「戻る」で戻ったときにも更新する
  window.addEventListener("pageshow", function () {
    load();
    update();
  });

  // 問題ページで使うフォントを、最初の画面にいる間に読み込んでおく
  if (isHome && document.fonts) {
    var kana = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんが、。？1234";
    var katakana = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンー";
    var kanji = "目問題答準備中枕元置時計海峡季節訪野生";
    ['900 1em "Noto Serif JP"', '500 1em "Zen Kaku Gothic New"'].forEach(function (font) {
      document.fonts.load(font, kana + katakana + kanji).catch(function () {});
    });
  }

  // 答え。色の付いたマスの文字が3つそろうと、js/crossword.js が入れる
  var input = document.querySelector(".answer");
  if (!input) return;
  var back = document.querySelector(".back");

  // 全部埋まったら「もどる」を光らせる
  function draw() {
    back.classList.toggle("next", !!answers[current] && !findNext());
  }

  draw();
  input.addEventListener("input", function () {
    if (input.value) answers[current] = input.value;
    else delete answers[current];
    save();
    update();
    draw();
  });
})();
