// 4つの答えが全部正しいとき、最初の画面で曲が消えて、少し静かになる。そのあと四角が順番に光り、正しい表記（カタカナなど）に変わって、雪が降る。曲も変わる（js/sound.js）。
// 正しいかどうかは js/answers.js で照合する。光り方は css/style.css の .complete にある。
(function () {
  var QUIET_AFTER = 400; // 画面が出てから、曲が消え始めるまで（ミリ秒）
  var LIGHT_AFTER = 2400; // 画面が出てから、光り始めるまで。曲は1.4秒で消えるので（js/sound.js の FADE）、そのあと無音になる
  var AGAIN_AFTER = 700; // 一度見たあとに戻ってきたとき、光り始めるまで
  var LIGHT_STEP = 400; // 次の四角が光るまで（css/style.css の --order に合わせる）
  var WRITE_AFTER = 230; // 光ってから、文字が変わるまで（一番明るい瞬間）
  var SNOW_AFTER = 2200; // 光り始めてから、雪が降り始めるまで

  var root = document.documentElement;
  var home = document.querySelector(".home");
  var boxes = home.querySelectorAll(".box");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var turn = 0; // 照合している間に画面が変わったら、その結果は使わない
  var timers = [];
  var seen = false; // 演出をもう見たか
  var quiet = false; // 曲が消えて、光り始めるのを待っているところか
  var canvas, ctx, width, height, flakes, last, time, frame;

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  // 雪。手前のものほど大きく、速く、はっきり見える
  function createFlake() {
    var near = Math.pow(Math.random(), 1.6);
    return {
      x: Math.random(),
      y: -10,
      wait: between(0, 12), // 少しずつ増えるように、降り始めをずらす
      radius: 1.3 + near * 2.9,
      speed: 24 + near * 40,
      sway: between(8, 26),
      pace: between(.5, 1.1),
      phase: between(0, Math.PI * 2),
      alpha: .55 + near * .4
    };
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = "#fff";
    var count = Math.round(Math.max(60, Math.min(170, width * height / 4200)));
    while (flakes.length < count) flakes.push(createFlake());
    flakes.length = count;
  }

  function draw(now) {
    var dt = Math.min((now - last) / 1000, .05); // 別の画面から戻ったときに、一気に進まないようにする
    last = now;
    time += dt;
    ctx.clearRect(0, 0, width, height);
    flakes.forEach(function (flake) {
      if (flake.wait > 0) {
        flake.wait -= dt;
        return;
      }
      flake.y += flake.speed * dt;
      if (flake.y > height + 10) {
        flake.y = -10;
        flake.x = Math.random();
      }
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x * width + Math.sin(time * flake.pace + flake.phase) * flake.sway, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    frame = requestAnimationFrame(draw);
  }

  function snow() {
    canvas = document.createElement("canvas");
    canvas.className = "snow";
    canvas.setAttribute("aria-hidden", "true");
    home.appendChild(canvas);
    ctx = canvas.getContext("2d");
    flakes = [];
    time = 0;
    resize();
    window.addEventListener("resize", resize);
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  // js/sound.js に知らせる。quiet＝曲を消す、start＝次の曲を流す、back＝はじめの曲に戻す
  function tell(what) {
    quiet = what === "quiet";
    document.dispatchEvent(new CustomEvent("finale", { detail: what }));
  }

  function stop() {
    if (quiet) tell("back");
    turn++;
    timers.forEach(clearTimeout);
    timers = [];
    home.classList.remove("complete");
    if (!canvas) return;
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    canvas.remove();
    canvas = null;
  }

  function write(box, i, word) {
    box.textContent = word;
    box.setAttribute("aria-label", i + 1 + "つ目の問題（" + word + "）");
  }

  function begin(words) {
    if (!seen) timers.push(setTimeout(tell, QUIET_AFTER, "quiet"));
    timers.push(setTimeout(function () {
      seen = true;
      home.classList.add("complete");
      tell("start");
      boxes.forEach(function (box, i) {
        timers.push(setTimeout(write, still ? 0 : i * LIGHT_STEP + WRITE_AFTER, box, i, words[i]));
      });
      if (!still) timers.push(setTimeout(snow, SNOW_AFTER));
    }, seen ? AGAIN_AFTER : LIGHT_AFTER));
  }

  function start() {
    stop();
    if (root.classList.contains("intro")) return; // 包みが開き終わるのを待つ
    judge(function (words) {
      if (words) begin(words);
    });
  }

  // 全部正しければ正しい表記を、そうでなければ null を渡す
  function judge(done) {
    var answers = Array.from(boxes, function (box) { return box.textContent; });
    var mine = turn;
    if (!answers.every(Boolean)) {
      done(null);
      return;
    }
    window.answerBook.check(answers).then(function (words) {
      if (mine === turn) done(words);
    });
  }

  // 演出を見たあとで答えを消したり変えたりして、正しくなくなったら、曲も演出もはじめからにする
  document.addEventListener("answerchange", function () {
    turn++;
    if (!seen) return;
    judge(function (words) {
      if (words) return;
      seen = false;
      tell("back");
    });
  });

  // js/pages.js と js/intro.js が知らせる
  document.addEventListener("pagechange", function (e) {
    if (e.detail) stop();
    else start();
  });
  document.addEventListener("introend", function () {
    if (!home.hidden) start();
  });
})();
