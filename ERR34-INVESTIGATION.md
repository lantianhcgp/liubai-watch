# 「调测助手安装报错 34」排查报告

- 日期：2026-12-20
- 仓库/分支：`lantianhcgp/liubai-watch`，`feat/liubai-v1`，HEAD `3c43fb0`
- 交付包：`F:/DESKTOP/liubai-unsigned-154.app`（914,923 B，SHA-256 `79606755b821b7349eb91fbb09e6de9995d5c7974c839acc3a72161542c3d1ea`）
- 流程依据：`lantianhcgp/lite-watch-starter` 的报错闭环（本地副本 `.tmp-starter/lite-watch-starter-master/` 及本仓 `docs/` 副本）
- 本轮范围：**只排查原因、出方案，不修改应用源码、不重签、不装表、不 push**

---

## 0. 结论摘要

1. **按 Starter 码表逐项核对，交付包 #154 不存在“单个页面 JS 文件超过 48KB”的情况**：7 个页面编译 JS 均 ≤ 46,062 B（上限 49,152 B），`scripts/verify-app.py` 第 64 行门禁通过。
2. **但 #154 存在两处与 34 高度相关的异常**：
   - **包是完全未签名的 `.app`**（外层只有 `entry-default.hap / pack.info / pac.json`，hap 内无 `signed.bin`、无任何签名块）。Starter 流程中真正用于装表的是**签名后的 `.hap`**，未签名 `.app` 只是 CI 中间产物。
   - **`app.js` 为 23,409 B**（因为打包了 `common/store.js` 等共享代码，是 Starter elcton 基线 2,415 B 的近 10 倍）；把 `app.js` 与任一页面 JS 相加，**7 个页面全部超过 49,152 B（51,191 ~ 69,471 B）**。现有门禁只校验“单页文件”，未覆盖这一口径。
3. **当前证据不足以唯一锁定根因**，按可能性排序：
   - **第一顺位**：装到手表上的并不是“按 Starter 流程正确签名的 #154 包”（例如未签名 `.app` / 从 .app 解出的未签名 hap / 旧包或本地 debug 包）。34 属于“内部错误”类码，未签名 hap 经调测助手安装已有公开的“内部错误”案例。
   - **第二顺位**：如果确认装的是已正确签名的 #154 仍报 34，则最可能是 **34 的 48KB 口径按“页面运行时 JS（页面 JS + app.js）或 JS 内存”计算**（#154 全部页面在该口径下超限），或目标手表属于更低 heap/API 档位。
4. **资源/rawfile 单文件过大（如 171,852 B 的 pinyin `.dat`、533,528 B 的键盘 `.png.bin`）已用对照证据排除**：Starter 已装表成功的 elcton 包内有 51,992 B 的 `icon.png.bin`；参考应用还带 4.3 MB/1.6 MB 字典 `dic_*.bin`。
5. **本轮不改代码**。先由用户补充装机包身份与签名、手表型号/固件、调测助手完整报错信息（见第 6 节）；只有确认“已正确签名且装的就是 #154 仍报 34”时，才进入第 5 节的代码瘦身分支。

---

## 1. Starter 报错闭环逐步骤执行留痕

Starter 闭环（`docs/STARTER-README.md` / `.tmp-starter/.../README.md` 第 5 节）：

1. 拿到数字错误码 → 查 `install-error-codes.md`
2. 是 40 → 失败包 vs 已装成功包 config.json 全字段 diff
3. 是 28/31/30 → 查签名一致性/重签（README 第 3 节断言 1）
4. 修代码或清洗规则 → 回到第 2 节循环；**不要让用户反复手工重试同一包**

### 步骤 1：码表定位（错误码 34）

引用 Starter `skills/huawei-lite-watch-development/references/install-error-codes.md`：

- 第 24 行：`| 34 | 内部错误 | 单个 js 页面过大，超过 48KB |`
- 第 41 行：`- 34（48KB/页）：课程表数据页注意分页，别单页塞整学期 JSON。`

引用同仓库 `references/watch-model-matrix.md` 第 57-58 行：

- `js heap 决定资源预算：GT2 系 64K 是全表最低基线，GT3 256K（Pro 才 512K），FIT2/FIT3 512K；未知机型按 64K 兜底。单 js 页面 >48KB 直接报安装错误 34。`

说明：Starter 仓库没有单独的“34 专章”；34 的处置就是按上表定位“单页 JS 过大”，然后修代码分页/瘦身并回到 CI 循环。40 的黄金 diff 法不适用（本次不是 40）。

