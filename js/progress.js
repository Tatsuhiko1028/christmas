// 入力された答えを覚えておき、□に表示する。
// 3文字埋まっていれば（正解かどうかは見ない）、左から見て最初の、まだ埋まっていない□を光らせる。
(function () {
  var KEY = "answers";
  var COUNT = 4;
  var pages = document.querySelectorAll(".page");
  var answers = {};

  try {
    answers = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {}

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(answers));
    } catch (e) {}
  }

  // 次に光らせる□の番号（なければ 0）。左から見て最初の埋まっていないもの
  function findNext() {
    for (var n = 1; n <= COUNT; n++) {
      if (!answers[n]) return n;
    }
    return 0;
  }

  function update() {
    var next = findNext();
    pages.forEach(function (page) {
      var question = page.getAttribute("data-question"); // 最初の画面にはない
      var ready = !question || !!answers[question]; // 問題の画面では、その問題が埋まるまで光らせない
      page.querySelectorAll(".box").forEach(function (box, i) {
        var answer = answers[i + 1] || "";
        box.textContent = answer;
        box.setAttribute("aria-label", i + 1 + "つ目の問題" + (answer ? "（" + answer + "）" : ""));
        box.classList.toggle("next", ready && i + 1 === next);
      });
      // 全部埋まったら「もどる」を光らせる
      if (question) page.querySelector(".back").classList.toggle("next", ready && !next);
    });
  }

  update();

  // 答え。色の付いたマスの文字が3つそろうと、js/crossword.js が入れる
  pages.forEach(function (page) {
    var question = page.getAttribute("data-question");
    var input = page.querySelector(".answer");
    if (!input) return;
    input.addEventListener("input", function () {
      if (input.value) answers[question] = input.value;
      else delete answers[question];
      save();
      update();
      document.dispatchEvent(new Event("answerchange")); // js/finale.js に知らせる
    });
  });

  // 問題の画面で使うフォントを、最初の画面を見ている間に読み込んでおく
  if (document.fonts) {
    var kana = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんが、。？1234";
    var katakana = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンー";
    var kanji = "目問題答準備中枕元置時計海峡季節訪野生";
    ['900 1em "Noto Serif JP"', '500 1em "Zen Kaku Gothic New"'].forEach(function (font) {
      document.fonts.load(font, kana + katakana + kanji).catch(function () {});
    });
  }
})();
