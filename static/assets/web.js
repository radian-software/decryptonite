"use strict";

const fields = {
  drmScheme: "select-drm-scheme",
  videoId: "input-video-id",
  tpsid: "input-3psid",
  sapisid: "input-sapisid",
  sid: "input-sid",
  loginInfo: "input-login-info",
  hsid: "input-hsid",
};

for (const [param, eltId] of Object.entries(fields)) {
  document.getElementById(eltId).value = Cookies.get(param) || "";
}

document.getElementById("form").addEventListener("submit", (event) => {
  event.preventDefault();
  for (const [param, eltId] of Object.entries(fields)) {
    Cookies.set(param, document.getElementById(eltId).value, {
      expires: 1000 * 365,
    });
  }
  const params = Object.fromEntries(
    Object.entries(fields).map(([param, eltId]) => [
      param,
      document.getElementById(eltId).value,
    ])
  );
  const submitButton = document.getElementById("button-submit");
  submitButton.disabled = true;
  submitButton.innerText = "Running...";
  main(params, (text) => {
    submitButton.innerText = text;
  }).catch((err) => {
    console.error(err);
    submitButton.innerText += " failed.";
  });
});

const videoElt = document.getElementById("video");

// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_Expressions#escaping
function quoteRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let bitTwiddleUtilTemplate = `
var XXX_alg = {
  XXX_reverse: function (a) {
    a.reverse()
  },
  XXX_splice: function (a, b) {
    a.splice(0,b)
  },
  XXX_swap: function (a,b) {
    var c = a[0];
    a[0] = a[b % a.length];
    a[b % a.length] = c
  }
}
`;

let bitTwiddleStepTemplate = `
XXX_alg.XXX_method(a, XXX_arg)
`;

function getRegexFromTemplate(template, params, flags) {
  return new RegExp(
    quoteRegex(template)
      .replaceAll(/\s+/g, `\\s*`)
      .replaceAll(/XXX_([a-z]+)/g, (match, param) => {
        const repl = params[param];
        if (!repl) {
          throw new Error(`no param for ${match} in regex template`);
        }
        if (repl instanceof RegExp) {
          repl = repl.toString();
        }
        return repl;
      }),
    flags
  );
}

function getBitTwiddleSteps(baseJs) {
  const syms = baseJs.match(
    getRegexFromTemplate(bitTwiddleUtilTemplate, {
      alg: `(?<alg>[a-zA-Z0-9]+)`,
      reverse: `(?<reverse>[a-zA-Z0-9]+)`,
      splice: `(?<splice>[a-zA-Z0-9]+)`,
      swap: `(?<swap>[a-zA-Z0-9]+)`,
    })
  ).groups;
  const symsIndex = {
    [syms.reverse]: "reverse",
    [syms.splice]: "splice",
    [syms.swap]: "swap",
  };
  const steps = [
    ...baseJs.matchAll(
      getRegexFromTemplate(
        bitTwiddleStepTemplate,
        {
          alg: syms.alg,
          method: `(?<method>${syms.reverse}|${syms.splice}|${syms.swap})`,
          arg: `(?<arg>[0-9]+)`,
        },
        "g"
      )
    ),
  ];
  return steps.map((step) => ({
    method: symsIndex[step.groups.method],
    arg: parseInt(step.groups.arg),
  }));
}

function twiddleBits(input, steps) {
  input = input.split("");
  for (const step of steps) {
    switch (step.method) {
      case "reverse":
        input.reverse();
        break;
      case "splice":
        input.splice(0, step.arg);
        break;
      case "swap":
        const tmp = input[0];
        input[0] = input[step.arg % input.length];
        input[step.arg % input.length] = tmp;
        break;
      default:
        throw new Error(`unknown bit twiddling step ${step.method}`);
    }
  }
  return input.join("");
}

