#!/usr/bin/env bash
# Checks kg.mjs against the fictional example graph, including the cases
# that must fail. Run from anywhere: graph/scripts/test.sh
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

echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