### 步骤 2：40 分支（不适用，但顺带核对了 config profile）

交付包内 `config.json`（解压自 `entry-default.hap`，800 B，无 UTF-8 BOM）：

```json
{"app":{"apiVersion":{"compatible":40000010,"releaseType":"Release","target":60101024},"vendor":"hcbiu","bundleName":"com.hcbiu.liubai","version":{"code":1,"name":"0.1.0"}},"deviceConfig":{},"module":{"deviceType":["liteWearable"],"abilities":[{"iconId":16777219,"descriptionId":16777216,"labelId":16777217,"srcPath":"MainAbility","name":".MainAbility","srcLanguage":"js","icon":"$media:icon","description":"$string:MainAbility_desc","label":"$string:MainAbility_label","type":"page"}],"mainAbility":".MainAbility","distro":{"moduleType":"entry","deliveryWithInstall":true,"moduleName":"entry"},"package":"com.hcbiu.liubai","js":[{"pages":["pages/index/index","pages/read/read","pages/edit/edit","pages/menu/menu","pages/history/history","pages/day/day","pages/trash/trash"],"name":".MainAbility"}]}}
```

对照 Starter 的 FIT3 已验证 profile（`docs/SKILL-harmonyos-watch-ci.md` 第 43-58 行）：

| 字段 | Starter 已验证值 | #154 实际值 | 判定 |
|---|---|---|---|
| `compatible` | `40000010` (4.0.0(10)) | `40000010` | 一致（面向 API10+ 机型） |
| `target` | `60101024` | `60101024` | 一致 |
| `deviceConfig` | `{}` | `{}` | 一致 |
| `module.package` | 真实包名 | `com.hcbiu.liubai` | 一致，非 `com.example*` |
| `bundleName` | 与签名一致 | `com.hcbiu.liubai` | 需签名后才可核对 |
| `version.code` | `0`（Starter 签名器写入） | `1` | **说明未经过 Starter 签名器**（见下） |
| BOM / `appEnvironments` / compileSdk 字段 | 不允许 | 均不存在 | 一致 |

### 步骤 3：28/31/30 分支（不适用；但做了 Starter 第 3 节交付断言核对）

Starter README 第 3 节要求对 `.hap` 做两条交付前断言：

1. `signed.bin` 头（`0xBE` + int32BE 长度 + bundleName）== 内嵌 config 的 `bundleName`（不一致 = 错误码 28）
2. profile：`compatible==40000010`、`target==60101024`、`deviceConfig=={}`、`version.code==0`

对 #154 的实际检查结果：

- **断言 1 无法执行：包内没有 `signed.bin`，也没有任何签名条目**（详见 2.3）。
- **断言 2 的 `version.code==0` 不满足**（实际为 1）——这不是 40/28 问题，而是证明该包**没有经过 Starter 的 `tools/sign/sign-app-to-hap.js` 签名步骤**（该脚本第 42 行会写 `config.app.version.code = 0`，第 55-60 行输出只含 `signed.bin` 的签名 `.hap`）。

因此按 Starter 流程，#154 是“未签名中间产物”，**不是可直接装表的交付件**。

### 步骤 4：闭环判断

按码表，34 的字面根因（单页文件 >48KB）在 #154 中不成立；按 Starter 流程下一步不是“猜着改代码”，而是先确认装到表上的包到底是什么、是否签名。结论与待办见第 5、6 节。

---

## 2. 本项目排查证据

### 2.1 交付包身份与来源

`F:/DESKTOP/liubai-unsigned-154.app` 与 `.tmp-verify/app154/liubai-watch-default-unsigned.app` 哈希一致：

```
F:/DESKTOP/liubai-unsigned-154.app 79606755b821b7349eb91fbb09e6de9995d5c7974c839acc3a72161542c3d1ea
.tmp-verify/app154/liubai-watch-default-unsigned.app 79606755b821b7349eb91fbb09e6de9995d5c7974c839acc3a72161542c3d1ea
```

`.tmp-verify/fetch_app.py` 记录：从 GitHub Actions run `50567325899` 的 artifact `liubai-unsigned-154` 下载，解压得到该 `.app`；`.tmp-verify/app154.zip` 内文件大小 914,923 B，哈希同上。来源与桌面交付包一致。

### 2.2 单页编译 JS 体积（`scripts/verify-app.py` 实跑）

执行：

```bash
python scripts/verify-app.py "F:/DESKTOP/liubai-unsigned-154.app"
```

真实输出（节选）：

