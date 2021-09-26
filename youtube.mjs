import { promises as fs } from "fs";
import process from "process";
import url from "url";

import { Command } from "commander";
import _ from "lodash";
import m3u8Parser from "m3u8-parser";
import fetch from "node-fetch";

async function download({
  videoId,
  "3psid": tpsid,
  sid,
  loginInfo,
  hsid,
  outdir,
}) {
  await fs.mkdir(outdir, { recursive: true });
  const htmlUrl = `https://www.youtube.com/watch?v=${videoId}`;
  console.log(`Fetching player HTML.`);
  const htmlResp = await fetch(htmlUrl, {
    headers: {
      Cookie: `__Secure-3PSID=${tpsid}`,
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Safari/605.1.15",
    },
  });
  if (!htmlResp.ok) {
    throw new Error(`got error ${htmlResp.status} for HTML response`);
  }
  const html = await htmlResp.text();
  await fs.writeFile(`${outdir}/watch.html`, html);
  const playerConfig = JSON.parse(
    html.match(
      /<body.*?<script.*?ytInitialPlayerResponse = (\{.*?\});.*?<\/script/
    )[1]
  );
  await fs.writeFile(
    `${outdir}/ytInitialPlayerResponse.json`,
    JSON.stringify(playerConfig, null, 2) + "\n"
  );
  const hlsFormat = _.maxBy(
    playerConfig.streamingData.hlsFormats.filter(
      ({ width, height }) => width && height
    ),
    ({ width, height }) => width * height
  );
  await fs.writeFile(
    `${outdir}/hlsFormat.json`,
    JSON.stringify(hlsFormat, null, 2) + "\n"
  );
  if (!_.isEqual(hlsFormat.drmFamilies, ["FAIRPLAY"])) {
    throw new Error(
      `got unexpected drmFamilies ${JSON.stringify(hlsFormat.drmFamilies)}`
    );
  }
  const fairplayCert = Buffer.from(
    playerConfig.playerConfig.fairPlayConfig.certificate,
    "base64"
  );
  await fs.writeFile(`${outdir}/fairplay.cert`, fairplayCert);
  console.log(`Fetching M3U8 manifest.`);
  const m3u8Resp = await fetch(hlsFormat.url);
  if (!m3u8Resp.ok) {
    throw new Error(`got error ${m3u8Resp.status} for M3U8 response`);
  }
  const m3u8 = await m3u8Resp.text();
  await fs.writeFile(`${outdir}/index.m3u8`, m3u8);
  const parser = new m3u8Parser.Parser();
  parser.push(m3u8);
  parser.end();
  const manifest = parser.manifest;
  await fs.writeFile(
    `${outdir}/m3u8manifest.json`,
    JSON.stringify(manifest, null, 2) + "\n"
  );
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
  console.log(`Fetching FPS key.`);
  const fpsKeyResp = await fetch(keyUrl, {
    method: "POST",
    headers: {
      Cookie: `SID=${sid}; LOGIN_INFO=${loginInfo}; HSID=${hsid}`,
    },
    body: "fixme",
  });
  if (!fpsKeyResp.ok) {
    throw new Error(`got error ${fpsKeyResp.status} for FPS key response`);
  }
  const fpsKeyRaw = await fpsKeyResp.text();
  await fs.writeFile(`${outdir}/fps.raw`, fpsKeyRaw);
  const fpsKeyLines = fpsKeyRaw.trim().split("\n");
  const fpsKey = fpsKeyLines[fpsKeyLines.length - 1];
  await fs.writeFile(`${outdir}/fps.key`, fpsKey + "\n");
  // for (let idx = 0; idx < manifest.segments.length; idx++) {
  //   const padded = String(idx).padStart(6, "0");
  //   const url = manifest.segments[idx].uri;
  //   console.log(`Fetching TS segment ${idx + 1} of ${manifest.segments.length}.`);
  //   const resp = await fetch(url);
  //   if (!resp.ok) {
  //     throw new Error(`got error ${resp.status} for TS response`);
  //   }
  //   const ts = await resp.arrayBuffer();
  //   await fs.writeFile(`${outdir}/seg${padded}.ts`, new Buffer(ts));
  // }
}

async function main() {
  const program = new Command();
  program.requiredOption("--video-id <id>", "video ID from URL");
  program.requiredOption("--3psid <cookie>", "value of __Secure-3PSID cookie");
  program.requiredOption("--sid <cookie>", "value of SID cookie");
  program.requiredOption("--login-info <cookie>", "value of LOGIN_INFO cookie");
  program.requiredOption("--hsid <cookie>", "value of HSID cookie");
  program.requiredOption("--outdir <dir>", "directory to save files");
  program.parse(process.argv);
  const opts = program.opts();
  await download(opts);
}

if (process.argv[1] === url.fileURLToPath(import.meta.url)) {
  main()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
