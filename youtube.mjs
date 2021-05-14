import process from "process";
import url from "url";

import { Command } from "commander";

async function download({ videoId }) {
  //
}

async function main() {
  const program = new Command();
  program.requiredOption("--video-id <id>", "video ID from URL");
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
