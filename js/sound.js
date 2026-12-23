// 背景の曲と、右上のメニューの中の音量。
// はじめは sound/music.m4a。4つとも正解して js/finale.js の演出が始まると sound/finale.m4a に替わり、
// 答えを消したり変えたりして正しくなくなると、はじめの曲に戻る。
// ブラウザは、画面を一度押すまで音を出せないので、押されたときに流し始める。
(function () {
  var KEY = "volume"; // 音量を覚えておく名前
  var volume = 50; // はじめの音量（0〜100）。背景の曲なので小さめ
  var FADE = 1.4; // 演出の前に、はじめの曲が消えるまで（秒）
  var BACK = 1.4; // 答えが正しくなくなって、演出の曲が消えるまで（秒）

  var root = document.documentElement;
  var first = createSong("sound/music.m4a", "auto");
  var finale = createSong("sound/finale.m4a", "none");
  var music = first; // いま流す曲
  var quiet = false; // 演出の前や、曲が替わる間の、次の曲を待っているところか
  var timer;
  var Context = window.AudioContext || window.webkitAudioContext;
  var context, gain;

  function createSong(src, preload) {
    var audio = new Audio(src);
    audio.loop = true;
    audio.preload = preload;
    return { audio: audio, level: 1, fader: null, timer: 0 }; // level は、その曲だけの大きさ（0〜1）
  }

  // つまみの音量を、実際の大きさ（0〜1）にする。小さい側を細かく変えられるように2乗する
  function loudness() {
    return Math.pow(volume / 100, 2);
  }

  function applyVolume() {
    if (gain) gain.gain.value = loudness();
    else [first, finale].forEach(function (song) { setLevel(song, song.level); });
  }

  // まだ画面が押されていないとき（読み直した直後など）は gain を使えないので、audio.volume で変える
  function setLevel(song, level) {
    song.level = level;
    if (song.fader) song.fader.gain.setTargetAtTime(level, context.currentTime, .015);
    else song.audio.volume = level * loudness();
  }

  // iPhone は music.volume では音量を変えられないので、曲を gain に通して変える（押されたときに呼ぶ）
  function connect() {
    if (!Context) return;
    if (!context) {
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone の消音スイッチが入っていても流す
      context = new Context();
      gain = context.createGain();
      gain.connect(context.destination);
      [first, finale].forEach(function (song) {
        song.fader = context.createGain();
        song.fader.gain.value = song.level;
        song.fader.connect(gain);
        context.createMediaElementSource(song.audio).connect(song.fader);
        song.audio.volume = 1;
        // iPhone は、押されたときに一度流した曲しか、あとから自動で流せない。先に一瞬だけ流して止めておく
        if (!song.audio.paused) return;
        start(song);
        song.audio.pause();
      });
      applyVolume();
    }
    if (context.state !== "running") context.resume().catch(function () {});
  }

  // 最初の画面では、包みを開くまで流さない
  function play() {
    var closed = root.classList.contains("intro") && !root.classList.contains("opening");
    if (closed || quiet || document.hidden || !music.audio.paused) return;
    start(music);
  }

  function start(song) {
    var playing = song.audio.play();
    if (playing) playing.catch(function () {}); // まだ押されていない
  }

  // 曲を、だんだん大きく（1）、または小さく（0）する
  function fadeTo(song, level, seconds) {
    var from = song.level;
    var began = performance.now();
    clearInterval(song.timer);
    song.timer = setInterval(function () {
      var progress = Math.min(1, (performance.now() - began) / 1000 / seconds);
      setLevel(song, from + (level - from) * progress);
      if (progress === 1) clearInterval(song.timer);
    }, 25);
  }

  // 曲を替える。演出の曲は毎回頭から、はじめの曲は止まったところから流す
  function change(song) {
    (song === first ? finale : first).audio.pause();
    if (song === finale) finale.audio.currentTime = 0;
    fadeTo(song, 1, song === finale ? .05 : 1);
    music = song;
    quiet = false;
    play();
  }

  // js/finale.js が知らせる
  document.addEventListener("finale", function (e) {
    clearTimeout(timer);
    if (e.detail === "quiet") {
      quiet = true;
      finale.audio.preload = "auto"; // 静かな間に読み込んでおく
      fadeTo(first, 0, FADE);
    } else if (e.detail === "start") {
      if (music !== finale) change(finale); // 戻ってきたときは、もう流れている
    } else if (finale.audio.paused) {
      change(first);
    } else {
      quiet = true;
      music = first;
      fadeTo(finale, 0, BACK);
      timer = setTimeout(change, BACK * 1000, first);
    }
  });

  ["click", "touchend", "keydown"].forEach(function (type) {
    document.addEventListener(type, function () {
      connect();
      play();
    });
  });

  // 画面を閉じたり、別のアプリに移ったりしている間は止める
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      first.audio.pause();
      finale.audio.pause();
    } else {
      if (context) connect();
      play();
    }
  });

  // メニューの中の音量のつまみ
  var box = document.querySelector(".volume");
  var slider = box.querySelector("input");

  function draw() {
    slider.value = volume;
    slider.style.setProperty("--value", volume + "%");
    box.setAttribute("data-level", volume === 0 ? "0" : volume <= 50 ? "1" : "2"); // 絵の波の数
  }

  slider.addEventListener("input", function () {
    volume = Number(slider.value);
    applyVolume();
    draw();
    try {
      localStorage.setItem(KEY, volume);
    } catch (e) {}
  });

  try {
    var saved = localStorage.getItem(KEY);
    if (saved !== null && saved >= 0 && saved <= 100) volume = Number(saved);
  } catch (e) {}
  draw();
  applyVolume();
  play();
})();