```json
{"app": "F:/DESKTOP/liubai-unsigned-154.app", "verified": [{"hap": "entry-default.hap", "pages": [
  {"path": "assets/js/MainAbility/pages/index/index.js", "bytes": 31587},
  {"path": "assets/js/MainAbility/pages/read/read.js", "bytes": 27782},
  {"path": "assets/js/MainAbility/pages/edit/edit.js", "bytes": 46062},
  {"path": "assets/js/MainAbility/pages/menu/menu.js", "bytes": 38553},
  {"path": "assets/js/MainAbility/pages/history/history.js", "bytes": 31266},
  {"path": "assets/js/MainAbility/pages/day/day.js", "bytes": 29777},
  {"path": "assets/js/MainAbility/pages/trash/trash.js", "bytes": 29321}
], "bundle": "com.hcbiu.liubai"}]}
```

逐页占比（上限 49,152 B，`scripts/verify-app.py:64` 断言 `0 < size <= 49152`）：

| 页面 | 编译 JS 字节 | 占 48KB | 剩余余量 |
|---|---:|---:|---:|
| edit | 46,062 | 93.7% | 3,090 B |
| menu | 38,553 | 78.4% | 10,599 B |
| index | 31,587 | 64.3% | 17,565 B |
| history | 31,266 | 63.6% | 17,886 B |
| day | 29,777 | 60.6% | 19,375 B |
| trash | 29,321 | 59.7% | 19,831 B |
| read | 27,782 | 56.5% | 21,370 B |
| **app.js** | **23,409** | 47.6% | 25,743 B |

结论：**按“单个页面 JS 文件”口径，全部达标**；`edit.js` 已非常接近上限（93.7%）。

### 2.3 包结构与签名状态（关键发现）

`liubai-unsigned-154.app` 外层 zip 条目：

```
entry-default.hap  (3,994,414 B)
pack.info
pac.json
```

`entry-default.hap` 内条目总数约 190+，**不含任何签名相关条目**：

```
signature entries? []
```

（检查项：`signed.bin` / `META-INF` / `.p7b` / `.cer` 均未命中；zip comment 为空。）

对照 Starter 签名器 `tools/sign/sign-app-to-hap.js`（`.tmp-starter/lite-watch-starter-master/tools/sign/sign-app-to-hap.js`）：

- 第 34-43 行：读取 config、`FORCE_P7B_BUNDLE=1` 时把 `config.app.bundleName` 改为 p7b 的 bundleName、写 `version.code = 0`
- 第 46 行：`hapToBin(...)` 生成 `0xBE` 头 + bundleName + 全部文件的二进制
- 第 47-53 行：追加 p7b、证书与 CMS 签名块
- 第 55-60 行：输出只含 `signed.bin` 的签名 `.hap`

即：**Starter 的装机交付物是签名 `.hap`，不是未签名 `.app`**。仓库 `docs/TOOLCHAIN-CI.md` 第 31-33 行也说明：liubai 的 CI 目前只做“编译 + verify + 上传未签名 `.app`”，没有签名步骤。

### 2.4 页面 JS + `app.js` 合计（补充口径）

Starter 文档只写了“单 JS 页 ≤48KB”，没有写明是否包含 `app.js`。但 Lite Wearable 运行时 `app.js` 与当前页面脚本同时加载（页面通过 `$app.$def` 访问 `app.js`，见 `entry/src/main/js/MainAbility/common/shell.js:6`），且 `app.js` 内打包了 `common/store.js`（编译后大模块约 17.3KB，`app.js` 总计 23,409 B）。

| 页面 | 页面 JS | + app.js | 占 48KB | 是否超 49,152 |
|---|---:|---:|---:|---|
| edit | 46,062 | 69,471 | 141.3% | **超** |
| menu | 38,553 | 61,962 | 126.1% | **超** |
| index | 31,587 | 54,996 | 111.9% | **超** |
| history | 31,266 | 54,675 | 111.2% | **超** |
| day | 29,777 | 53,186 | 108.2% | **超** |
| trash | 29,321 | 52,730 | 107.3% | **超** |
| read | 27,782 | 51,191 | 104.1% | **超** |

Starter 自己的 elcton 包基线（`.tmp-elcton/x/entry-default.hap`）：

| 项目 | 字节 |
|---|---:|
| elcton `app.js` | 2,415 |
| elcton 最大页面 `sync.js` | 33,721 |
| elcton 最大页面 + app.js | **36,136（73.5%）** |

