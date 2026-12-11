#!/usr/bin/env bash
# Download the transcripts (subtitles) for each lecture URL listed in
# course/lecture-urls.txt, one URL per line, into course/transcripts/.
#
# Coursera serves lecture pages to enrolled learners only. Pass your own
# browser's cookies so yt-dlp can use your enrolment, e.g.:
#   BROWSER=chrome scripts/fetch_transcripts.sh      # or firefox, brave, ...
# Your cookies never leave your machine; this script only reads them locally.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LIST="$ROOT/course/lecture-urls.txt"
OUT="$ROOT/course/transcripts"
BROWSER="${BROWSER:-}"

if ! command -v yt-dlp >/dev/null 2>&1; then
  echo "yt-dlp not found." >&2
  exit 1
fi
if [ ! -f "$LIST" ]; then
  echo "Create $LIST with one lecture URL per line first." >&2
  exit 1
fi

auth=()
if [ -n "$BROWSER" ]; then
  auth=(--cookies-from-browser "$BROWSER")
fi

mkdir -p "$OUT"
while IFS= read -r url; do
  [ -z "$url" ] && continue
  case "$url" in \#*) continue ;; esac
  yt-dlp "${auth[@]}" --skip-download --write-subs --write-auto-subs \
    --sub-langs "en.*,en" --sub-format vtt --convert-subs srt \
    -o "$OUT/%(title)s [%(id)s].%(ext)s" "$url" || echo "FAILED: $url" >&2
done < "$LIST"

# Also convert any .vtt/.srt to plain text for easier reading
for f in "$OUT"/*.srt "$OUT"/*.vtt; do
  [ -e "$f" ] || continue
  txt="${f%.*}.txt"
  grep -vE '^(WEBVTT|[0-9]+$|[0-9:.,]+ --> |NOTE)' "$f" | sed 's/<[^>]*>//g' | awk 'NF && $0 != prev {print; prev=$0}' > "$txt"
done
echo "transcripts written to $OUT"
