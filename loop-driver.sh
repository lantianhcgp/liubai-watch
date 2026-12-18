#!/bin/bash
# 留白重写 loop 驱动器：反复调用 claude -p，每轮读 PROGRESS.md 续跑，直到完成哨兵出现。
CLAUDE="/c/Users/Administrator/.workbuddy/binaries/node/versions/22.23.4-6/claude"
WORKDIR="C:/Users/Administrator/liubai-rewrite"
cd "$WORKDIR" || exit 1

MODEL="agentrouter/deepseek-v4.1-flash"
LOG="$WORKDIR/loop-run.log"
SENTINEL="$WORKDIR/TASK_COMPLETE.sentinel"
STOP="$WORKDIR/STOP.sentinel"
MAX_ROUNDS=60
ROUND=0

echo "===== LOOP START $(date '+%F %T') model=$MODEL =====" >> "$LOG"

while [ $ROUND -lt $MAX_ROUNDS ]; do
  if [ -f "$SENTINEL" ]; then
    echo "===== TASK COMPLETE, loop stopping $(date '+%F %T') =====" >> "$LOG"
    break
  fi
  if [ -f "$STOP" ]; then
    echo "===== STOP requested, loop stopping $(date '+%F %T') =====" >> "$LOG"
    break
  fi
  ROUND=$((ROUND+1))
  echo "" >> "$LOG"
  echo "----- ROUND $ROUND START $(date '+%F %T') -----" >> "$LOG"

  timeout 900 "$CLAUDE" -p \
    --model "$MODEL" \
    --permission-mode "acceptEdits" \
    < "$WORKDIR/loop.prompt.txt" >> "$LOG" 2>&1

  RC=$?
  echo "----- ROUND $ROUND END $(date '+%F %T') rc=$RC -----" >> "$LOG"

  # CC 写完成哨兵：把 PROGRESS.md 里的 TASK_COMPLETE 行转成文件哨兵
  if grep -q "TASK_COMPLETE" "$WORKDIR/PROGRESS.md" 2>/dev/null && [ ! -f "$SENTINEL" ]; then
    echo "TASK_COMPLETE @ $(date '+%F %T')" > "$SENTINEL"
    echo "===== TASK COMPLETE detected in PROGRESS.md, stopping =====" >> "$LOG"
    break
  fi
done

if [ $ROUND -ge $MAX_ROUNDS ]; then
  echo "===== MAX ROUNDS ($MAX_ROUNDS) reached, loop stopping =====" >> "$LOG"
fi
echo "===== LOOP END $(date '+%F %T') =====" >> "$LOG"
