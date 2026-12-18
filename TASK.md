# 任务：留白（liubai-watch）按批准 V3 设计基线进行开发层全面重写

你是本次重写任务的负责人。请用 loop 模式持续推进，直到验收门禁全部通过为止。

## 0. 铁律（最高优先级）

1. **凭据红线**：任何 token / 密码 / cookie / SSH 私钥 / 证书 / 真实用户正文，一律不得写入代码、文档、commit、日志或任何仓库文件。拿不准就不写。
2. **一次性做对，不要半成品反复迭代**。每轮改动都要可验证、有意义。
3. **实验性改动隔离**在独立目录 + 独立分支，不要污染主工作分支。
4. **不要伪造成功**：构建、测试、验收没真跑过就不能勾选通过，不能合成假的回调结果。

## 1. 项目与环境

- 项目：留白 liubai-watch，HarmonyOS Lite Wearable（FIT3）原生记录与阅读应用。
- GitHub：`https://github.com/lantianhcgp/liubai-watch`，当前检出的分支 `feat/liubai-v1`。
- 本地工作目录（就是你当前所在目录）：`C:/Users/Administrator/liubai-rewrite`。所有开发在此进行。
- Git Bash / MSYS；原生 git 用 `C:/...` 正斜杠路径，不用 `/c/...`。
- GitHub 为唯一工作区，独立文件单独 commit 直推分支，默认不开 PR。
- 无 gh CLI；如需 GitHub API 用 Python urllib 直连。凭据在运行时从 Git 凭据管理器取，绝不写入任何文件。
- ★ 工具链不阻塞（用户 2026-12-18 指示）：构建走 GitHub Actions CI（`.github/workflows/build.yml`，CLT 6.1.1.280，实测成功），本机无需装 SDK。详见 `docs/TOOLCHAIN-CI.md` 与 starter 工作流文档 `docs/STARTER-README.md`、`docs/SKILL-*.md`。不要再把「本机无 ohpm/hvigorw/hdc」登记为工具链阻塞。
- push 授权已由用户于 2026-12-19 07:02 明确给出（"授权吧"），且用户 07:05 明确"构建/推送没必要让我来授权"：本任务后续**每轮 commit 后自动 `git push origin feat/liubai-v1`**，无需再逐次询问。凭据从 Git 凭据管理器运行时读取，绝不写入文件。push 后立即核对 GitHub Actions build.yml 是否仍绿、artifact 是否产出，把结论写入 PROGRESS.md。若 push 失败（凭据失效/冲突）如实记录为阻塞，不要伪造结果，也不要把 token 写进任何文件。

## 2. 设计基线（唯一权威，不可自行改设计）

设计稿原件已丢失，以下两份文档是留存的权威设计基线，必须严格对齐，不得自行发挥：

- `docs/ui-restoration.md` —— 批准 V3 原生 UI 还原（视觉与交互基线）
- `docs/acceptance.md` —— 留白 V3 原生实现逐项验收门禁（唯一基线 = approved-v3，8 项 manifest 哈希已核对通过）

基线要点（详见上述文件，以文件为准）：
- 视觉基线 = 最终 approved-v3，原生 UI 最终提交 `359bd3df0109c9bcc1100ed2eff49333c95fdc43`。
- 7 个页面；bundle `com.hcbiu.liubai`；版本 0.1.0 / code 1。
- 首页品牌与"写一条"用批准稿的字体/图标 PNG 直接渲染（Lite 缺 font-weight/letter-spacing）。
- 三点、书本、日历、置顶、工具、删除、换行用确切图形，不用文字符号冒充。
- 列表/菜单：原生分割线节点、正确字号与间距、选中/禁用状态、底栏中线与内外圆角。
- 阅读：全文而非摘要、三档字号、原稿行距与短标题层级、正文锚点与进度。
- 编辑：默认收起键盘、正文优先；选中空行保留光标高度，未选段落空行按 V3 收缩。
- 保留原 CrabKeyboard 图集、键位逻辑与 flash 词库：横滑、中文候选、类型切换、空格、删除、换行、光标、应用内剪切板。
- 保存失败时保留编辑快照与旧持久正文；继续编辑/重试走真实 store 回调，不合成成功。
- 视觉验收窗口：412×484 方屏、454×454 圆屏、390×390 圆屏、336×480 窄方屏；每窗口完整状态集 26 项。
- 最终是否通过以 `final-matrix/verified.json` 与 `evidence-manifest.json` 为准，不能仅凭截图数量或首帧。

## 3. 本次重写目标（开发层面）

在保留上述设计基线的前提下，对实现层做**全面重写**，重点：

1. **架构与代码质量**：梳理并重构 MainAbility 下的公共模块（keyboard / layout / reader / session / store / store-page / list-page / shell / i18n），消除重复与脆弱逻辑，模块职责清晰。
2. **健壮性**：按 acceptance.md 的"负向与压力"逐项落实——连点只提交一次、I/O 失败与重试、进程中断恢复、磁盘满、3072 UTF8 预算、UTF8/emoji/组合符号、大量记录分页、计时器回调停止、device 失败不硬编码兜底。
3. **真实构建**：确保 `scripts/build.sh` 能产出真实 .app；每页 JS 严格 < 49152B；图片解码在预算内；registered pages 与资源校验通过。
4. **测试**：维护并跑通 `tests/` 下的 node 回归（editor / keyboard / layout / list-menu / reader / store / store-performance / pages 等），输出 `test-logs/results.json`。
5. **验收对照**：逐项核 `docs/acceptance.md`，未真实验证的项不得勾选；把可自动化的断言补进测试。

## 4. Loop 工作方式

- 这是长周期任务：按 loop 模式持续推进——每轮聚焦一个可交付、可验证的小目标，做完验证、commit，再进入下一轮。
- 每轮开始先说明本轮目标，结束说明已验证结果与剩余项。
- 遇到真机/AGC 签名等本机无法完成的项（如 approved-v3 的 p7b 未取得、AGC 401），明确记为阻塞并继续推进其它可做的部分，不要卡死、不要伪造。
- 设计稿原图缺失时，以 docs/ui-restoration.md + acceptance.md 为唯一依据；如需更细节的像素级对照，记录为待用户提供设计稿的阻塞项。

## 5. 开始

先通读 docs/ui-restoration.md、docs/acceptance.md 和源码结构，给出重写计划，然后按计划逐项实现、验证、commit，循环推进。
