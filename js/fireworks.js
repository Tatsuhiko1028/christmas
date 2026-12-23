// 4つ目の問題の背景。開いてしばらくすると、花火が上がり始める。ほかの画面へ移ると止める。
// 端末で「視差効果を減らす」などを選んでいる人には出さない。
(function () {
  var WAIT = 60; // 開いてから、最初の花火が上がるまでの秒数
  var COLORS = ["#ffe08a", "#fff6df", "#ffffff", "#a5e0b5", "#ffb95e"];

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas, ctx, width, height, last, timer, frame;
  var rockets = []; // 上がっていく玉
  var sparks = []; // 開いたあとの火花
  var glows = []; // 開いた瞬間の明かり
  var untilNext = 0; // 次の玉を上げるまでの秒数

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  function choose(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = "round";
  }

  function launch() {
    var x = width * between(.1, .9);
    rockets.push({
      fromX: x + between(-24, 24),
      toX: x,
      toY: height * between(.1, .5),
      age: 0,
      time: between(1.1, 1.5),
      color: choose(COLORS)
    });
  }

  // 開く。形は、丸く広がる・輪になる・金色が長くしだれる、の3種類
  function burst(x, y, color) {
    var kind = choose(["round", "round", "ring", "willow"]);
    var radius = Math.min(Math.min(width, height) * .36, 210) * between(.75, 1.15);
    var count = kind === "ring" ? 34 : kind === "willow" ? 60 : 84;
    var inner = choose(COLORS);
    glows.push({ x: x, y: y, radius: radius * 1.3, age: 0 });
    for (var i = 0; i < count; i++) {
      var angle = kind === "ring" ? i / count * Math.PI * 2 : between(0, Math.PI * 2);
      // 球の表面に散らばった火花を、正面から見た広がり方
      var z = between(-1, 1);
      var reach = kind === "ring" ? 1 : Math.sqrt(1 - z * z) * between(.85, 1);
      var drag = kind === "willow" ? 1.5 : 2.3;
      sparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * radius * reach * drag,
        vy: Math.sin(angle) * radius * reach * drag,
        drag: drag,
        fall: kind === "willow" ? 36 : 30,
        tail: kind === "willow" ? .17 : .1,
        size: kind === "ring" ? 3 : 2.4,
        color: kind === "willow" ? "#ffe08a" : reach < .55 ? inner : color,
        age: 0,
        life: kind === "willow" ? between(2, 3) : between(1.2, 2)
      });
    }
  }

  function line(x, y, tailX, tailY, size, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function draw(now) {
    var dt = Math.min((now - last) / 1000, .05); // 別の画面から戻ったときに、一気に進まないようにする
    last = now;

    untilNext -= dt;
    if (untilNext <= 0) {
      launch();
      untilNext = Math.random() < .25 ? .3 : between(1, 2.3); // ときどき続けて上げる
    }

    ctx.clearRect(0, 0, width, height);

    glows = glows.filter(function (glow) {
      glow.age += dt / .7;
      if (glow.age >= 1) return false;
      var light = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, glow.radius);
      light.addColorStop(0, "rgba(255, 226, 160, .4)");
      light.addColorStop(1, "rgba(255, 226, 160, 0)");
      ctx.globalAlpha = Math.pow(1 - glow.age, 2);
      ctx.fillStyle = light;
      ctx.fillRect(glow.x - glow.radius, glow.y - glow.radius, glow.radius * 2, glow.radius * 2);
      return true;
    });

    rockets = rockets.filter(function (rocket) {
      rocket.age += dt / rocket.time;
      if (rocket.age >= 1) {
        burst(rocket.toX, rocket.toY, rocket.color);
        return false;
      }
      var at = function (age) {
        var eased = 1 - Math.pow(1 - Math.max(age, 0), 2.2);
        return [rocket.fromX + (rocket.toX - rocket.fromX) * eased, height + (rocket.toY - height) * eased];
      };
      var head = at(rocket.age);
      var tail = at(rocket.age - .09);
      line(head[0], head[1], tail[0], tail[1], 2.2, "#ffe9b8", .85 * (1 - rocket.age * .5));
      return true;
    });

    sparks = sparks.filter(function (spark) {
      spark.age += dt / spark.life;
      if (spark.age >= 1) return false;
      var slow = Math.exp(-spark.drag * dt);
      spark.vx *= slow;
      spark.vy = spark.vy * slow + spark.fall * dt * 2;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      var alpha = 1 - spark.age * spark.age;
      if (spark.age > .6) alpha *= between(.35, 1); // 消えぎわのきらめき
      var tail = Math.min(spark.tail, spark.age * spark.life * .8); // 開いた瞬間に、尾が中心より後ろへ出ないようにする
      line(spark.x, spark.y, spark.x - spark.vx * tail, spark.y - spark.vy * tail, spark.size, spark.color, alpha);
      return true;
    });

    ctx.globalAlpha = 1;
    frame = window.requestAnimationFrame(draw);
  }

  function begin() {
    canvas = document.createElement("canvas");
    canvas.className = "fireworks";
    canvas.setAttribute("aria-hidden", "true");
    document.getElementById("q4").prepend(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    last = performance.now();
    frame = window.requestAnimationFrame(draw);
  }

  function stop() {
    window.clearTimeout(timer);
    if (!canvas) return;
    window.cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    canvas.remove();
    canvas = null;
    rockets = [];
    sparks = [];
    glows = [];
    untilNext = 0;
  }

  // js/pages.js が知らせる
  document.addEventListener("pagechange", function (e) {
    stop();
    if (e.detail === "q4") timer = window.setTimeout(begin, WAIT * 1000);
  });
})();
