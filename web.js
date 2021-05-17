"use strict";

const fields = {
  videoId: "input-video-id",
  threePsid: "input-3psid",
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
  const submitButton = document.getElementById("button-submit");
  submitButton.disabled = true;
  submitButton.innerText = "Running...";
  main()
    .then(() => {
      submitButton.innerText = "Success!";
    })
    .catch((err) => {
      console.error(err);
      submitButton.innerText = "Failed.";
    });
});

async function main() {
  //
}