const obfuscated_ty = function (a) {
  if (window.crypto && window.crypto.getRandomValues)
    try {
      var b = Array(a),
        c = new Uint8Array(a);
      window.crypto.getRandomValues(c);
      for (var d = 0; d < b.length; d++) b[d] = c[d];
      return b;
    } catch (f) {}
  b = Array(a);
  for (c = 0; c < a; c++) {
    d = Date.now();
    for (var e = 0; e < d % 23; e++) b[c] = Math.random();
    b[c] = Math.floor(256 * Math.random());
  }
  if (sy)
    for (c = 1, d = 0; d < sy.length; d++)
      (b[c % a] = b[c % a] ^ (b[(c - 1) % a] / 4) ^ sy.charCodeAt(d)), c++;
  return b;
};

const obfuscated_uy = function () {
  for (var a = obfuscated_ty(16), b = [], c = 0; c < a.length; c++)
    b.push(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".charAt(
        a[c] & 63
      )
    );
  return b.join("");
};

const obfuscated_vy = function () {
  return Array.prototype.map
    .call(obfuscated_ty(16), function (a) {
      return (a & 15).toString(16);
    })
    .join("");
};

const obfuscated_nba = function () {
  function a() {
    e[0] = 1732584193;
    e[1] = 4023233417;
    e[2] = 2562383102;
    e[3] = 271733878;
    e[4] = 3285377520;
    p = n = 0;
  }
  function b(q) {
    for (var t = h, u = 0; 64 > u; u += 4)
      t[u / 4] = (q[u] << 24) | (q[u + 1] << 16) | (q[u + 2] << 8) | q[u + 3];
    for (u = 16; 80 > u; u++)
      (q = t[u - 3] ^ t[u - 8] ^ t[u - 14] ^ t[u - 16]),
        (t[u] = ((q << 1) | (q >>> 31)) & 4294967295);
    q = e[0];
    var x = e[1],
      y = e[2],
      A = e[3],
      E = e[4];
    for (u = 0; 80 > u; u++) {
      if (40 > u)
        if (20 > u) {
          var G = A ^ (x & (y ^ A));
          var F = 1518500249;
        } else (G = x ^ y ^ A), (F = 1859775393);
      else
        60 > u
          ? ((G = (x & y) | (A & (x | y))), (F = 2400959708))
          : ((G = x ^ y ^ A), (F = 3395469782));
      G =
        ((((q << 5) | (q >>> 27)) & 4294967295) + G + E + F + t[u]) &
        4294967295;
      E = A;
      A = y;
      y = ((x << 30) | (x >>> 2)) & 4294967295;
      x = q;
      q = G;
    }
    e[0] = (e[0] + q) & 4294967295;
    e[1] = (e[1] + x) & 4294967295;
    e[2] = (e[2] + y) & 4294967295;
    e[3] = (e[3] + A) & 4294967295;
    e[4] = (e[4] + E) & 4294967295;
  }
  function c(q, t) {
    if ("string" === typeof q) {
      q = unescape(encodeURIComponent(q));
      for (var u = [], x = 0, y = q.length; x < y; ++x) u.push(q.charCodeAt(x));
      q = u;
    }
    t || (t = q.length);
    u = 0;
    if (0 == n)
      for (; u + 64 < t; ) b(q.slice(u, u + 64)), (u += 64), (p += 64);
    for (; u < t; )
      if (((f[n++] = q[u++]), p++, 64 == n))
        for (n = 0, b(f); u + 64 < t; )
          b(q.slice(u, u + 64)), (u += 64), (p += 64);
  }
  function d() {
    var q = [],
      t = 8 * p;
    56 > n ? c(l, 56 - n) : c(l, 64 - (n - 56));
    for (var u = 63; 56 <= u; u--) (f[u] = t & 255), (t >>>= 8);
    b(f);
    for (u = t = 0; 5 > u; u++)
      for (var x = 24; 0 <= x; x -= 8) q[t++] = (e[u] >> x) & 255;
    return q;
  }
  for (var e = [], f = [], h = [], l = [128], m = 1; 64 > m; ++m) l[m] = 0;
  var n, p;
  a();
  return {
    reset: a,
    update: c,
    digest: d,
    xQ: function () {
      for (var q = d(), t = "", u = 0; u < q.length; u++)
        t +=
          "0123456789ABCDEF".charAt(Math.floor(q[u] / 16)) +
          "0123456789ABCDEF".charAt(q[u] % 16);
      return t;
    },
  };
};

