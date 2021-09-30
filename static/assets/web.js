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
    submitButton.innerText = "Failed.";
  });
});

const obfuscated_AB = {
  Wf: function (a, b) {
    var c = a[0];
    a[0] = a[b % a.length];
    a[b % a.length] = c;
  },
  rO: function (a) {
    a.reverse();
  },
  RT: function (a, b) {
    a.splice(0, b);
  },
};

const obfuscated_dka = function (a) {
  a = a.split("");
  obfuscated_AB.rO(a, 78);
  obfuscated_AB.RT(a, 3);
  obfuscated_AB.rO(a, 24);
  obfuscated_AB.RT(a, 1);
  obfuscated_AB.Wf(a, 43);
  obfuscated_AB.Wf(a, 42);
  return a.join("");
};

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
  const ytConfig = JSON.parse(html.match(/ytcfg\.set\((\{.*?\})\);/)[1]);
  const clientVersion = ytConfig.INNERTUBE_CLIENT_VERSION;
  const clientPlayerNonce = obfuscated_uy();
  const sessionId = obfuscated_vy();
  let player, m3u8;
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
      m3u8 = await m3u8Resp.text();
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
      player = videojs("video");
      player.eme();
      player.src({
        src: `data:application/x-mpegurl;charset=utf-8,${encodeURIComponent(
          m3u8
        )}`,
        type: `application/x-mpegurl`,
        keySystems: {
          "com.apple.fps.1_0": {
            getCertificate: (_emeOptions, callback) => {
              callback(null, fairplayCert);
            },
            getContentId: (_emeOptions, _initData) => {
              return hexToUint16Array(contentId);
            },
            getLicense: async (
              _emeOptions,
              _contentId,
              keyMessage,
              callback
            ) => {
              try {
                log(`Fetching FPS key...`);
                const resp = await proxyFetch(
                  "https://www.youtube.com/youtubei/v1/player/get_drm_license",
                  {
                    method: "POST",
                    headers: {
                      Cookie: `SAPISID=${params.sapisid}; __Secure-3PAPISID=${params.sapisid}; __Secure-3PSID=${params.tpsid}`,
                      Authorization: `SAPISIDHASH ${something}`,
                      "x-origin": "https://www.youtube.com",
                    },
                    body: JSON.stringify({
                      context: {
                        client: {
                          clientName: "WEB",
                          clientVersion: "2.20210928.08.01",
                          deviceMake: "apple",
                        },
                      },
                      drmSystem: "DRM_SYSTEM_FAIRPLAY",
                      videoId: params.videoId,
                      cpn: clientPlayerNonce,
                      sessionId: sessionId,
                      licenseRequest: arrayBufferToBase64(keyMessage.buffer),
                      drmParams: something,
                      fairplayKeyId: something,
                    }),
                  }
                );
                if (!resp.ok) {
                  throw new Error(
                    `got error ${resp.status} for FPS key response`
                  );
                }
                const data = await resp.json();
                if (data.status !== "LICENSE_STATUS_OK") {
                  throw new Error(
                    `got unexpected license status ${data.status}`
                  );
                }
                const message = base64ToArrayBuffer(data.license);
                log(`Starting playback...`);
                callback(null, message);
              } catch (err) {
                callback(err);
              }
            },
          },
        },
      });
      break;
    case "widevine":
      console.log(playerConfig);
      const adaptiveFormat = _.sortBy(
        playerConfig.streamingData.adaptiveFormats.filter(
          ({ width, height, bitrate }) => width && height && bitrate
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
      const streamBaseParams = {
        ...streamProvidedParams,
        alr: "yes",
        cpn: clientPlayerNonce,
        cver: ytConfig.INNERTUBE_CLIENT_VERSION,
        sig: obfuscated_dka(signatureCipher.s),
      };
      delete streamBaseParams.beids;
      delete streamBaseParams.s;
      delete streamBaseParams.sp;
      delete streamBaseParams.url;
      console.log(streamBaseParams);
      const durationSeconds = parseFloat(streamBaseParams.dur);
      const durationBytes = parseInt(streamBaseParams.clen);
      const bytesPerSecond = durationBytes / durationSeconds;
      const secondsPerFrame = 10.0;
      const bytesPerFrame = Math.floor(secondsPerFrame * bytesPerSecond);
      const numFrames = Math.ceil(durationBytes / bytesPerFrame);
      m3u8 = `#EXTM3U
#EXT-X-VERSION:7
#EXT-X-TARGETDURATION:${Math.ceil(secondsPerFrame)}
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-KEY:KEYFORMAT="com.widevine.alpha",KEYFORMATVERSIONS="1",METHOD=SAMPLE-AES,URI="https://example.com/"`;
      let rn = 1;
      let byteOffset = 0;
      for (let i = 0; i < numFrames; i++) {
        const frameEnd = Math.min(byteOffset + bytesPerFrame, durationBytes);
        const frameLen = frameEnd - byteOffset;
        const frameParams = {
          ...streamBaseParams,
          range: `${byteOffset}-${frameEnd - 1}`,
          rbuf: "0",
          rn: `${rn}`,
        };
        const frameBaseUrl = scUrl.origin + scUrl.pathname;
        const frameUrl = frameBaseUrl + "?" + formatQueryString(frameParams);
        if (rn === 1) {
          console.log(frameUrl);
          console.log(
            `${document.location.origin}/proxy?url=${encodeURIComponent(
              frameUrl
            )}`
          );
        }
        m3u8 += `
#EXTINF:${secondsPerFrame},
#EXT-X-BYTERANGE:${frameLen}
${document.location.origin}/proxy?url=${encodeURIComponent(frameUrl)}`;
        rn += 1;
        byteOffset += bytesPerFrame;
      }
      m3u8 += `
#EXT-X-ENDLIST
`;
      console.log(m3u8);
      log(`Initializing player...`);
      player = videojs("video");
      player.eme();
      player.src({
        src: `data:application/x-mpegurl;charset=utf-8,${encodeURIComponent(
          m3u8
        )}`,
        type: `application/x-mpegurl`,
        keySystems: {
          "com.widevine.alpha": {
            getCertificate: (_emeOptions, callback) => {
              console.error("GETTING CERTIFICATE");
              callback(null, widevineCert);
            },
            getLicense: async (_emeOptions, keyMessage, callback) => {
              try {
                console.error("GETTING LICENSE");
                log(`Fetching Widevine license...`);
                const resp = await proxyFetch(
                  "https://www.youtube.com/youtubei/v1/player/get_drm_license",
                  {
                    headers: {
                      Authorization: `SAPISIDHASH ${sapisidhash}`, // FIXME what is this?
                      Origin: "https://www.youtube.com",
                      Cookie: `__Secure-3PSID=${params.tpsid}; __Secure-3PAPISID=${params.sapisid}`,
                      Cookie: `SID=${params.sid}; LOGIN_INFO=${params.loginInfo}; HSID=${params.hsid}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      key: ytConfig.INNERTUBE_API_KEY, // FIXME what is this?
                      context: {
                        client: {
                          hl: "en",
                          gl: "US",
                          clientName: "WEB",
                          clientVersion: clientVersion,
                          userAgent: userAgents.widevine,
                          screenDensityFloat: "2",
                          mainAppWebInfo: {
                            webDisplayMode: "WEB_DISPLAY_MODE_BROWSER",
                          },
                          connectionType: "CONN_CELLULAR_4G",
                          browserName: "Chrome",
                          browserVersion: "94.0.4606.61",
                          osName: "X11",
                          platform: "DESKTOP",
                        },
                        user: {},
                        request: {},
                      },
                      drmSystem: "DRM_SYSTEM_WIDEVINE",
                      videoId: params.videoId,
                      cpn: clientPlayerNonce,
                      sessionId: sessionId,
                      licenseRequest: arrayBufferToBase64(keyMessage),
                      drmParams: playerConfig.streamingData.drmParams,
                      drmVideoFeature: "DRM_VIDEO_FEATURE_SDR",
                    }),
                  }
                );
                if (!resp.ok) {
                  throw new Error(
                    `got error ${resp.status} for Widevine license response`
                  );
                }
                const data = await resp.json();
                const message = base64ToArrayBuffer(data.license);
                log(`Starting playback...`);
                callback(null, message);
              } catch (err) {
                callback(err);
              }
            },
          },
        },
      });
      break;
    default:
      throw new Error(`unexpected DRM scheme ${params.drmScheme}`);
  }
  player.on("canplay", () => {
    player.controls(true);
    player.play();
    log("Success!");
  });
}
