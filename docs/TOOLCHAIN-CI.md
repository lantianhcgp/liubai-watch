# 留白（liubai-watch）工具链与 CI 说明 —— 工具链阻塞已解除

> 用户明确指出：GitHub 上有专门的 HarmonyOS Lite Wearable 固定工作流仓库 `lantianhcgp/lite-watch-starter`，
> 里面就有本项目需要的构建/签名/预览能力。**本文件是给执行重写任务的 Agent 看的，读完请据此更新 PROGRESS.md 的工具链阻塞项。**

## 一、结论先行：此前登记的「工具链阻塞」是错误判断

- 之前 PROGRESS.md 反复写「`ohpm/hvigorw/hdc` 不在 PATH、无 SDK、无法构建」——这是**只看了本机**得出的结论。
- 实际情况：**构建从来都在 GitHub Actions 云端完成，不需要本机装 SDK**，而且 `liubai-watch` 的 CI 一直在成功运行：
  - `.github/workflows/build.yml`：`push` / `workflow_dispatch` 触发，`ubuntu-latest`，`ErBWs/setup-ohos@v2` 安装 **CLT 6.1.1.280**（与工程 modelVersion / faMode 匹配），跑 `bash scripts/build.sh`，产出 `build/outputs/default/*.app`，上传 artifact `liubai-unsigned-<run_number>`。
  - 实测最近多次运行成功（如 run #55 success，分支 `fix/acceptance-stage10`）。
- 本机**不需要** `ohpm` / `hvigorw` / `hdc`；`scripts/build.sh` 里对它们的检查是给 CI 环境用的，本机跑不通属正常，不算阻塞。
- **凭据可用**：本机 Git Credential Manager 里存有 GitHub token（`git credential fill` 返回 `x-access-token` + token），`git push` / GitHub API 可用。此前「无凭据、不要 push」的判断同样已过时（但见第四节红线）。

## 二、starter 工作流里可直接复用的能力（文档已拉到本仓库 docs/）

`lantianhcgp/lite-watch-starter` 描述即「Agent-ready 的 Lite Wearable apps + 一键构建签名流水线」，README 明确写给 Agent。已拉取到本工作目录：

| 文件 | 内容 |
|---|---|
| `docs/STARTER-README.md` | 全流程手册：CI 触发、产物下载、校验、报错码闭环、人类仅两个介入点 |
| `docs/SKILL-harmonyos-watch-ci.md` | CI 构建/签名/交付全攻略、FIT3 已验证 config profile、清洗脚本用法 |
| `docs/SKILL-huawei-lite-watch-development.md` | Lite Wearable 开发硬约束（Lite ES6、CSS 限制、单页 ≤48KB、512KB heap 等） |
| `docs/SKILL-hw-agc-cert.md` | AGC 调试证书申请自动化（半自动） |
| `docs/REF-install-error-codes.md` / `docs/REF-build-install-errors.md` | 装表错误码 23/27/28/30/40/47/82 全表与实战排查 |
| `docs/STARTER-sim-preview.yml` | 官方模拟器预览 workflow（macOS runner + 官方引擎 + hmlwsim 双道渲染） |
| `scripts/clean_config_in_app.py` | config.json 五类清洗（已从 starter 拉取；注意本仓 `verify-app.py --sanitize` 已内建同类清洗，勿重复冲突） |

### 与 liubai 现状对齐（重要差异，勿照抄）

- starter 的构建链是双工程 matrix（elcton 根 + clan 子目录）+ 签名 + sim-preview；**liubai 是单工程**，CI 目前只做「编译 + verify + 上传未签名 .app」，没有签名和 sim-preview。
- liubai 的 `scripts/build.sh` 用 `buildMode=release`，`verify-app.py --sanitize` 已做 config 清洗（剥离 `appEnvironments`、compileSdk 字段、`deviceConfig.default`、`module.package` 默认值、BOM），并断言 bundle `com.hcbiu.liubai`、版本 `1/0.1.0`、7 页编译产物每页 ≤49152B。**不要直接套用 starter 的 `clean_config_in_app.py` 覆盖这套断言**，除非确认两者规则一致。
- 若要给 liubai 加签名：把 starter 的 `tools/sign/sign-app-to-hap.js` + `certs/app.p7b` 那套搬过来，注意 `FORCE_P7B_BUNDLE=1` 会改 config 包名为证书包名，需与 `verify-app.py` 的 `com.hcbiu.liubai` 断言协调（见 starter README 决策 3）。
- 若要加官方模拟器预览：参考 `docs/STARTER-sim-preview.yml`，但它依赖私有仓 `deveco-sim-ci` 的只读 deploy key（Secret `SIM_CI_SSH_KEY`）；liubai 仓库未必配了这个 Secret，需先确认，没有就记为待配置而非阻塞主线。

## 三、Agent 接下来应该怎么做（写进下一轮执行）

1. **立即修正 PROGRESS.md 的工具链阻塞描述**：把「本机无 SDK → 无法构建」改为「构建走 GitHub Actions CI，已验证成功；本机无 SDK 不影响交付；产物为未签名 .app」。不要再把工具链列为阻塞。
2. **验证构建产物**：用 GitHub API 查看 `lantianhcgp/liubai-watch` 的 `actions/workflows/build.yml/runs`，确认最近 run 的 conclusion；下载最新 `liubai-unsigned-<n>` artifact（`curl -L -H "Authorization: token $TOKEN"`，字段是 `size_in_bytes`），解包核对 `.app` 存在、`verify-app.py` 的断言口径。
3. **把「构建门禁」纳入循环验收**：本轮代码改动若涉及页面 JS/HML/CSS 或 config，应在 push 后检查 CI 是否仍绿；CI 红了就按报错修，而不是登记「本机无法构建」。
4. **签名与真机**：p7b / AGC 401 仍需人类介入（签证书、装表）——这是 starter README 明说的「人类仅有的两个介入点」，继续如实登记为**需用户提供**，但不再归类为「工具链阻塞」。
5. **模拟器视觉核对**：如 liubai 仓库已配 `SIM_CI_SSH_KEY`，可加 sim-preview 做官方渲染出图，对照 `docs/ui-restoration.md` 做视觉回归；没有 Secret 就记作可配置项，不卡主线。

## 四、红线（不变）

- **不伪造**任何构建/签名/`results.json` 输出；CI 没跑就是没跑，API 返回什么就写什么。
- Token / 证书 / p7b / 真实正文**绝不写入任何仓库文件**；API 调用在运行时用凭据管理器取 token，用完不落盘。
- `git push` 会改变远端仓库（外部可见动作）：**只有用户明确要求时**才 push；本文件只说明能力可用，不代表授权 push。日常每轮 `git commit` 保持只本地、不 push（沿用既有约定）。
- 真机安装必须经用户手机 → 手表，Agent 无 hdc 通道；装表结果由用户回报错误码/截图，再按 `docs/REF-install-error-codes.md` 闭环。