const obfuscated_Hh = function (a) {
  var b = obfuscated_nba();
  b.update(a);
  return b.xQ().toLowerCase();
};

const obfuscated_oba = function (a, b) {
  var d = [],
    e = [];
  var f = [],
    h = [];
  var c = Math.floor(new Date().getTime() / 1e3);
  e = f.length === 0 ? [c, b, a] : [f.join(":"), c, b, a];
  d.forEach(function (l) {
    e.push(l);
  });
  a = obfuscated_Hh(e.join(" "));
  a = [c, a];
  h.length === 0 || a.push(h.join(""));
  return a.join("_");
};

const obfuscated_be = function () {
  var je = {},
    ce = {};
  for (
    var a =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(
          ""
        ),
      b = ["+/=", "+/", "-_=", "-_.", "-_"],
      c = 0;
    5 > c;
    c++
  ) {
    var d = a.concat(b[c].split(""));
    ce[c] = d;
    for (var e = 0; e < d.length; e++) {
      var f = d[e];
      void 0 === je[f] && (je[f] = e);
    }
  }
  return ce;
};

const obfuscated_de = function (a, b) {
  void 0 === b && (b = 0);
  var ce = obfuscated_be();
  b = ce[b];
  for (
    var c = Array(Math.floor(a.length / 3)), d = b[64] || "", e = 0, f = 0;
    e < a.length - 2;
    e += 3
  ) {
    var h = a[e],
      l = a[e + 1],
      m = a[e + 2],
      n = b[h >> 2];
    h = b[((h & 3) << 4) | (l >> 4)];
    l = b[((l & 15) << 2) | (m >> 6)];
    m = b[m & 63];
    c[f++] = "" + n + h + l + m;
  }
  n = 0;
  m = d;
  switch (a.length - e) {
    case 2:
      (n = a[e + 1]), (m = b[(n & 15) << 2] || d);
    case 1:
      (a = a[e]),
        (c[f] = "" + b[a >> 2] + b[((a & 3) << 4) | (n >> 4)] + m + d);
  }
  return c.join("");
};

