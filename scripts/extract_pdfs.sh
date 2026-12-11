#!/usr/bin/env bash
# Extract text from every PDF in course/pdfs/ into course/pdfs/text/<name>.txt
# Requires poppler (pdftotext). Install with: nix-shell -p poppler_utils  (NixOS)
#                                              or: sudo apt install poppler-utils
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/course/pdfs"
OUT="$SRC/text"

if ! command -v pdftotext >/dev/null 2>&1; then
  echo "pdftotext not found. Install poppler-utils first." >&2
  exit 1
fi

mkdir -p "$OUT"
shopt -s nullglob
count=0
for pdf in "$SRC"/*.pdf; do
  name="$(basename "$pdf" .pdf)"
  pdftotext -layout "$pdf" "$OUT/$name.txt"
  echo "extracted: $name ($(wc -l < "$OUT/$name.txt") lines)"
  count=$((count + 1))
done
echo "done: $count PDF(s) -> $OUT"
