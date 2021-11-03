import process from "process";
import querystring from "querystring";

import _ from "lodash";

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

const obfuscated_fB = {
  RP: function (a, b) {
    a.splice(0, b);
  },
  Td: function (a) {
    a.reverse();
  },
  kq: function (a, b) {
    var c = a[0];
    a[0] = a[b % a.length];
    a[b % a.length] = c;
  },
};

const obfuscated_bla = function (a) {
  a = a.split("");
  obfuscated_fB.kq(a, 35);
  obfuscated_fB.RP(a, 2);
  obfuscated_fB.kq(a, 46);
  obfuscated_fB.Td(a, 6);
  return a.join("");
};

const obfuscated_ty = function (a) {
  var b, d, c, sy;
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

let rawQueryString = process.argv[2];
if (rawQueryString.startsWith('"')) {
  rawQueryString = JSON.parse(rawQueryString);
}

const signatureCipher = parseQueryString(rawQueryString);

const INNERTUBE_CLIENT_VERSION = "2.20211102.01.00";

const clientPlayerNonce = obfuscated_uy();

const scUrl = new URL(signatureCipher.url);
const streamProvidedParams = parseQueryString(scUrl.search);

const streamBaseParams = {
  ...streamProvidedParams,
  alr: "yes",
  cpn: clientPlayerNonce,
  cver: INNERTUBE_CLIENT_VERSION,
  [signatureCipher.sp]: obfuscated_bla(signatureCipher.s),
};
delete streamBaseParams.beids;
delete streamBaseParams.s;
delete streamBaseParams.sp;
delete streamBaseParams.url;

const frameParams = { ...streamBaseParams };
const frameBaseUrl = scUrl.origin + scUrl.pathname;
const frameUrl = frameBaseUrl + "?" + formatQueryString(frameParams);

console.log();
console.log(frameUrl);
