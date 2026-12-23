# christmas

クリスマス用のサイト。最初の画面の□を押すと、それぞれの問題が開く。

- `index.html` … 最初の画面と4つの問題（`.page` が1画面。問題は `<section class="puzzle">` の中に入れる）。曲が途切れないように、全部を1つのページに入れてある
- `js/pages.js` … 画面の切り替え。URL の最後の `#q1`〜`#q4` で決まる
- `js/intro.js` … 入ったときの演出。包みのまま待ち、押すと開く。30秒たっても開かれないと「Tap」と出る（動きは `css/style.css` の `.intro` と `.opening`）
- `js/progress.js` … 入力された答えを□に表示し、光らせる□を決める（3文字埋まると、正解かどうかに関わらず、左から見て最初の埋まっていない□が光る。全部埋まると「もどる」が光る）
- `js/crossword.js` … 問題のマスの動き。盤の形は `data-grid`、ヒントは `.clues` に書く（書き方はファイルの先頭）。答えのマスは黄色（クロスワードだけ金・赤・緑）で、その3マスの文字が自動で上の四角に出て、答えになる
- `js/finale.js` … 4つの答えが全部正しいとき、最初の画面で曲が消えて静かになり（間の長さは先頭の `LIGHT_AFTER`）、四角が光って正しい表記に変わり、下に文が出て、雪が降り、曲も変わる。答えが正しくなくなると、曲は元に戻る
- `js/answers.js` … 正解の照合と、漢字で入れたときの読み。ことばは元に戻せない値にして入れてある（`goal:` ＋ 4つの答えを `/` でつないだものを、PBKDF2 で変えた値）
- `js/fireworks.js` … 4つ目の問題の背景に、開いてしばらくすると上がる花火（始まるまでの秒数は先頭の `WAIT`）
- `js/menu.js` … 右上の三本線のメニュー。音量と、曲のクレジットが入っている
- `js/sound.js` … 背景の曲（はじめは `sound/music.m4a`、全部正解したあとは `sound/finale.m4a`）と、メニューの中の音量。最初に画面を押したときから流れる（はじめの音量は先頭の `volume`）
- `img/icon.svg` … タブに出るプレゼントボックスのアイコン（`icon.png` は SVG を使えないブラウザ用、`icon-home.png` はスマホのホーム画面用。形を変えるときは3つとも）

## 曲の素材

- `sound/music.m4a` … 「Joy To The World」（Joy_To_The_World-MB01-1）
- `sound/finale.m4a` … 「O Holy Night」（O_Holy_Night-MB01-1）

どちらも [OtoLogic](https://otologic.jp)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。最後の無音を短くして、音の大きさをそろえ、形式を変えてある。サイトでは、右上のメニューの中に表記がある

## 公開

リポジトリもサイトも公開なので、答えはファイルにもコミット文にも書かない。

- 公開URL: https://tatsuhiko1028.github.io/christmas/
- `main` ブランチに push すると GitHub Pages に反映される
- `qr/` に公開URLのQRコード（印刷用の SVG と、画像の PNG）がある

QRコードには公開URLがそのまま入っているので、リポジトリ名・GitHubのユーザー名・公開先を変えると読み取れなくなる。
