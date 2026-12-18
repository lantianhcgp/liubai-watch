#!/bin/bash
RUN_URL="https://api.github.com/repos/lantianhcgp/liubai-watch/actions/runs/50406862625"
LOG="ci-watch.log"
echo "===== CI WATCH START $(date '+%F %T') run#56 =====" >> "$LOG"
for i in $(seq 1 60); do
  RESP=$(curl -sS -m 25 "$RUN_URL" 2>/dev/null)
  STATUS=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status') or 'unknown')" 2>/dev/null)
  CONC=$(echo "$RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('conclusion') or '-')" 2>/dev/null)
  echo "$(date '+%F %T') status=$STATUS conclusion=$CONC" >> "$LOG"
  if [ "$STATUS" = "completed" ]; then
    echo "===== CI FINISHED $(date '+%F %T') conclusion=$CONC =====" >> "$LOG"
    break
  fi
  sleep 30
done
