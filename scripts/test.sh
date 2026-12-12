#!/usr/bin/env bash
# Checks kg.mjs against the fictional example graph, including the cases
# that must fail. Run from anywhere: scripts/test.sh
set -u

HERE="$(cd "$(dirname "$0")" && pwd)"
GRAPH="$(dirname "$HERE")"
KG="node $HERE/kg.mjs"
TAX="--taxonomy $GRAPH/examples/taxonomy"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
check() { # check <description> <expected exit> <command...>
  local desc="$1" want="$2"; shift 2
  local out; out="$("$@" 2>&1)"; local got=$?
  if [ "$got" -eq "$want" ]; then pass=$((pass + 1)); else
    fail=$((fail + 1)); echo "FAIL: $desc (exit $got, wanted $want)"; echo "$out" | sed 's/^/      /'
  fi
  LAST="$out"
}
fresh() { rm -rf "$WORK/n"; cp -r "$GRAPH/examples/nodes" "$WORK/n"; }
contains() { # contains <description> <text>
  if grep -qF -- "$2" <<<"$LAST"; then pass=$((pass + 1)); else
    fail=$((fail + 1)); echo "FAIL: $1 (output lacks: $2)"; echo "$LAST" | sed 's/^/      /'
  fi
}
lacks() {
  if grep -qF -- "$2" <<<"$LAST"; then
    fail=$((fail + 1)); echo "FAIL: $1 (output has: $2)"; echo "$LAST" | sed 's/^/      /'
  else pass=$((pass + 1)); fi
}

fresh
check "example graph validates" 0 $KG validate --dir "$WORK/n" $TAX

check "query returns agreed bullets" 0 $KG query --dir "$WORK/n" $TAX --competency analytical-thinking
contains "query finds the matching bullet" "bullet-example-analyzed-feedback"
check "query hides drafts by default" 0 $KG query --dir "$WORK/n" $TAX
lacks "draft bullet is not returned" "bullet-example-weekly-review"
check "query --all shows drafts" 0 $KG query --dir "$WORK/n" $TAX --all
contains "draft bullet is returned with --all" "bullet-example-weekly-review"

check "build writes a graph" 0 $KG build --dir "$WORK/n" $TAX --out "$WORK/graph.json"
edges="$(grep -c '"type": "\(during\|part_of\|uses\|evidences\)"' "$WORK/graph.json")"
if [ "$edges" -gt 10 ]; then pass=$((pass + 1)); else fail=$((fail + 1)); echo "FAIL: build wrote $edges edges"; fi

fresh
sed -i 's/cutting average call time 51%/cutting average call time 80%/' "$WORK/n/bullets/bullet-example-rewrote-scripts.md"
check "editing agreed text is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message says to agree again" "agree to it again"

fresh
sed -i 's/^competencies: \[analytical-thinking\]/competencies: [made-up-competency]/' "$WORK/n/bullets/bullet-example-analyzed-feedback.md"
check "unknown competency is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message names the tag" 'unknown competency "made-up-competency"'

fresh
sed -i 's/^skills: \[data-analysis\]/skills: [invented-skill]/' "$WORK/n/bullets/bullet-example-analyzed-feedback.md"
check "unknown skill is caught" 1 $KG validate --dir "$WORK/n" $TAX

fresh
sed -i 's/^metrics: \["12 months"\]/metrics: ["13 months"]/' "$WORK/n/bullets/bullet-example-analyzed-feedback.md"
check "metric missing from text is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message names the metric" 'metric "13 months"'

fresh
sed -i 's/^status: agreed/status: captured/' "$WORK/n/stories/story-example-script-rewrite.md"
check "agreed bullet under unagreed story is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message names the story" "is not agreed"

fresh
check "drafted bullet cannot be agreed under an unagreed story" 1 \
  bash -c "sed -i 's/^status: agreed/status: captured/' '$WORK/n/stories/story-example-script-rewrite.md'; $KG agree bullet-example-weekly-review --dir '$WORK/n' $TAX"

fresh
check "drafted bullet can be agreed once its story is agreed" 0 $KG agree bullet-example-weekly-review --dir "$WORK/n" $TAX --date 2026-12-12
check "graph still validates after agreeing" 0 $KG validate --dir "$WORK/n" $TAX

fresh
sed -i 's/^text: "Analyzed/text: "Looked at/' "$WORK/n/bullets/bullet-example-analyzed-feedback.md"
check "text that does not start with the verb is caught" 1 $KG validate --dir "$WORK/n" $TAX

fresh
check "export runs" 0 $KG export --dir "$WORK/n" $TAX
contains "export includes agreed bullets" "bullet-example-rewrote-scripts"
contains "export includes the agreed person" "Alex Example"
contains "export lists unagreed nodes by id" "bullet-example-weekly-review"
lacks "export never includes unagreed wording" "Piloted a weekly feedback review"

