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

const videoElt = document.getElementById("video");

async function proxyFetch(url, opts) {
  return await fetch("/proxy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, opts }),
  });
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
  const drmScheme = params.drmScheme;
  delete params.drmScheme;
  const submitButton = document.getElementById("button-submit");
  submitButton.disabled = true;
  submitButton.innerText = "Running...";
  const log = (text) => {
    submitButton.innerText = text;
  };
  let keySession;
  main({
    callbacks: {
      fetch: proxyFetch,
      log: log,
      initStream: async (src, opts) => {
        if (opts.useProxy) {
          src = `${document.location.origin}/proxy?url=${encodeURIComponent(
            src
          )}`;
        }
        log(`Initializing video element...`);
        videoElt.src = src;
        log(`Waiting for encryption to be detected...`);
        const encryptedEvent = await new Promise((resolve, reject) => {
          try {
            videoElt.addEventListener(
              drmScheme === "fairplay" ? "webkitneedkey" : "encrypted",
              resolve
            );
          } catch (err) {
            reject(err);
          }
        });
        return {
          initData: encryptedEvent.initData,
          initDataType: encryptedEvent.initDataType,
        };
      },
      getLicenseRequest: async (opts) => {
        switch (drmScheme) {
          case "fairplay":
            log(`Creating MediaKeys instance...`);
            videoElt.webkitSetMediaKeys(
              new WebKitMediaKeys("com.apple.fps.1_0")
            );
            log(`Creating MediaKeys session...`);
            keySession = videoElt.webkitKeys.createSession(
              "video/mp4",
              opts.fps.sessionData
            );
            keySession.contentId = opts.fps.contentId;
            log(`Waiting for license request...`);
            return await new Promise((resolve) => {
              keySession.addEventListener("webkitkeymessage", (event) => {
                resolve(event.message);
              });
            });
          case "widevine":
            log(`Requesting key system access...`);
            const keySystemAccess = await navigator.requestMediaKeySystemAccess(
              "com.widevine.alpha",
              [
                {
                  initDataTypes: ["cenc", "webm"],
                  audioCapabilities: [],
                  videoCapabilities: [
                    {
                      contentType: opts.wv.mimeType,
                      robustness: "SW_SECURE_CRYPTO",
                    },
                  ],
                },
              ]
            );
            log(`Creating MediaKeys instance...`);
            const mediaKeys = await keySystemAccess.createMediaKeys();
            mediaKeys.setServerCertificate(opts.wv.cert);
            videoElt.setMediaKeys(mediaKeys);
            log(`Creating MediaKeys session...`);
            keySession = mediaKeys.createSession();
            log(`Generating license request...`);
            await keySession.generateRequest(
              opts.wv.initDataType,
              opts.wv.initData
            );
            log(`Waiting for license request...`);
            return await new Promise((resolve) => {
              keySession.addEventListener("message", (event) => {
                if (event.messageType === "license-request") {
                  console.log(event.message);
                  resolve(event.message);
                }
              });
            });
        }
      },
      returnLicenseResponse: (licenseResponse) => {
        console.log(licenseResponse);
        keySession.update(new Uint8Array(licenseResponse));
        videoElt.play();
        videoElt.setAttribute("controls", "controls");
        log(`Success!`);
      },
    },
    env: {
      drmScheme: drmScheme,
      system: getPlatform() + `:` + getBrowser(),
    },
    youtube: params,
  }).catch((err) => {
    console.error(err);
    submitButton.innerText += " failed.";
  });
});