const obfuscated_qha = function (a) {
  var b = a.split(""),
    c = [
      -470482026,
      -691770757,
      function (d, e) {
        e = ((e % d.length) + d.length) % d.length;
        d.splice(-e)
          .reverse()
          .forEach(function (f) {
            d.unshift(f);
          });
      },
      b,
      258876269,
      -1426380890,
      318754300,
      -68090711,
      -2064438462,
      -1886316521,
      1913911047,
      1635047330,
      function (d, e) {
        e = ((e % d.length) + d.length) % d.length;
        d.splice(-e)
          .reverse()
          .forEach(function (f) {
            d.unshift(f);
          });
      },
      -1815897225,
      1940621629,
      -714586149,
      -1723898467,
      null,
      778601498,
      2145333248,
      1245726977,
      1952270083,
      268207944,
      244274044,
      null,
      function (d, e) {
        e = ((e % d.length) + d.length) % d.length;
        d.splice(0, 1, d.splice(e, 1, d[0])[0]);
      },
      null,
      -762271981,
      604636391,
      1087224318,
      -931565987,
      -338396815,
      function (d, e) {
        for (e = ((e % d.length) + d.length) % d.length; e--; )
          d.unshift(d.pop());
      },
      2126741474,
      function (d) {
        for (var e = d.length; e; ) d.push(d.splice(--e, 1)[0]);
      },
      -1874551858,
      -1238260579,
      498106911,
      1913911047,
      -1951114300,
      -504396507,
      b,
      344510945,
      905306344,
      b,
      function (d, e) {
        e = ((e % d.length) + d.length) % d.length;
        var f = d[0];
        d[0] = d[e];
        d[e] = f;
      },
      909033134,
      1027812119,
      1686673079,
      function (d, e) {
        d.push(e);
      },
      -1902376100,
      function (d, e) {
        e = ((e % d.length) + d.length) % d.length;
        d.splice(e, 1);
      },
      "push",
      function (d, e) {
        for (var f = 64, h = []; ++f - h.length - 32; )
          switch (f) {
            case 58:
              f = 96;
              continue;
            case 91:
              f = 44;
              break;
            case 65:
              f = 47;
              continue;
            case 46:
              f = 153;
            case 123:
              f -= 58;
            default:
              h.push(String.fromCharCode(f));
          }
        d.forEach(function (l, m, n) {
          this.push(
            (n[m] =
              h[(h.indexOf(l) - h.indexOf(this[m]) + m - 32 + f--) % h.length])
          );
        }, e.split(""));
      },
    ];
  c[17] = c;
  c[24] = c;
  c[26] = c;
  try {
    c[45](c[17], c[38]),
      c[12](c[44], c[29]),
      c[45](c[26], c[0]),
      c[51](c[41], c[13]),
      c[12](c[41], c[27]),
      c[12](c[26], c[11]),
      c[39](c[17], c[49]),
      c[9](c[38], c[47]),
      c[26](c[40], c[0]),
      c[7](c[8], c[44]),
      c[14](c[54], c[0]),
      c[18](c[3], c[25]),
      c[7](c[33], c[36]),
      c[15](c[19], c[14]),
      c[7](c[19], c[9]),
      c[7](c[6], c[12]),
      c[41](c[33], c[35]),
      c[7](c[40], c[5]),
      c[50](c[42]),
      c[13](c[14], c[17]),
      c[6](c[35], c[51]),
      c[26](c[48], c[50]),
      c[26](c[35], c[0]),
      c[6](c[21], c[46]),
      c[15](c[21], c[42]),
      c[1](c[2], c[43]),
      c[15](c[2], c[31]),
      c[1](c[21], c[25]),
      c[22](c[30], c[17]),
      c[15](c[44], c[46]),
      c[22](c[44], c[11]),
      c[22](c[23], c[38]),
      c[1](c[23], c[14]),
      c[35](c[23], c[44]),
      c[11](c[53], c[20]),
      c[9](c[51]),
      c[31](c[51], c[28]),
      c[18](c[51], c[35]),
      c[46](c[53], c[6]),
      c[52](c[51], c[49]),
      c[11](c[53], c[15]);
  } catch (d) {
    return "enhanced_except_75MBkOz-_w8_" + a;
  }
  return b.join("");
};

// https://github.com/videojs/videojs-contrib-eme/blob/a794ea974b358887a82abe251b2a54036f5f5598/src/fairplay.js#L15
const concatInitDataIdAndCertificate = ({ initData, id, cert }) => {
  // layout:
  //   [initData]
  //   [4 byte: idLength]
  //   [idLength byte: id]
  //   [4 byte:certLength]
  //   [certLength byte: cert]
  let offset = 0;
  const buffer = new ArrayBuffer(
    initData.byteLength + 4 + id.byteLength + 4 + cert.byteLength
  );
  const dataView = new DataView(buffer);
  const initDataArray = new Uint8Array(buffer, offset, initData.byteLength);

  initDataArray.set(initData);
  offset += initData.byteLength;

  dataView.setUint32(offset, id.byteLength, true);
  offset += 4;

  const idArray = new Uint16Array(buffer, offset, id.length);

  idArray.set(id);
  offset += idArray.byteLength;

  dataView.setUint32(offset, cert.byteLength, true);
  offset += 4;

  const certArray = new Uint8Array(buffer, offset, cert.byteLength);

  certArray.set(cert);

  return new Uint8Array(buffer, 0, buffer.byteLength);
};

async function proxyFetch(url, opts) {
  return await fetch("/proxy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, opts }),
  });
}