因此，Starter 的 selftest 从未覆盖“大 `app.js`”的情况；而 #154 在“页面 + app.js”口径下**所有页面都超 48KB**。这就是任务线索 #2 所说的“34 的计算口径可能不是单页 js 文件，而是单页运行时 JS”的具体嫌疑点。

注意：这是**假设性口径**，Starter 文档没有明说“含 app.js”。需要真机/官方日志确认（见第 6 节）。

### 2.5 历史本地构建包（排除“旧包页面超限”）

扫描本工作目录所有本地 `.app`，解包统计页面体积：

| 包 | 最大页面 JS | 次大 | app.js | 页面是否 >49,152 |
|---|---:|---:|---:|---|
| `.tmp-ci/app148.app` | edit 46,062 | menu 38,553 | 23,409 | 否 |
| `.tmp-verify/app154/liubai-watch-default-unsigned.app` | edit 46,062 | menu 38,553 | 23,409 | 否 |
| `.tmp-r55/hml/liubai-watch.app` | edit 46,062 | menu 38,553 | 23,409 | 否 |
| `.tmp-repro/hml/liubai-watch.app` | edit 46,062 | menu 38,553 | 23,409 | 否 |
| `build-artifact-inspect/app_unz/liubai-watch-default-unsigned.app` | edit 46,477 | menu 36,735 | 22,898 | 否 |
| `.tmp-elcton/lite-watch-starter-default-unsigned.app`（Starter 基线） | sync 33,721 | week 32,417 | 2,415 | 否 |

结论：本地留存的 CI 构建包**没有一个**触发“单页文件 >48KB”。若用户装的是某个本地留存包，则 34 不是由单页文件体积导致。若装的是本地 DevEco debug 构建/自建包，需用户提供该包以核对（本地未留存）。

### 2.6 大资源文件排查（排除）

#154 包内较大的资源：

| 资源 | 大小 |
|---|---:|
| `assets/js/MainAbility/common/keyboard/common/3.png.bin` | 533,528 B |
| `.../0.png.bin`、`.../1.png.bin`、`.../2.png.bin` | 410,408 B 各 |
| `assets/entry/resources/rawfile/pinyinDictV5_flash1001/key5.dat` | 171,852 B |
| `.../key6.dat` | 163,381 B |
| `.../key4.dat` | 121,300 B |
| `.../value6.dat` | 107,909 B |

对照证据：

- Starter 的 elcton 包（已在 FIT3 上签名安装验证通过，见 README 状态行）内含 `assets/entry/resources/base/media/icon.png.bin` = **51,992 B**（>48KB），并未报 34。
- Starter 参考应用 `references/source-apps/腕上词典-FIT3/` 与 `腕上词典-GT3-GT4/` 带 `common/dict/dic_b.bin` = **4,295,236 B**、`dic_a.bin` = **1,612,488 B**。
- Starter `memory-and-runtime.md` 明确“图片池与 JS heap 分开评估”；`build-install-error-catalog.md` 对 48KB 的注解也只针对 JS 页面数据。

结论：**resource / rawfile 单文件大小不计入 34 的 48KB 限制**，此方向排除。

### 2.7 公开资料交叉印证（社区/论坛，非官方文档）

（访问日期 2026-12-20；本环境未检索到华为官方对错误码 34 的公开精确条文，以下作为旁证，不当作官方结论。）

1. **34 = 某个页面代码写太长**
   - 来源：`https://bbs.itying.com/topic/67b1e3cf36bb8501316f0f4d`（HarmonyOS 鸿蒙Next 运动手表应用安装 hap 包内部错误排查方向）
   - 原文：“运动手表应用，应用调测助手向 GT3 安装 hap 包，显示 34.内部错误。而 GT4 没有此问题”；回复：“已解决，原因是因为某个页面代码写太长。”
   - 这印证 34 与“单页代码过长”相关，同时提示**同一包在 GT3（256K / API7?）报 34、GT4（512K / API10+）正常**，说明阈值/机型档位可能相关。
2. **48KB 的本源是 Lite Wearable 的 JS 运行内存上限**
   - 来源：`https://developer.aliyun.com/article/1067989`（鸿蒙开发实例｜构建轻量级智能穿戴设备用户界面）
   - 原文：“轻量级智能手表的最大运行内存为 49144B(48KB)，因此模拟器的最大内存限制为 48KB……应用程序占用的内存不能大于 48KB。”
   - 说明 48KB 更像“JS 内存/加载量”而非孤立的文件字节数——支持“应把 app.js 与页面一起看”或“按运行时 JS 计”的怀疑。
