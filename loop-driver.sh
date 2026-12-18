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

echo "===== LOOP RESUME $(date '+%F %T') model=$MODEL mode=bypassPermissions =====" >> "$LOG"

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
    --permission-mode "bypassPermissions" \
    < "$WORKDIR/loop.prompt.txt" >> "$LOG" 2>&1

  RC=$?
  echo "----- ROUND $ROUND END $(date '+%F %T') rc=$RC -----" >> "$LOG"

  # 兜底提交：每轮结束固化成果，防止意外中断(蓝屏/断电)丢失未提交改动
  git add -A >> "$LOG" 2>&1
  git -c user.name="WorkBuddy" -c user.email="workbuddy@local" commit -m "loop round $ROUND: auto checkpoint" >> "$LOG" 2>&1
  echo "----- CHECKPOINT $ROUND $(date '+%F %T') -----" >> "$LOG"

  # 自动推送(用户 2026-12-19 授权，不必逐次询问)：兜底保证每轮成果同步远端并触发 CI
  # git 不读 HTTP_PROXY 环境变量，且本机直连 TLS 不稳，显式走 Clash 7897 代理；失败则重试一次
  timeout 90 git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 push origin feat/liubai-v1 >> "$LOG" 2>&1
  PRC=$?
  if [ $PRC -ne 0 ]; then
    sleep 5
    timeout 90 git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 push origin feat/liubai-v1 >> "$LOG" 2>&1
    PRC=$?
  fi
  echo "----- PUSH $ROUND rc=$PRC $(date '+%F %T') -----" >> "$LOG"

  # CC 写完成哨兵：把 PROGRESS.md 里的 TASK_COMPLETE 行转成文件哨兵
  if grep -q "TASK_COMPLETE" "$WORKDIR/PROGRESS.md" 2>/dev/null && [ ! -f "$SENTINEL" ]; then
    echo "TASK_COMPLETE @ $(date '+%F %T')" > "$SENTINEL"
    echo "===== TASK COMPLETE detected in PROGRESS.md, stopping =====" >> "$LOG"
    break
  fi

  # 轮间冷却：本机 5.5GB 内存 + HDD，避免连续多轮叠加内存/IO 峰值
  sleep 20
done

if [ $ROUND -ge $MAX_ROUNDS ]; then
  echo "===== MAX ROUNDS ($MAX_ROUNDS) reached, loop stopping =====" >> "$LOG"
fi
echo "===== LOOP END $(date '+%F %T') =====" >> "$LOG"