fresh
sed -i 's/^status: agreed/status: captured/' "$WORK/n/person/person-alex-example.md"
check "export still works without an agreed person" 0 $KG export --dir "$WORK/n" $TAX
contains "person is null when not agreed" '"person": null'

fresh
cat > "$WORK/cv.md" <<'DOC'
# Alex Example
alex@example.com

## Experience
### Support Analyst, Example Corp, 2021-03 to 2023-08
- Rewrote the phone support scripts, cutting average call time 51% in six months.
- Analyzed 12 months of customer feedback to find the phrases that made support calls run long.

<!-- fit report
- Piloted a weekly feedback review with the support leads.
-->
DOC
check "verify accepts a document of agreed bullets" 0 $KG verify "$WORK/cv.md" --dir "$WORK/n" $TAX

sed 's/cutting average call time 51%/cutting call time 51%/' "$WORK/cv.md" > "$WORK/reworded.md"
check "verify rejects a reworded bullet" 1 $KG verify "$WORK/reworded.md" --dir "$WORK/n" $TAX
contains "message says the text is not an agreed bullet" "not the exact text of an agreed bullet"

{ cat "$WORK/cv.md"; echo '- Piloted a weekly feedback review with the support leads.'; } > "$WORK/draft.md"
check "verify rejects a bullet that is not agreed" 1 $KG verify "$WORK/draft.md" --dir "$WORK/n" $TAX

{ cat "$WORK/cv.md"; echo 'I cut call times by 90 percent across the whole support organization last year.'; } > "$WORK/invented.md"
check "verify rejects an invented figure in prose" 1 $KG verify "$WORK/invented.md" --dir "$WORK/n" $TAX
contains "message names the figure" 'figure "90"'

echo 'The posting asks for candidates who have handled 90 queues at once in a busy team.' > "$WORK/posting.md"
check "verify accepts a figure that is in the posting" 0 $KG verify "$WORK/invented.md" --dir "$WORK/n" $TAX --posting "$WORK/posting.md"

{ cat "$WORK/cv.md"; echo 'Over six months I brought average call time down 51% by rewriting every phone script.'; } > "$WORK/known.md"
check "verify accepts a figure that is in agreed content" 0 $KG verify "$WORK/known.md" --dir "$WORK/n" $TAX

fresh
sed -i 's/^email: .*/email: not-an-email/' "$WORK/n/person/person-alex-example.md"
check "bad email is caught" 1 $KG validate --dir "$WORK/n" $TAX

fresh
cp "$WORK/n/person/person-alex-example.md" "$WORK/n/person/person-second.md"
sed -i 's/^id: .*/id: person-second/' "$WORK/n/person/person-second.md"
check "a second person node is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message says only one person" "only one person node"

fresh
check "export includes live statements and credentials" 0 $KG export --dir "$WORK/n" $TAX
contains "export has the availability statement" "I can start on 2027-02-01"
contains "export has a credential line" '"line": "Customer Support Professional Certificate, Example Institute, 2022-06"'
contains "export marks signature bullets" '"signature": "yes"'

fresh
sed -i 's/^valid_until: .*/valid_until: 2000-01-01/' "$WORK/n/statements/statement-example-availability.md"
$KG agree statement-example-availability --dir "$WORK/n" $TAX >/dev/null
check "an expired statement warns but validates" 0 $KG validate --dir "$WORK/n" $TAX
contains "warning says it expired" "expired on 2000-01-01"
check "export drops the expired statement" 0 $KG export --dir "$WORK/n" $TAX
lacks "expired statement text is not exported" "I can start on 2027-02-01"

fresh
sed -i 's/^signature: yes/signature: maybe/' "$WORK/n/bullets/bullet-example-rewrote-scripts.md"
check "bad signature value is caught" 1 $KG validate --dir "$WORK/n" $TAX
contains "message lists the allowed values" "signature must be one of yes, no"

fresh
printf '\nSome body text.\n' >> "$WORK/n/statements/statement-example-connection.md"
check "a statement with a body is caught" 1 $KG validate --dir "$WORK/n" $TAX

fresh
sed -i 's/^date: 2022-06/date: June 2022/' "$WORK/n/credentials/credential-example-certificate.md"
check "a malformed credential date is caught" 1 $KG validate --dir "$WORK/n" $TAX

fresh
cat > "$WORK/cv2.md" <<'DOC'
# Alex Example
Springfield · alex@example.com · 555-0100 · linkedin.com/in/alex-example

## Summary
Support analyst who finds out why customers are confused and fixes the
cause.

## Core competencies
Analytical Thinking · Fostering Innovation · Developing Others

