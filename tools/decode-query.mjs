import process from "process";
import querystring from "querystring";

import _ from "lodash";

const params = process.argv[2];

console.log(
  JSON.stringify(
    _(querystring.decode(params)).toPairs().sortBy(0).fromPairs().value(),
    null,
    2
  )
);
