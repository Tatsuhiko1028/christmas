// 正解の照合と、漢字の読み。
// 公開されるファイルなので、ことばはそのまま書かず、元に戻せない値（PBKDF2）にして置いている。
(function () {
  var SALT = "christmas";
  var TIMES = 30000;
  // 4つの答えを「/」でつないだものの値。小さい「っ」などは大きくしてから比べる
  var GOAL = "6c392ed942890ae18524a2f07edee8b990cf9e280e6b2ac6e4aebcdb5891f2c3";
  // 4つの答えの正しい表記。答えがそろったときの値の続きがないと、読めない
  var SHOW = "0fc033bb4fc2fc9ac4bd9dfd51f3b32ca1ebadc10315210550aca4f01a3c22946b84a5060d98d16cfa36c6b9dae87698";
  // 漢字まじりのことばの値の前半が見出し、後半を使って読みを隠してある
  var READINGS = {
    "03ad5c695c18c06c": "c98218eb0eea6daf5ee3e1830cf36bb7ae21c6c0c8a29aab",
    "05a728483325d257": "0061511c3ec5bd44deea2d8be124b63a12a527e0ce0b9fc2",
    "0da72aae78493806": "9f32859fa540444d63b331146c0f906bd18b8533670b7878",
    "1391220c5fea6090": "4a395f868a5d298a4a86b881ac34792209bd6128d8bf682f",
    "14d14f77cd2a2a97": "3dc8317e3120c3dd73e275d6f6d75880af85c8c28cf360b9",
    "151aaacc066fbd12": "efd0f94154845fc694bcd5f82620441efe1f2a0cdce8ff07",
    "1b2c51759a16e951": "1e31e355c4350e38b28af6e32f8f157f5971c438676fc3a1",
    "1d0f8f2b52a0163a": "77b1dd4e103a35e5be917c127b7d17ccec213492b05e8122",
    "27dd86f664f8e65b": "6670b9737cad662e30cc2011d036cea7b487027e36343eac",
    "2a0bb4637522acfe": "2f7e81d49962d6d0fa75efc1a3bde6c59bbbd8a90e933038",
    "2ce10af576d07a30": "8b9f3efba65d5d1a1418a3ddac56f94bbc76b4e9a6393f51",
    "306f935610fef462": "875187baf4a01f9234a56941dd705e4a13c8b883ab3f1ddc",
    "315cb8c19d5fee17": "87994250e4c63acebc87fa24ba8546ae7f9c2b719f2626f4",
    "34525cfeea584914": "090794a18c98f76f79b4b54772348305b96d04f1dc56de53",
    "3b9d7cbea5c7eb5d": "28c44777d2a28a164b1f705ab01857097f6a0f1237d16a7a",
    "3be4b50b5d58153e": "f0769e3575347468f0b062a520db11bbfdf6fb2d58cd60f9",
    "3da5608c245f4238": "e4b27a24d41910af60beb265a80a35d1d31853777117cd5d",
    "40aa79b96581db72": "9bf407ad9d3d94c977fb0c0d270f148e99fb63b0a09b36bf",
    "471e3fa0386d140f": "17b71ed04e91173378f2bb5888df63329fa48090e5bfd7a4",
    "479971253a5ee53d": "b3a61360c6119f73c0cca858095eaf8ba8b0ca1e7592e8ef",
    "48c3747be75c0b11": "8499d4552fdc0e1cd4c91cfde32e15674cb3b60b2d008c98",
    "4ab738872eda66be": "2076caa0d9d12970493ea54e4ea5cd1c391fcc420d3d4830",
    "4d5c300e0dbe54a1": "59d29cfd795a7ac4de9342fea34f4056ad0511ff624f9c7d",
    "4e6bb3ca28e16662": "22606e5e2c7870e38a1b915170bb362057c8f1fd77ce8d0d",
    "6bcea39cab87f286": "bd5a3e9fa9bdbcfac75fd5c0126d3714495f16ceac728190",
    "6d63d9d307cca758": "f1a89729692f95878773b3426aeccbc90b378c40cdd6013d",
    "71861de3976db757": "04e84d81b929efaeaed79091cfc7f5bc29acec81602737c8",
    "7b2a89d35ddc14c6": "a9e33acf3d2c5447dd72d6f264c60db0ee7ebe6f88c123be",
    "7e3e1d6d793244c4": "cefaec93b6277dab70d8de74bb10413994b13181ae6a9264",
    "7fef0329f18d8583": "ca8f3659c687a36ddc998c0c4f5155db5cb0d96573101900",
    "81d3658a8147a40f": "5e3bcb32daaf371ba13a05d27679f279ed6e381433b35008",
    "85024ce587448a8e": "5671f54609018f85c9186a00b65443e42b64de605f0a2c9e",
    "8bee5e45996531c7": "9ec8a53f6646254736cac1ed20c7b306bbea084a05c6660e",
    "8e62462539672b33": "60ed5afe04f0b95c8576b8ffe423d812578dff23e8fbc518",
    "8eb7bd96ac043d5d": "adbdb3d3d2ad278c68e745cbf107232c6449881bee284daf",
    "9451788ad37ef701": "19cede014561cd2a3ccbf4fa25a1c7f893d123bdc439764f",
    "9713867b20f974ce": "3a5a82ca51d1f76bbb5e9fd0c32463783b3a9030b5514b64",
    "a43d1bc86c6f6259": "5d4cecc8488f6c158a47437f72ef736a8317a13869059090",
    "a74d6705bd396eea": "d5334139945940b545e7745291f3fbbaf9d13e4b7364454f",
    "a8d25bc759bdea15": "16d9803da98c9f85f11be3c91621cc8630d7a39aead341ef",
    "af49b2451885736d": "641254995695e2bfbb0a77927b911d465e838bf454d7073c",
    "b05dec03d778bf00": "7a3dc79d2bcf7e44544044e01e90503df2cccc6de5c7ad1d",
    "ba673b648737d0c8": "79e76e3f19dbb919f5e15796554926f0f50e142b2cb55c2d",
    "bd9a573c36d5c329": "e1b6de0e19f9ba2f3fc35860e6d4ffe518f7ed694e50142a",
    "c2f8e50cdd84d1f4": "6af2eaee4dcbe3a8afaa668b5feec2e0b7779f1077d9b3c0",
    "c6c19c612d438bf4": "5d1844a749a8730a3139f8276be5684f6626a9a11b8eeac3",
    "ca603c03effb6ced": "d52d9b0cc891cd8cec7a0e07b39559e158e9092c6d827f7b",
    "d4b27f283865acee": "bfffa86da3216b9be29cdd18096c1df6c2d4426e2bff316b",
    "dc4ea4fb901083dc": "4fb9b2bd34a433fc530097716ec43007840573deac69b0ad",
    "dcb13600a1ed33a4": "904725f611083a5ae3c970311a86a9624638de45b971bd95",
    "e22f86e5a17696f2": "69fcf83dd44e981c2342cbcd66fde0499bdf02afcd3b27ed",
    "f23b983733efb0a4": "b9cb8e87f8800242874c4152c3f68f8b4da5b92f51523346",
    "f641353ec24a4f39": "8d61c8dca26b408ae889f92b3858f1fd900f0705f372681e",
    "fd4afbd2afb610cc": "395db39b5927bb2c245ed92669bd2f3c563589876e30d269",
    "ff7fb42315988926": "94a56b991ff2ca400ffc3b660d65e56e29848707cf24d392"
  };
  var SMALL = "ぁぃぅぇぉっゃゅょゎ";
  var LARGE = "あいうえおつやゆよわ";
  var cache = {};

  function toHex(bytes) {
    return Array.from(bytes, function (byte) { return (byte + 256).toString(16).slice(1); }).join("");
  }

  function derive(text, size) {
    var encoder = new TextEncoder();
    return crypto.subtle.importKey("raw", encoder.encode(text), "PBKDF2", false, ["deriveBits"]).then(function (key) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(SALT), iterations: TIMES }, key, size * 8);
    }).then(function (bits) { return new Uint8Array(bits); });
  }

  // 隠してあることばを、値（bytes）を使って元に戻す
  function reveal(hidden, bytes) {
    var letters = bytes.map(function (byte, i) { return byte ^ parseInt(hidden.substr(i * 2, 2), 16); });
    return new TextDecoder().decode(letters).replace(/\0+$/, "");
  }

  // カタカナはひらがなに、全角の数字などは半角にそろえる
  function unify(text) {
    return text.normalize("NFKC").replace(/\s/g, "").replace(/[ァ-ヶ]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 96);
    });
  }

  // 漢字まじりのことばの読み。わからなければ null
  function read(text) {
    text = unify(text);
    if (!cache[text]) {
      cache[text] = derive("word:" + text, 32).then(function (bytes) {
        var hidden = READINGS[toHex(bytes.slice(0, 8))];
        return hidden ? reveal(hidden, bytes.slice(8)) : null;
      });
    }
    return cache[text].catch(function () { return null; });
  }

  // 4つの答えが全部正しければ、正しい表記を順に返す。まちがいがあれば null
  function check(answers) {
    var text = unify(answers.join("/")).replace(/[ぁ-ゎ]/g, function (c) { return LARGE[SMALL.indexOf(c)] || c; });
    return derive("goal:" + text, 80).then(function (bytes) {
      return toHex(bytes.slice(0, 32)) === GOAL ? reveal(SHOW, bytes.slice(32)).split("/") : null;
    }).catch(function () { return null; });
  }

  // 古いブラウザなどで照合の機能が使えなければ、どちらも「わからない」にする
  var works = window.crypto && crypto.subtle;
  var unknown = function () { return Promise.resolve(null); };
  window.answerBook = { read: works ? read : unknown, check: works ? check : unknown };
})();