## Experience
### Support Analyst, Example Corp (2021-03 – 2023-08)
- Rewrote the phone support scripts, cutting average call time 51% in six months.

## Credentials
- Customer Support Professional Certificate, Example Institute, 2022-06
- Spanish, Professional working proficiency
DOC
check "verify --no-prose accepts a clean CV" 0 $KG verify "$WORK/cv2.md" --no-prose --dir "$WORK/n" $TAX

{ cat "$WORK/cv2.md"; echo "I can start on 2027-02-01, with four weeks' notice at my current job."; } > "$WORK/cv3.md"
check "verify accepts a live agreed statement as a line" 0 $KG verify "$WORK/cv3.md" --no-prose --dir "$WORK/n" $TAX

{ cat "$WORK/cv2.md"; echo 'I am a dedicated leader who consistently delivers outstanding results for every team.'; } > "$WORK/cv4.md"
check "verify --no-prose rejects unagreed prose" 1 $KG verify "$WORK/cv4.md" --no-prose --dir "$WORK/n" $TAX
contains "message says prose is not allowed" "prose is not allowed"
check "verify without --no-prose lets figure-free prose pass" 0 $KG verify "$WORK/cv4.md" --dir "$WORK/n" $TAX

sed 's/Example Institute, 2022-06/Example Institute, 2021-06/' "$WORK/cv2.md" > "$WORK/cv5.md"
check "verify rejects an altered credential line" 1 $KG verify "$WORK/cv5.md" --dir "$WORK/n" $TAX
contains "message names bullet or credential" "agreed bullet or credential"

# A summary written for one resume must be agreed for that resume.
mksum() { # mksum <out> <summary text>
  awk -v t="$2" '/^## Summary/{print; print t; skip=1; next} /^## /{skip=0} !skip' "$WORK/cv2.md" > "$1"
}
mksum "$WORK/s1.md" "Support analyst who finds out why customers are confused, with scripts that cut call time."
check "verify rejects a per-resume summary nobody agreed" 1 $KG verify "$WORK/s1.md" --no-prose --dir "$WORK/n" $TAX
contains "message says the summary is not agreed" "not agreed for this document"
check "agree-summary records agreement" 0 $KG agree-summary "$WORK/s1.md" --date 2026-12-12
check "verify accepts a per-resume summary once agreed" 0 $KG verify "$WORK/s1.md" --no-prose --dir "$WORK/n" $TAX
sed 's/call time\./call time and costs./' "$WORK/s1.md" > "$WORK/s2.md"
check "verify rejects a summary edited after agreement" 1 $KG verify "$WORK/s2.md" --no-prose --dir "$WORK/n" $TAX
contains "message says the summary changed" "changed since the user agreed it"
mksum "$WORK/s3.md" "Support analyst whose scripts cut my team's call time."
$KG agree-summary "$WORK/s3.md" >/dev/null
check "verify rejects an agreed summary with a personal pronoun" 1 $KG verify "$WORK/s3.md" --no-prose --dir "$WORK/n" $TAX
contains "message names the pronoun" "personal pronoun"
mksum "$WORK/s4.md" "Support analyst whose scripts cut call time by 80% across the whole team."
$KG agree-summary "$WORK/s4.md" >/dev/null
check "verify rejects an agreed summary with an invented figure" 1 $KG verify "$WORK/s4.md" --no-prose --dir "$WORK/n" $TAX
contains "message names the figure" 'figure "80%"'
echo "Cut call time by 80% for the whole queue." > "$WORK/posting80.md"
check "verify accepts that figure when the posting has it" 0 $KG verify "$WORK/s4.md" --no-prose --dir "$WORK/n" $TAX --posting "$WORK/posting80.md"
printf '# Alex Example\n\n## Experience\n' > "$WORK/s5.md"
check "agree-summary refuses a document with no summary" 1 $KG agree-summary "$WORK/s5.md"

cp -r "$GRAPH/examples/taxonomy" "$WORK/tax"
check "skill-add adds a skill" 0 $KG skill-add python --name Python --category research --aliases "py, python3" --taxonomy "$WORK/tax"
if node -e "const d=JSON.parse(require('fs').readFileSync('$WORK/tax/skills.json','utf8')); process.exit(d.skills.some(s=>s.id==='python'&&s.aliases.length===2)?0:1)"; then pass=$((pass + 1)); else fail=$((fail + 1)); echo "FAIL: skills.json lacks the new skill"; fi
check "skill-add refuses a duplicate" 1 $KG skill-add python --name Python --category research --taxonomy "$WORK/tax"
check "skill-add refuses an unknown category" 1 $KG skill-add rust --name Rust --category nonsense --taxonomy "$WORK/tax"
check "skill-add refuses a bad id" 1 $KG skill-add "Bad Id" --name Bad --category research --taxonomy "$WORK/tax"

echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
