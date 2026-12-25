#!/usr/bin/env bash
# Kullanım: bash bin/paketle.sh [hedef.zip] — son commit'ten hostinge yüklenecek paketi üretir.
set -euo pipefail
cd "$(dirname "$0")/.."
hedef=$(realpath -m "${1:-yakinlik-rehberi.zip}")
gecici=$(mktemp -d)
trap 'rm -rf "$gecici"' EXIT
git archive HEAD . | tar x -C "$gecici"
rm -rf "$gecici/tests" "$gecici/docs"
head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$gecici/kurulum-anahtari.txt"
rm -f "$hedef"
(cd "$gecici" && zip -qr "$hedef" .)
echo "Paket: $hedef"
echo "Kurulum anahtarı: $(cat "$gecici/kurulum-anahtari.txt")"
