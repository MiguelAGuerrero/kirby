#!/usr/bin/env bash
# Downloads the BLS Average Price (AP) data files for the bls.ap adapter into data/raw/bls-ap/<YYYY-MM-DD>/.
#
# BLS refuses automated downloads unless the User-Agent names a contact (https://www.bls.gov/bls/pss.htm), so the
# address comes from KIRBY_BLS_CONTACT and is never written to the repo:
#   KIRBY_BLS_CONTACT=you@example.com bash scripts/fetch-bls.sh
set -euo pipefail
: "${KIRBY_BLS_CONTACT:?Set KIRBY_BLS_CONTACT to a contact email for the BLS User-Agent}"
cd "$(dirname "$0")/.."
out="data/raw/bls-ap/$(date -u +%Y-%m-%d)"
mkdir -p "$out"
ua="kirby-data-build/0.1 (open-source nutrition tool; contact: ${KIRBY_BLS_CONTACT})"
for f in ap.series ap.item ap.area ap.period ap.footnote ap.data.3.Food; do
  code=$(curl -sS -A "$ua" -o "$out/$f" -w "%{http_code}" -m 120 "https://download.bls.gov/pub/time.series/ap/$f")
  if [ "$code" != "200" ]; then echo "BLS $f: HTTP $code" >&2; exit 1; fi
  echo "$f: $(wc -c < "$out/$f") bytes"
done
( cd "$out" && sha256sum ap.* > SHA256SUMS )
echo "Saved to $out"
