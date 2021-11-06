const process = require("process");
const readline = require("readline");

const fetch = require("node-fetch");

const params = require("../params.json");
const main = require("./core.js");

function hexToArrayBuffer(hex) {
  return new Uint8Array(hex.match(/[0-9a-f]/gi).map((h) => parseInt(h, 16)))
    .buffer;
}

async function getLine(prefix) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  });
  let line = await new Promise((resolve) => rl.on("line", resolve));
  rl.close();
  if (prefix) {
    if (!line.startsWith(prefix)) {
      throw new Error(
        `got line not starting with ${JSON.stringify(prefix)}: ${line}`
      );
    }
    line = line.slice(prefix.length);
  }
  return line;
}

main({
  callbacks: {
    fetch: fetch,
    log: (message) => console.error(`decryptonite: ${message}`),
    initStream: async (src, _opts) => {
      console.error(`decryptonite: Downloading initial media stream...`);
      const resp = await fetch(src);
      if (!resp.ok) {
        throw new Error(`got error ${resp.status} for media stream`);
      }
      const blob = await resp.blob();
      console.log(
        "initStream: " + Buffer.from(await blob.arrayBuffer()).toString("hex")
      );
      return {
        initData: hexToArrayBuffer(await getLine("initData: ")),
        initDataType: await getLine("initDataType: "),
      };
    },
    getLicenseRequest: async (opts) => {
      console.log("certificate: " + Buffer.from(opts.wv.cert).toString("hex"));
      return await getLine("licenseRequest: ");
    },
    returnLicenseResponse: (licenseResponse) => {
      console.log(
        "licenseResponse: " + Buffer.from(licenseResponse).toString("hex")
      );
    },
  },
  env: {
    drmScheme: "widevine",
    prefixSeconds: 1,
    system: "linux:chrome",
  },
  youtube: params,
});