3. **未签名 hap 经调测助手会报“内部错误”；签名后 API 过高报 40**
   - 来源：`https://www.cnblogs.com/developer-huawei/p/17002462.html` / `https://blog.csdn.net/weixin_44708240/article/details/128426294`（华为开发者论坛转载，2022-12-24）
   - 原文：“通过应用调测助手向 watch gt 3 手表安装 hap 时提示 安装失败:10.内部错误”；原因：“未对 hap 包进行签名，完成签名后即可正常执行”；“完成签名后不再报内部错误。但是却提示安装失败:40.配置文件格式错误……手表最高只支持 sdk6 的，不能用 sdk7”。
   - 说明调测助手对“未签名/API 不匹配”返回的是**内部错误/配置错误**，与码表 34 的“内部错误”同属一个桶；**未签名不能排除**，但公开案例是 10，不是 34，所以不能直接断言“未签名=34”。

---

## 3. 五个假设逐一判定（对应任务线索 1–5）

### 假设 1：用户装的不是这个最新包（旧包/别的包/未签名直接装）

- **本地可验证部分**：桌面 #154 包与 `.tmp-verify/app154` 哈希一致、与 CI artifact `liubai-unsigned-154` 一致；本地历史包（148、r55、repro、build-artifact-inspect）单页均 ≤46,477 B。
- **无法本地验证部分**：手表上实际装的是哪个文件、是否签过名、是否用了 DevEco 本地 debug 构建。我无 hdc 通道，也无法读取手表已安装应用信息。
- **判定**：**无法排除，且是当前第一顺位嫌疑**。需用户补充装表包身份（见第 6 节）。

### 假设 2：34 的口径是“单页运行时 JS / JS 内存合计”，而非单页文件大小

- **证据**：
  - #154 的 7 个页面文件均 <48KB；
  - 但 `app.js` = 23,409 B，页面 + `app.js` 全部 >49,152 B（51,191–69,471 B）；
  - Starter elcton 基线 `app.js` 仅 2,415 B，页面 + app.js 最大 36,136 B，因此 Starter 的“单页 ≤48KB”规则从未经受过大 `app.js` 的检验；
  - 48KB 的来源是 Lite Wearable 的 JS 运行内存上限（阿里云文章），且社区 GT3/GT4 差异案例显示机型 JS 内存档位会影响是否报 34。
- **判定**：**有实测数据支撑，但口径本身尚未被 Starter 文档/官方条文直接确认；列为第二顺位。** 若用户确认“已正确签名且装的是 #154 仍报 34”，此假设上升为第一顺位。

### 假设 3：未签名 `.app` 直接经调测助手安装，34 是误导性文案

- **证据**：
  - #154 确为未签名 `.app`（无 `signed.bin`/签名块），且 `version.code=1`（Starter 签名器会改为 0）；
  - Starter 流程明确应安装**签名 `.hap`**；
  - 公开案例：调测助手安装未签名 hap → `10.内部错误`；签名后才进入 40 配置校验；
  - Starter `build-install-error-catalog.md` 第 8-10 行也说明未签名包会被手表以误导性文案拒绝（那边记录为“配置文件格式错误”）。
- **判定**：**已确认交付包未签名；但“未签名是否直接对应 34”未被证实**（公开案例是 10）。这是必须由用户确认/纠正的流程问题。

### 假设 4：某个 resource/rawfile 单文件 >48KB 触发 34

- **证据**：#154 最大 resource 为 533,528 B（键盘 3.png.bin）、171,852 B（pinyin key5.dat）；但 Starter 已装表成功包含 51,992 B `icon.png.bin`，参考应用带 4.3 MB 字典 bin；文档明确图片池独立、48KB 注解只针对 JS。
- **判定**：**排除**。

### 假设 5：目标机型内存/页面上限差异

- **证据**：
  - 用户只说“华为 Lite Wearable”，未给型号/代号/固件；Starter `watch-model-matrix.md` 第 59 行明确要求装表问题记录“代号 + 固件”，`device-compatibility.md` 第 26 行要求未知机型按 64K 兜底。
  - 矩阵档位：GT2 系 64K；GT3 256K（Pro 512K）；FIT2/FIT3 512K；GT4/GT5/GT6、FIT3/4、D2 等为 API10+。
  - Starter 的 FIT3 已验证 profile（`compatible=40000010`）只适用于 API10+ 机型；矩阵第 52-54 行明确 GT3（API7?）、GT2（API3）、FIT2/D（API7）用 `4.0.0(10)` 装不上；`device-compatibility.md` 第 69 行同样说明。
  - 社区案例显示同包 GT3 报 34、GT4 正常。