// https://stackoverflow.com/a/13419367
function parseQueryString(queryString) {
  var query = {};
  var pairs = (
    queryString[0] === "?" ? queryString.substr(1) : queryString
  ).split("&");
  for (var i = 0; i < pairs.length; i++) {
    var pair = pairs[i].split("=");
    query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || "");
  }
  return query;
}

function formatQueryString(params) {
  return Object.keys(params)
    .map(
      (key) => encodeURIComponent(key) + "=" + encodeURIComponent(params[key])
    )
    .join("&");
}

function urlDecodeBase64(data) {
  const table = { "-": "+", _: "/" };
  return data.replace(/[-_]/g, (c) => table[c]);
}

// https://stackoverflow.com/a/9458996
function arrayBufferToBase64(buffer) {
  var binary = "";
  var bytes = new Uint8Array(buffer);
  var len = bytes.byteLength;
  for (var i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function hexToUint16Array(hex) {
  const arr = new Uint16Array(hex.length / 2);
  for (let i = 0; i < hex.length / 2; i++) {
    arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return arr;
}

function base64ToArrayBuffer(b64) {
  const str = atob(b64);
  const buf = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    buf[i] = str.charCodeAt(i);
  }
  return buf.buffer;
}

// https://stackoverflow.com/a/26358856
function getBrowser() {
  // Opera has to come before Chrome
  if (
    navigator.userAgent.indexOf("Opera") !== -1 ||
    navigator.userAgent.indexOf("OPR") !== -1
  ) {
    return "opera";
  }
  // Edge has to come before Safari
  if (navigator.userAgent.indexOf("Edg") !== -1) {
    return "edge";
  }
  if (navigator.userAgent.indexOf("MSIE") !== -1) {
    return "ie";
  }
  // Chrome has to come before Safari
  if (navigator.userAgent.indexOf("Chrome") !== -1) {
    return "chrome";
  }
  if (navigator.userAgent.indexOf("Firefox") !== -1) {
    return "firefox";
  }
  if (navigator.userAgent.indexOf("Safari") !== -1) {
    return "safari";
  }
  throw new Error(`unsupported browser: ${navigator.userAgent}`);
}

// https://stackoverflow.com/a/38241481
function getPlatform() {
  // Android has to come before Linux
  if (navigator.userAgent.indexOf("Android") !== -1) {
    return "android";
  }
  if (["iPhone", "iPad", "iPod"].includes(navigator.platform)) {
    return "ios";
  }
  if (navigator.userAgent.indexOf("Linux") !== -1) {
    return "linux";
  }
  if (
    ["Macintosh", "MacIntel", "MacPPC", "Mac68K"].includes(navigator.platform)
  ) {
    return "macos";
  }
  if (["Win32", "Win64", "Windows", "WinCE"].includes(navigator.platform)) {
    return "windows";
  }
  throw new Error(`unsupported platform: ${navigator.platform}`);
}

const drmInfo = {
  fairplay: {
    supportedSystems: ["macos:safari"],
  },
  widevine: {
    supportedSystems: ["macos:chrome", "linux:chrome"],
  },
};

const userAgents = {
  "macos:chrome":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.71 Safari/537.36",
  "macos:firefox":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.14; rv:93.0) Gecko/20100101 Firefox/93.0",
  "macos:safari":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Safari/605.1.15",
  "linux:chrome":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.61 Safari/537.36",
};

async function main(params, log) {
  log(`Detecting system information...`);
  if (!["fairplay", "widevine"].includes(params.drmScheme)) {
    throw new Error(`no DRM scheme selected`);
  }
  const hostBrowser = getBrowser();
  const hostPlatform = getPlatform();
  const hostSystem = `${hostPlatform}:${hostBrowser}`;
  if (!drmInfo[params.drmScheme].supportedSystems.includes(hostSystem)) {
    throw new Error(
      `scheme ${params.drmScheme} does not work on system ${hostSystem}`
    );
  }
  const htmlUrl = `https://www.youtube.com/watch?v=${params.videoId}`;
  log(`Fetching player HTML...`);
  const htmlResp = await proxyFetch(htmlUrl, {
    headers: {
      Cookie: `__Secure-3PSID=${params.tpsid}`,
      "User-Agent": userAgents[hostSystem],
    },
  });
  if (!htmlResp.ok) {
    throw new Error(`got error ${htmlResp.status} for HTML response`);
  }
  log(`Parsing HTML response...`);
  const html = await htmlResp.text();
  const playerConfig = JSON.parse(
    html.match(
      /<body.*?<script.*?ytInitialPlayerResponse = (\{.*?\});.*?<\/script/
    )[1]
  );
  const ytConfigRaw = html.match(/ytcfg\.set\((\{.*?\})\);/)[1];
  if (!ytConfigRaw) {
    throw new Error(`unable to find ytConfig JSON in HTML response`);
  }
  const ytConfig = JSON.parse(ytConfigRaw);
  const clientVersion = ytConfig.INNERTUBE_CLIENT_VERSION;
  const apiKey = ytConfig.INNERTUBE_API_KEY;
  const drmParams = playerConfig.streamingData.drmParams;
  const sapisidhash = obfuscated_oba(`https://www.youtube.com`, params.sapisid);
  const clientPlayerNonce = obfuscated_uy();
  const sessionId =
    playerConfig.heartbeatParams.drmSessionId || obfuscated_vy();
  switch (params.drmScheme) {
    case "fairplay":
      const hlsFormat = _.maxBy(
        playerConfig.streamingData.hlsFormats.filter(
          ({ width, height }) => width && height
        ),
        ({ width, height }) => width * height
      );
      if (!hlsFormat.drmFamilies.includes("FAIRPLAY")) {
        throw new Error(
          `got unexpected drmFamilies ${JSON.stringify(hlsFormat.drmFamilies)}`
        );
      }
      const fairplayCert = Uint8Array.from(
        atob(
          urlDecodeBase64(playerConfig.playerConfig.fairPlayConfig.certificate)
        ),
        (c) => c.charCodeAt(0)
      );
      log(`Fetching M3U8 manifest...`);
      const m3u8Resp = await proxyFetch(hlsFormat.url);
      if (!m3u8Resp.ok) {
        throw new Error(`got error ${m3u8Resp.status} for M3U8 response`);
      }
      const m3u8 = await m3u8Resp.text();
      log(`Parsing M3U8 manifest...`);
      const parser = new m3u8Parser.Parser();
      parser.push(m3u8);
      parser.end();
      const manifest = parser.manifest;
      const keyInfo = manifest.segments[0].key;
      for (const segment of manifest.segments) {
        if (!_.isEqual(segment.key, keyInfo)) {
          throw new Error(`got different key info per segment`);
        }
      }
      if (keyInfo.method !== "SAMPLE-AES") {
        throw new Error(`got unexpected key method ${keyInfo.method}`);
      }
      const contentId = hexToUint16Array(
        keyInfo.uri.match(/ek=([0-9a-f]+)/)[1]
      );
      log(`Initializing video element...`);
      videoElt.src = `data:application/x-mpegurl;charset=utf-8,${encodeURIComponent(
        m3u8
      )}`;
      log(`Waiting for encryption to be detected...`);
      const fpsEncryptedEvent = await new Promise((resolve, reject) => {
        try {
          videoElt.addEventListener("webkitneedkey", resolve);
        } catch (err) {
          reject(err);
        }
      });
      const fpsInitData = fpsEncryptedEvent.initData;
      log(`Formatting session data...`);
      const fpsSessionData = concatInitDataIdAndCertificate({
        initData: fpsInitData,
        id: contentId,
        cert: fairplayCert,
      });
      log(`Creating MediaKeys instance...`);
      videoElt.webkitSetMediaKeys(new WebKitMediaKeys("com.apple.fps.1_0"));
      log(`Creating MediaKeys session...`);
      const fpsKeySession = videoElt.webkitKeys.createSession(
        "video/mp4",
        fpsSessionData
      );
      fpsKeySession.contentId = contentId;
      log(`Waiting for license request...`);
      const fpsLicenseRequest = await new Promise((resolve) => {
        fpsKeySession.addEventListener("webkitkeymessage", (event) => {
          resolve(event.message);
        });
      });
      log(`Fetching FPS key...`);
      const fairplayKeyId = obfuscated_de(contentId);
      const fpsLicenseResp = await proxyFetch(
        `https://www.youtube.com/youtubei/v1/player/get_drm_license?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: {
            Cookie: `SAPISID=${params.sapisid}; __Secure-3PAPISID=${params.sapisid}; __Secure-3PSID=${params.tpsid}`,
            Authorization: `SAPISIDHASH ${sapisidhash}`,
            Origin: "https://www.youtube.com",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: "WEB",
                clientVersion: clientVersion,
                deviceMake: "apple",
              },
            },
            drmSystem: "DRM_SYSTEM_FAIRPLAY",
            videoId: params.videoId,
            cpn: clientPlayerNonce,
            sessionId: sessionId,
            licenseRequest: arrayBufferToBase64(fpsLicenseRequest.buffer),
            drmParams: drmParams,
            fairplayKeyId: fairplayKeyId,
          }),
        }
      );
      if (!fpsLicenseResp.ok) {
        throw new Error(`got error ${licenseResp.status} for FPS key response`);
      }
      const fpsLicenseRespData = await fpsLicenseResp.json();
      if (fpsLicenseRespData.status !== "LICENSE_STATUS_OK") {
        throw new Error(`got unexpected license status ${data.status}`);
      }
      const fpsLicenseResponse = base64ToArrayBuffer(
        urlDecodeBase64(fpsLicenseRespData.license)
      );
      log(`Returning license response to CDM...`);
      fpsKeySession.update(new Uint8Array(fpsLicenseResponse));
      break;
    case "widevine":
      console.log(playerConfig);
      const adaptiveFormat = _.sortBy(
        playerConfig.streamingData.adaptiveFormats.filter(
          ({ width, height, bitrate, mimeType }) =>
            width &&
            height &&
            bitrate &&
            mimeType.includes("video/webm") &&
            height <= 480
        ),
        [({ width, height }) => width * height, "bitrate"]
      ).pop();
      console.log(adaptiveFormat);
      if (!adaptiveFormat.drmFamilies.includes("WIDEVINE")) {
        throw new Error(
          `got unexpected drmFamilies ${JSON.stringify(
            adaptiveFormat.drmFamilies
          )}`
        );
      }
      console.log(adaptiveFormat.signatureCipher);
      const signatureCipher = parseQueryString(adaptiveFormat.signatureCipher);
      console.log(signatureCipher);
      const scUrl = new URL(signatureCipher.url);
      const streamProvidedParams = parseQueryString(scUrl.search);
      const widevineCert = Uint8Array.from(
        atob(
          urlDecodeBase64(
            playerConfig.playerConfig.webDrmConfig.widevineServiceCert
          )
        ),
        (c) => c.charCodeAt(0)
      );
      console.log(widevineCert);
      log(`Fetching player JavaScript...`);
      const baseJsUrl = html.match(/"([^"]+\/base\.js)"/)[1];
      if (!baseJsUrl) {
        throw new Error(`unable to find base.js URL in HTML response`);
      }
      const baseJsResp = await proxyFetch(
        `https://www.youtube.com` + baseJsUrl
      );
      if (!baseJsResp.ok) {
        throw new Error(
          `got error ${baseJsResp.status} for player JavaScript response`
        );
      }
      const baseJs = await baseJsResp.text();
      const bitTwiddleSteps = getBitTwiddleSteps(baseJs);
      console.log(bitTwiddleSteps);
      console.log(signatureCipher.s);
      const twiddledSig = twiddleBits(signatureCipher.s, bitTwiddleSteps);
      console.log(twiddledSig);
      const streamBaseParams = {
        ...streamProvidedParams,
        alr: "yes",
        cpn: clientPlayerNonce,
        cver: ytConfig.INNERTUBE_CLIENT_VERSION,
        [signatureCipher.sp]: twiddledSig,
      };
      delete streamBaseParams.beids;
      delete streamBaseParams.s;
      delete streamBaseParams.sp;
      delete streamBaseParams.url;
      streamBaseParams.n = obfuscated_qha(streamBaseParams.n); // fuck
      console.log(streamBaseParams);
      // For proof of concept, use only a single frame spanning the
      // entire video. Normally we would attach range, rbuf, and rn
      // parameters to the URL, but those are actually optional and
      // omitting them yields the entire video.
      const frameParams = { ...streamBaseParams };
      const frameBaseUrl = scUrl.origin + scUrl.pathname;
      const frameUrl = frameBaseUrl + "?" + formatQueryString(frameParams);
      const proxiedFrameUrl = `${
        document.location.origin
      }/proxy?url=${encodeURIComponent(frameUrl)}`;
      console.log(frameUrl);
      console.log(proxiedFrameUrl);
      log(`Initializing video element...`);
      videoElt.src = proxiedFrameUrl;
      log(`Waiting for encryption to be detected...`);
      const wvEncryptedEvent = await new Promise((resolve, reject) => {
        try {
          videoElt.addEventListener("encrypted", resolve);
        } catch (err) {
          reject(err);
        }
      });
      const wvInitData = wvEncryptedEvent.initData;
      const wvInitDataType = wvEncryptedEvent.initDataType;
      log(`Requesting key system access...`);
      const keySystemAccess = await navigator.requestMediaKeySystemAccess(
        "com.widevine.alpha",
        [
          {
            initDataTypes: ["cenc", "webm"],
            audioCapabilities: [],
            videoCapabilities: [
              {
                contentType: adaptiveFormat.mimeType,
                robustness: "SW_SECURE_CRYPTO",
              },
            ],
          },
        ]
      );
      log(`Creating MediaKeys instance...`);
      const mediaKeys = await keySystemAccess.createMediaKeys();
      mediaKeys.setServerCertificate(widevineCert);
      videoElt.setMediaKeys(mediaKeys);
      log(`Creating MediaKeys session...`);
      const wvKeySession = mediaKeys.createSession();
      log(`Generating license request...`);
      await wvKeySession.generateRequest(wvInitDataType, wvInitData);
      log(`Waiting for license request...`);
      const wvLicenseRequest = await new Promise((resolve) => {
        wvKeySession.addEventListener("message", (event) => {
          if (event.messageType === "license-request") {
            resolve(event.message);
          }
        });
      });
      log(`Fetching Widevine license...`);
      const wvLicenseResp = await proxyFetch(
        `https://www.youtube.com/youtubei/v1/player/get_drm_license?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: {
            Cookie: `SAPISID=${params.sapisid}; __Secure-3PAPISID=${params.sapisid}; __Secure-3PSID=${params.tpsid}`,
            Authorization: `SAPISIDHASH ${sapisidhash}`,
            Origin: "https://www.youtube.com",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            key: apiKey,
            context: {
              client: {
                clientName: "WEB",
                clientVersion: clientVersion,
              },
            },
            drmSystem: "DRM_SYSTEM_WIDEVINE",
            videoId: params.videoId,
            cpn: clientPlayerNonce,
            sessionId: sessionId,
            licenseRequest: arrayBufferToBase64(wvLicenseRequest),
            drmParams: drmParams,
          }),
        }
      );
      if (!wvLicenseResp.ok) {
        throw new Error(
          `got error ${wvLicenseResp.status} for Widevine license response`
        );
      }
      const wvLicenseRespData = await wvLicenseResp.json();
      const wvLicense = base64ToArrayBuffer(
        urlDecodeBase64(wvLicenseRespData.license)
      );
      log(`Returning license response to CDM...`);
      wvKeySession.update(new Uint8Array(wvLicense));
      break;
    default:
      throw new Error(`unexpected DRM scheme ${params.drmScheme}`);
  }
  videoElt.play();
  videoElt.setAttribute("controls", "controls");
  log(`Success!`);
}
