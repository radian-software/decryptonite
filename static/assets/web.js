"use strict";

const fields = {
  drmScheme: "select-drm-scheme",
  videoId: "input-video-id",
  tpsid: "input-3psid",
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
    submitButton.innerText = "Failed.";
  });
});

async function proxyFetch(url, opts) {
  return await fetch("/proxy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, opts }),
  });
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

const userAgents = {
  fairplay:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Safari/605.1.15",
  widevine:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.61 Safari/537.36",
};

async function main(params, log) {
  if (!["fairplay", "widevine"].includes(params.drmScheme)) {
    throw new Error(`no DRM scheme selected`);
  }
  const htmlUrl = `https://www.youtube.com/watch?v=${params.videoId}`;
  log(`Fetching player HTML...`);
  const htmlResp = await proxyFetch(htmlUrl, {
    headers: {
      Cookie: `__Secure-3PSID=${params.tpsid}`,
      "User-Agent": userAgents[params.drmScheme],
    },
  });
  if (!htmlResp.ok) {
    throw new Error(`got error ${htmlResp.status} for HTML response`);
  }
  const html = await htmlResp.text();
  const playerConfig = JSON.parse(
    html.match(
      /<body.*?<script.*?ytInitialPlayerResponse = (\{.*?\});.*?<\/script/
    )[1]
  );
  const hlsFormat = _.maxBy(
    playerConfig.streamingData.hlsFormats.filter(
      ({ width, height }) => width && height
    ),
    ({ width, height }) => width * height
  );
  if (!_.isEqual(hlsFormat.drmFamilies, ["FAIRPLAY"])) {
    throw new Error(
      `got unexpected drmFamilies ${JSON.stringify(hlsFormat.drmFamilies)}`
    );
  }
  const fairplayCert = Uint8Array.from(
    atob(urlDecodeBase64(playerConfig.playerConfig.fairPlayConfig.certificate)),
    (c) => c.charCodeAt(0)
  );
  log(`Fetching M3U8 manifest...`);
  const m3u8Resp = await proxyFetch(hlsFormat.url);
  if (!m3u8Resp.ok) {
    throw new Error(`got error ${m3u8Resp.status} for M3U8 response`);
  }
  const m3u8 = await m3u8Resp.text();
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
  const keyUrl = keyInfo.uri.replace("skd://", "https://");
  const contentId = keyInfo.uri.match(/ek=([0-9a-f]+)/)[1];
  log(`Initializing player...`);
  const player = videojs("video");
  player.eme();
  player.src({
    src: `data:application/x-mpegurl;charset=utf-8,${encodeURIComponent(m3u8)}`,
    type: `application/x-mpegurl`,
    keySystems: {
      "com.apple.fps.1_0": {
        getCertificate: (emeOptions, callback) => {
          callback(null, fairplayCert);
        },
        getContentId: (emeOptions, initData) => {
          return hexToUint16Array(contentId);
        },
        getLicense: async (emeOptions, contentId, keyMessage, callback) => {
          try {
            log(`Fetching FPS key...`);
            const resp = await proxyFetch(keyUrl, {
              method: "POST",
              headers: {
                Cookie: `SID=${params.sid}; LOGIN_INFO=${params.loginInfo}; HSID=${params.hsid}`,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: arrayBufferToBase64(keyMessage.buffer),
            });
            if (!resp.ok) {
              throw new Error(`got error ${resp.status} for FPS key response`);
            }
            const data = await resp.text();
            const lines = data.trim().split("\n");
            const message = base64ToArrayBuffer(lines[lines.length - 1]);
            log(`Starting playback...`);
            callback(null, message);
          } catch (err) {
            callback(err);
          }
        },
      },
    },
  });
  player.on("canplay", () => {
    player.controls(true);
    player.play();
    log("Success!");
  });
}
