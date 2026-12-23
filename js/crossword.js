// 問題のマス（[data-save] ごとに動く）。マスを押すと、そのことばのヒントが盤の上に出て、文字をマスに直接入れられる。
// 押したマスから書き始め、すでに埋まっているマスは飛ばす。
// 打ち終わると、少しあとに、まだ埋まっていない次の列や行へ移る。全部埋まったら、画面の一番上へ戻る。
// 入れた文字は覚えておく（正解かどうかは見ない）。
// 色の付いたマスの文字は、そのまま上の答えになる。
//
// 盤は data-grid に書く（空白区切り、1行が盤の1段）。番号は画面には出さず、
// 番号だけの一番上の段と一番左の列も、画面には出さない。
//   #  黒いマス　　.  文字のマス　　*1 *2 *3  答えの1〜3文字目のマス（上の四角と同じ色が付く）
//   1  黒いマスの番号。数字はすぐ下から始まる「たて」、英字はすぐ右から始まる「よこ」。両方なら 4/A
// ヒントは .clues（画面には出さない）に <li><b>番号</b>文</li> で書く。
// クロスワード（.crosses）のほかは、横1段だけの盤。小さい「ゃ」などもそのまま入る。
document.querySelectorAll("[data-save]").forEach(function (puzzle) {
  var KEY = puzzle.getAttribute("data-save"); // 入れた文字を覚えておく名前
  var keepsSmall = !puzzle.querySelector(".crosses");
  var page = puzzle.closest(".page");
  var SMALL = "ぁぃぅぇぉっゃゅょゎ";
  var LARGE = "あいうえおつやゆよわ";
  var saved = {};
  var cells = []; // 文字のマス
  var words = []; // 次のことばを探す順番に並べる
  var active, lastPicked, timer;

  try {
    saved = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {}

  function save() {
    var letters = {};
    cells.forEach(function (cell) {
      if (cell.letter) letters[cell.id] = cell.letter;
    });
    try {
      localStorage.setItem(KEY, JSON.stringify(letters));
    } catch (e) {}
  }

  // 盤に入れる文字にそろえる（カタカナはひらがなに、クロスワードでは小さい文字を大きく）。漢字が混ざっていれば null
  function toLetters(text) {
    text = text
      .normalize("NFKC")
      .replace(/[a-z\s]/gi, "") // ローマ字入力の途中
      .replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 96); });
    if (!keepsSmall) text = text.replace(/[ぁ-ゎ]/g, function (c) { return LARGE[SMALL.indexOf(c)] || c; });
    return /[^ぁ-んー]/.test(text) ? null : text;
  }

  function create(tag, className, parent) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    parent.appendChild(element);
    return element;
  }

  // 色の付いた3マスの文字を、上の四角に出す。そろったら答えとして js/progress.js が覚える
  function showAnswer() {
    var input = page.querySelector(".answer");
    var letters = ["1", "2", "3"].map(function (n) {
      return cells.filter(function (cell) { return cell.mark[1] === n; })[0].letter;
    });
    page.querySelectorAll(".picked span").forEach(function (square, i) { square.textContent = letters[i]; });
    input.value = letters.every(Boolean) ? letters.join("") : "";
    input.dispatchEvent(new Event("input"));
  }

  function isFull(word) {
    return word.cells.every(function (cell) { return cell.letter; });
  }

  function isOpen(word) {
    return !!word && document.activeElement === word.input;
  }

  // 文字を入れるマス（slots）を決める。
  // 押したマスから書き始め、その後ろは空いているマスだけに入れる。
  // ただし、先頭から続けて埋まっているところを押したときは、その続きから始める（rewrite なら書き直す）
  function start(word, cell, rewrite) {
    var i = Math.max(0, word.cells.indexOf(cell));
    var isEmpty = function (cell) { return !cell.letter; };
    var after = word.cells.slice(i);
    var blanks = word.cells.filter(isEmpty);
    word.wider = [word.cells]; // 入りきらないときに、代わりに使うマス
    if (isFull(word)) {
      word.slots = after;
    } else if (isEmpty(word.cells[i])) {
      word.slots = after.filter(isEmpty);
      word.wider.unshift(blanks);
    } else if (rewrite || word.cells.indexOf(blanks[0]) < i) {
      word.slots = [cell].concat(after.filter(isEmpty));
    } else {
      word.slots = blanks;
    }
    word.text = "";
    word.turn++;
    word.input.value = "";
    place(word);
  }

  // 変換の候補が近くに出るように、見えない入力欄を最初のマスに重ねる
  function place(word) {
    var element = word.slots[0].element;
    word.input.style.left = element.offsetLeft + "px";
    word.input.style.top = element.offsetTop + "px";
    word.input.style.width = element.offsetWidth + "px";
    word.input.style.height = element.offsetHeight + "px";
  }

  // 入力欄の文字をマスに入れる
  function write(word) {
    var text = toLetters(word.input.value);
    if (text === null) readKanji(word); // 読みがわかるまでは、その前のひらがなを残す
    else put(word, text);
  }

  // 予測変換などで漢字が入ったら、読みに直して入れる（読みは js/answers.js が知っている）
  function readKanji(word) {
    var turn = word.turn;
    window.answerBook.read(word.input.value).then(function (reading) {
      if (!reading || word !== active || word.turn !== turn) return; // 待っている間に、続きを打ったとき
      put(word, toLetters(reading));
      if (!word.composing) word.input.value = word.text;
      wait(word, word.composing);
    });
  }

  function put(word, text) {
    if (text !== word.text) word.turn++;
    word.slots.slice(0, word.text.length).forEach(function (cell) { cell.letter = ""; });
    // 入りきらないときは、ことば全体を打ったとみなして、先頭から入れる
    while (text.length > word.slots.length && word.wider.length) word.slots = word.wider.shift();
    text = text.slice(0, word.slots.length);
    Array.from(text).forEach(function (letter, i) { word.slots[i].letter = letter; });
    word.text = text;
    save();
    draw();
  }

  function finish(word) {
    write(word);
    if (word.input.value !== word.text) word.input.value = word.text;
  }

  // 今回打った文字がないときに消すと、手前のマスを1つ消す
  function eraseBefore(word) {
    var cell = word.slots[0];
    if (!cell.letter) cell = word.cells[word.cells.indexOf(cell) - 1];
    if (!cell) return;
    cell.letter = "";
    save();
    start(word, cell);
    draw();
  }

  // まだ埋まっていない次のことば。同じ盤になければ、もう1枚の盤から探す
  function findNext(word) {
    var i = words.indexOf(word);
    var rest = words.slice(i + 1).concat(words.slice(0, i)).filter(function (other) { return !isFull(other); });
    return rest.filter(function (other) { return other.sheet === word.sheet; })[0] || rest[0];
  }

  function goNext(word) {
    clearTimeout(timer);
    var next = findNext(word);
    if (!next) {
      // 全部埋まったら、キーボードを閉じ、閉じ終わるころに一番上へ戻って答えを見せる
      word.input.blur();
      timer = setTimeout(function () { window.scrollTo({ top: 0, behavior: "smooth" }); }, 350);
      return;
    }
    lastPicked = null;
    // キーボードを閉じていたら、ヒントだけ次に進める
    next.sheet.select(next, null, false, isOpen(word));
    if (next.sheet !== word.sheet) next.sheet.bring("smooth");
  }

  // 変換の途中は、最後の文字に「゛」「゜」を付けたり打ち直したりできるよう長めに待つ
  function wait(word, composing) {
    clearTimeout(timer);
    if (word !== active || !word.text || word.text.length < word.slots.length || !isFull(word)) return;
    timer = setTimeout(function () {
      if (word === active) goNext(word);
    }, composing ? 1000 : 500);
  }

  function setUp(cross, number) {
    var sheet = { select: select, bring: bring };
    var clues = {};
    var current;
    var panels = document.createElement("div");
    var board = document.createElement("div");
    panels.className = "panels";
    board.className = "board";
    cross.prepend(panels, board);

    cross.querySelectorAll(".clues li").forEach(function (item) {
      clues[item.firstChild.textContent] = item.lastChild.textContent;
    });

    var grid = cross.getAttribute("data-grid").trim().split("\n").map(function (line, y) {
      return line.trim().split(/\s+/).map(function (mark, x) {
        var cell = { mark: mark, white: /^[.*]/.test(mark), words: [] };
        if (!x || !y) return cell;
        cell.element = create(cell.white ? "button" : "span", cell.white ? "cell" : "cell black", board);
        if (!cell.white) return cell;
        cell.id = [number + 1, y, x].join("-");
        cell.letter = saved[cell.id] || "";
        cell.name = y + "段目の左から" + x + (mark[1] ? "、答えの" + mark[1] + "文字目" : "");
        cell.element.type = "button";
        if (mark !== ".") cell.element.classList.add("color-" + mark[1]);
        cell.element.addEventListener("click", function () { pick(cell); });
        cells.push(cell);
        return cell;
      });
    });

    board.style.setProperty("--columns", grid[0].length - 1);

    // マスを押しても入力欄から離れないようにする（キーボードが閉じるのを防ぐ）
    board.addEventListener("mousedown", function (e) { e.preventDefault(); });

    grid.forEach(function (row, y) {
      row.forEach(function (cell, x) {
        if (cell.white || cell.mark === "#") return;
        cell.mark.split("/").forEach(function (label) { addWord(label, y, x); });
      });
    });

    function addWord(label, y, x) {
      var across = /[A-Z]/.test(label);
      var word = { sheet: sheet, cells: [], turn: 0 }; // turn は、文字が変わるたびに増える
      // 「よこ」を上から、続けて「たて」を左から
      word.place = number * 10000 + (across ? y * 10 + x : 1000 + x * 10 + y);
      while (true) {
        if (across) x++; else y++;
        var cell = grid[y] && grid[y][x];
        if (!cell || !cell.white) break;
        cell.words[across ? "unshift" : "push"](word);
        word.cells.push(cell);
      }

      word.panel = create("p", "panel", panels);
      word.panel.hidden = true;
      create("b", "", word.panel).textContent = across ? "よこ" : "たて";
      word.panel.append(clues[label]);

      var input = word.input = create("input", "", board);
      input.type = "text";
      input.hidden = true;
      input.setAttribute("aria-label", (across ? "よこ" : "たて") + word.cells.length + "文字、" + clues[label]);
      input.setAttribute("autocomplete", "off");
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("autocorrect", "off");
      input.setAttribute("spellcheck", "false");
      input.setAttribute("enterkeyhint", "next");

      input.addEventListener("input", function (e) {
        if (e.isComposing) write(word);
        else finish(word);
        wait(word, e.isComposing);
      });
      input.addEventListener("compositionstart", function () { word.composing = true; });
      input.addEventListener("compositionend", function () {
        word.composing = false;
        finish(word);
        wait(word, false);
      });
      input.addEventListener("focus", function () {
        active = word;
        place(word); // 画面に出ていない間は、位置を測れていない
        draw();
      });
      input.addEventListener("blur", function () { finish(word); });
      input.addEventListener("keydown", function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === "Enter") {
          goNext(word);
        } else if (e.key === "Backspace" && !input.value) {
          clearTimeout(timer);
          eraseBefore(word);
        }
      });

      words.push(word);
      if (label === "A") sheet.first = word;
    }

    // 同じマスを続けて押すと、たてとよこが入れかわる
    function pick(cell) {
      var i = cell.words.indexOf(current);
      if (i < 0) i = 0;
      else if (cell === lastPicked && isOpen(current)) i = (i + 1) % cell.words.length;
      lastPicked = cell;
      // 選んでいることばの中で押したときは、埋まっているマスでも書き直せる
      select(cell.words[i], cell, isOpen(cell.words[i]), true);
    }

    function select(word, cell, rewrite, focus) {
      clearTimeout(timer);
      if (word.composing) word.input.blur(); // 変換の途中だった文字を確定する
      var top = board.getBoundingClientRect().top;
      var before = current;
      current = active = word;
      word.panel.hidden = word.input.hidden = false;
      start(word, cell, rewrite);
      // 先に入力欄を移すと、変換の途中だった文字が元のことばに確定する
      if (focus) word.input.focus({ preventScroll: true });
      if (before && before !== word) before.panel.hidden = before.input.hidden = true;
      grid.forEach(function (row) {
        row.forEach(function (cell) {
          if (cell.white) cell.element.classList.toggle("on", word.cells.indexOf(cell) >= 0);
        });
      });
      draw();
      // ヒントの行数が変わっても、押したマスが指の下から動かないようにする
      window.scrollBy(0, board.getBoundingClientRect().top - top);
      if (word.panel.getBoundingClientRect().top < 0) word.panel.scrollIntoView({ block: "start", behavior: "smooth" });
    }

    // ヒントか盤が画面からはみ出ていれば、見える位置に動かす
    function bring(behavior) {
      var height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      if (current.panel.getBoundingClientRect().top < 0 || board.getBoundingClientRect().bottom > height) {
        current.panel.scrollIntoView({ block: "start", behavior: behavior });
      }
    }

    // スマホでキーボードが出たあとも、ヒントと盤が見える位置にする
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", function () {
        if (board.contains(document.activeElement)) bring("auto");
      });
    }

    return sheet;
  }

  function draw() {
    var cursor = isOpen(active) ? active.slots[active.text.length] : null;
    cells.forEach(function (cell) {
      cell.element.textContent = cell.letter;
      cell.element.classList.toggle("cursor", cell === cursor);
      cell.element.setAttribute("aria-label", cell.name + (cell.letter ? "（" + cell.letter + "）" : ""));
    });
    showAnswer();
  }

  var sheets = Array.from(puzzle.querySelectorAll(".cross")).map(setUp);
  words.sort(function (a, b) { return a.place - b.place; });
  sheets.reverse().forEach(function (sheet) { sheet.select(sheet.first, null, false, false); });
});
