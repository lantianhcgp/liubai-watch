# 留白重写 - Loop 后台任务说明

本目录运行一个 Claude Code 后台 loop 任务：用 agentrouter/deepseek-v4.1-flash 模型，按批准 V3 设计基线对 liubai-watch 做开发层全面重写。

## 关键文件

- `TASK.md` —— 任务定义、铁律、设计基线、重写目标
- `docs/ui-restoration.md` —— 批准 V3 视觉/交互基线（唯一设计依据）
- `docs/acceptance.md` —— 逐项验收门禁
- `loop.prompt.txt` —— 每轮注入的 prompt
- `PROGRESS.md` —— 实时进度（CC 每轮更新，看这个文件了解进展）
- `loop-driver.sh` —— loop 驱动器
- `loop-run.log` —— 运行日志（每轮的完整输出）
- `TASK_COMPLETE.sentinel` —— 完成哨兵：出现即表示任务完成，loop 自动停止

## 如何查看进度

```
tail -50 C:/Users/Administrator/liubai-rewrite/PROGRESS.md
tail -80 C:/Users/Administrator/liubai-rewrite/loop-run.log
```

## 如何停止

找到后台任务并停止；或创建 `STOP.sentinel` 文件，下一轮开始前会自动停止。

## 如何重启

重新运行 loop-driver.sh（会接着 PROGRESS.md 继续，不重复已完成阶段）。