- **判定**：**无法排除；需用户提供型号+代号+固件**。如果手表是 GT3/GT2/FIT2/D 等老档，除了 34 之外还叠加 API 不兼容问题（在调测助手上可能同样表现为内部错误/40）。

---

## 4. 最可能根因（当前证据下）

**严格说，证据不足以唯一锁定。** 按可能性排序：

1. **第一顺位：装表包不是“按 Starter 流程签名后的 #154 包”**（未签名 `.app`/从 `.app` 解出的未签名 hap/旧包或本地构建）。
   - 依据：#154 单页 JS 全部 <48KB，按 Starter 码表 34 的字面条件不成立；而 #154 确为未签名 `.app`，Starter 从不把未签名 `.app` 作为装表交付件；调测助手装未签名 hap 已有“内部错误”公开案例。
   - 待确认：用户是否签名、装的到底是什么文件。

2. **第二顺位（若已正确签名 #154 仍报 34）：48KB 口径包含 `app.js` 或按页面运行时 JS 内存计算，或目标机型为低 heap/低 API 档。**
   - 依据：#154 的 `app.js` 23,409 B（Starter 基线 2,415 B 的近 10 倍），页面 + `app.js` 7/7 超过 49,152 B（104.1%–141.3%）；社区 GT3/GT4 差异；48KB 本是 JS 内存上限。
   - 待确认：手表型号/固件、官方/日志对 34 的精确口径。

**已排除**：
- 单页 `.js` 文件超过 48KB（#154 最大 46,062 B，门禁通过）；
- resource/rawfile 单文件过大（对照证据充分）；
- config.json 格式/profile 问题（config 已清洗，符合 FIT3 已验证 profile；`version.code=1` 仅说明未走 Starter 签名器，不触发 40）。

---

## 5. 按 Starter 流程对应的解法

> Starter 流程强调：拿到错误码 → 查表 → 定位 → 修代码/清洗 → 回 CI 循环；**不要让用户反复手工重试同一包**。
> 人类仅有两个介入点：**AGC 签发证书（p7b）** 与 **真机安装**；以下标出。

### 5.1 先确认装机包身份（不重试、不改码）

请用户提供（对应第 6 节清单）：

- 传给调测助手的文件：文件名、大小、SHA-256（或直接给出该文件）；
- 是否签名：是否拿到 p7b、用什么工具签的、是否生成含 `signed.bin` 的签名 `.hap`；
- 手表型号（营销名 + 代号，如 SLO-B19）+ 固件版本；
- 调测助手完整报错截图/文案；
- 安装路径：调测助手直接装，还是按 Starter 的“华为穿戴 App → 应用管理”。

如果用户确认是未签名/装错包：按 5.2 处理，**不要再用同一包重试**。

### 5.2 未签名/装错包分支（按 Starter 签名与交付链）

1. **用户侧（人类介入点：AGC 证书）**：取得有效的 `app.p7b`（AGC 调试证书/Profile；注意 Starter README 的警告：同一证书 = 同一应用身份，同名安装会覆盖手表上已装应用的数据；不要借用其他应用证书）。
2. **签名**（需要证书才能执行，本 Agent 不越界）：使用 Starter 的 `tools/sign/sign-app-to-hap.js`：
   ```bash
   FORCE_P7B_BUNDLE=1 node tools/sign/sign-app-to-hap.js liubai-unsigned-154.app <你的app.p7b> liubai.hap
   ```
   `FORCE_P7B_BUNDLE=1` 会把 config 的 bundleName 改写为 p7b 的 bundleName，满足错误码 28 的“签名包名 = config 包名”一致性要求（见 Starter README 第 4 节决策 3、`sign-app-to-hap.js:39-42`）。
   - 注意：liubai 的 `scripts/verify-app.py:51` 目前断言 `config.app.bundleName == com.hcbiu.liubai`；若启用 `FORCE_P7B_BUNDLE=1` 且 p7b 包名不同，需同步协调该断言（`docs/TOOLCHAIN-CI.md:33` 已提示）。如果 p7b 的 bundleName 本身就是 `com.hcbiu.liubai`，则无需改写。
3. **签后校验（Starter README 第 3 节断言）**：
   - 从签名 `.hap` 中取 `signed.bin`，检查开头 `0xBE` + int32 长度 + bundleName，并确认其与内嵌 `config.json` 的 `app.bundleName` 一致；
   - 检查 `compatible==40000010`、`target==60101024`、`deviceConfig=={}`、`version.code==0`（Starter 签名器会设 0）。
