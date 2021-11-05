#!/usr/bin/env bash

set -euo pipefail

paths=(
    /opt/google/chrome/WidevineCdm/_platform_specific/linux_x64/libwidevinecdm.so
    /usr/lib/chromium/WidevineCdm/_platform_specific/linux_x64/libwidevinecdm.so
)

for path in "${paths[@]}"; do
    if [[ -f "${path}" ]]; then
        cp "${path}" libwidevinecdm.so
        exit
    fi
done

echo >&2 "couldn't find libwidevinecdm.so installed anywhere"
exit 1