4. **安装（人类介入点：真机安装）**：按 Starter 流程把签名后的 `.hap` 传到手机，经**华为穿戴 App → 应用管理**安装到手表；装后回报错误码/截图。
5. **后续可选工程化**：把签名步骤加入 liubai CI（参考 Starter `build.yml:55-65`）；在此之前需解决 `verify-app.py` 的 bundleName 断言与 `FORCE_P7B_BUNDLE` 的协调。证书本身仍由用户提供。

### 5.3 已正确签名 #154 仍报 34 的分支（需要改代码，本轮不实施）

只有在用户确认“签名无误 + 装的确实就是 #154 + 手表为支持 40000010 的 API10+ 机型 + 仍报 34”时，才进入此分支；按 Starter 码表走“34（48KB/页）→ 页面分页/瘦身 → 回 CI 循环”：

1. **先定口径（最小验证）**：
   - 先确认手表的 JS heap 档位/API（型号+代号+固件）。
   - 将门禁口径做实验性对照：计算“页面 JS + app.js”总和（本报告 2.4 已给出，全部超限），以及在不同机型/模拟器上安装同一签名包；确认 34 是“单页文件”还是“页面加载 JS 合计/运行时 JS 内存”。
2. **代码瘦身候选（具体文件）**：
   - `entry/src/main/js/MainAbility/app.js`：编译后 23,409 B，是 7 个页面共同加载的开销；其中打包了 `common/store.js`（源码 30,442 B，编译后大模块约 17.3KB）。若要降 `app.js`，需拆分/精简 `common/store.js`（例如把非启动必需的存储逻辑延后/拆分，或压缩实现），但注意页面通过 `app.js` 的 `getStore/whenLiubaiReady` 获取 store（`app.js:35-49`、`common/shell.js:26`），拆分不能破坏该契约。
   - `entry/src/main/js/MainAbility/pages/edit/edit.js`：单页编译 46,062 B，已占 93.7%；它 import 了 `shell/layout/reader/store-page/keyboard/session/utf8`（`edit.js` 第 1-7 行），公共模块被逐页打入导致体积大。可评估减少 edit 页依赖、精简 `common/reader.js`（5,467 B）、`common/keyboard.js`（5,603 B）、`common/layout.js`（4,677 B）等，或把编辑页部分逻辑拆到其他页面/减少模板与样式。
   - `entry/src/main/js/MainAbility/pages/menu/menu.js`：单页 38,553 B（78.4%），次高风险。
3. **构建门禁升级（后续）**：
   - `scripts/verify-app.py:58-65` 目前只断言单页 `<=49152`；待口径确认后，应增加对应的合计口径（如 `page + app.js <= 49152`）或更保守的余量（例如单页 ≤40KB）作为构建门禁，防止再次逼近红线。
   - 注意：不要为了“过门禁”盲目压缩可读性/正确性；遵循 Starter `SKILL-huawei-lite-watch-development` 的分片/懒加载/有限缓存原则。
4. **机型分支**：
   - 若手表是 GT3/GT2/FIT2/D 等非 API10+ 机型，按 `watch-model-matrix.md` 第 48-54 行调整 `build-profile.json5` 的 `compatibleSdkVersion`（需换算到机型支持的旧 API）；这属于另一条兼容性分支，且 Starter 未在本仓验证过这些老档位的具体版本串。若目标就是 FIT3/FIT4/D2 等 API10+ 机型，保持 `4.0.0(10)`。

---

## 6. 需用户补充的信息（用于定案）

请提供以下任意可获取项（越多越好）：

1. **装到手表上的文件**：文件名、大小、SHA-256；或者直接用该文件在本机跑：
   ```bash
   python scripts/verify-app.py <你装的那个文件>
   ```
   并贴出输出（若文件是签名 `.hap`，请说明；当前脚本针对 `.app`）。
2. **是否签过名**：有没有拿到 p7b？用的什么签名方式（Starter 的 `sign-app-to-hap.js`、hap-sign-utils 网站、DevEco Studio 自动签名等）？是否成功产出带 `signed.bin` 的 `.hap`？
3. **手表信息**：营销型号 + 代号（如 FIT3 / SLO-B19、GT3 / 某代号）+ 固件版本（设置 → 关于手表）。Starter 要求装表问题至少报“代号 + 固件”。
4. **安装路径**：是“应用调测助手”直接装，还是“华为穿戴 App → 应用管理”？调测助手版本号。装的是 `.app` 还是 `.hap`？
5. **完整报错**：调测助手报错截图/完整文案（确认是“34.内部错误”还是其他）；若可能，装表时的设备/应用日志。
6. **复现条件**：是否换过其他包/其他手表/其他版本？是否曾成功安装过任何 liubai 包？

在这些信息补齐前，**不要反复用同一包重试**（Starter 闭环明确要求）。

---

## 7. 是否需要改代码

- **本轮：不需要、也未修改任何应用源码**（本报告是唯一交付物）。
- **条件性结论**：
  - 若用户确认“未签名/装错包/旧包/debug 包”→ **不需要改代码**，走 5.2 的签名/换包/核对身份流程（AGC 证书与真机安装由用户处理）。
  - 若用户确认“已按 Starter 正确签名、装的确实是 #154、手表为支持 4.0.0(10) 的 API10+ 机型、仍报 34”→ **需要改代码与门禁**，重点文件为：
    - `entry/src/main/js/MainAbility/app.js` + `entry/src/main/js/MainAbility/common/store.js`（降低 `app.js` 编译体积）
    - `entry/src/main/js/MainAbility/pages/edit/edit.js`（单页已达 93.7%）及其 import 的 `common/reader.js`、`common/keyboard.js`、`common/layout.js`
    - `entry/src/main/js/MainAbility/pages/menu/menu.js`（78.4%）
    - `scripts/verify-app.py`（门禁口径/余量）
  - 若手表为非 API10+ 老机型 → 先解决机型兼容（`build-profile.json5` 的 compatibleSdkVersion），而非直接瘦身页面。

---

## 8. 附：本轮实际执行的关键命令

```bash
# 1) 交付包门禁校验
python scripts/verify-app.py "F:/DESKTOP/liubai-unsigned-154.app"

# 2) 交付包与解包副本哈希对比
python -c "import hashlib; print(hashlib.sha256(open('F:/DESKTOP/liubai-unsigned-154.app','rb').read()).hexdigest())"
# -> 79606755b821b7349eb91fbb09e6de9995d5c7974c839acc3a72161542c3d1ea（与 .tmp-verify/app154 副本一致）

# 3) 解包统计页 JS / 资源 / 签名条目
python - <<'PY'
import zipfile
outer=zipfile.ZipFile('F:/DESKTOP/liubai-unsigned-154.app')
print(outer.namelist())  # ['entry-default.hap', 'pack.info', 'pac.json']
h=zipfile.ZipFile('.tmp-verify/app154/entry-default.hap')
print([n for n in h.namelist() if 'sign' in n.lower() or 'META' in n])  # []
PY
```

（完整数据见第 2 节。）

---

## 9. 证据来源索引

- Starter 本地副本：`.tmp-starter/lite-watch-starter-master/`
  - `README.md` 第 3 节交付断言、第 5 节报错闭环、第 6 节人类两个介入点
  - `skills/huawei-lite-watch-development/references/install-error-codes.md:24,41`
  - `skills/huawei-lite-watch-development/references/build-install-error-catalog.md:8-10`
  - `skills/huawei-lite-watch-development/references/device-compatibility.md:26-36,69`
  - `references/watch-model-matrix.md:41-42,52-58`
  - `tools/sign/sign-app-to-hap.js:34-60,63-96`
  - `.github/workflows/build.yml:48-65`
- 本仓副本：`docs/STARTER-README.md`、`docs/REF-install-error-codes.md`、`docs/REF-build-install-errors.md`、`docs/SKILL-harmonyos-watch-ci.md`、`docs/TOOLCHAIN-CI.md`、`docs/SKILL-huawei-lite-watch-development.md`
- 本仓构建/校验：`scripts/verify-app.py:58-65`、`scripts/build.sh`、`.github/workflows/build.yml`
- 社区/外部（访问 2026-12-20，仅作旁证）：
  - `https://bbs.itying.com/topic/67b1e3cf36bb8501316f0f4d`（GT3 报 34，原因是某页面代码太长）
  - `https://developer.aliyun.com/article/1067989`（Lite Wearable 最大 JS 运行内存 49144B/48KB）
  - `https://www.cnblogs.com/developer-huawei/p/17002462.html`（调测助手装未签名 hap 报 10 内部错误；签名后 API 过高报 40）
  - `https://blog.csdn.net/weixin_44708240/article/details/128426294`（同上）
