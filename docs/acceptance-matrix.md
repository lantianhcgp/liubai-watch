# 留白 V3 重写：验收门禁逐项对照矩阵

基线：`docs/acceptance.md`（50 项）。本矩阵逐项记录重写层的验证证据与状态，未真实验证的不标「已验证」。

状态口径：
- `已验证`：有可重复执行的本地测试（`tests/*.test.mjs::测试名`）或已通过的 CI run/artifact 证据。
- `部分`：部分自动化证据已过，剩余部分未自动化或依赖外部材料，已注明原因。
- `阻塞`：依赖真机或用户签名边界，本任务无法执行，如实登记。
- `基线`：原批准基线的历史记录项，原始材料未随重写仓分发，无法本地复算。
- `不适用`：只对原仓有意义、重写仓无法复核的条目。

| # | 验收项 | 状态 | 证据 |
|---|---|---|---|
| 1 | 交接及方案全文、manifest完整读取，hash核对。 | 基线 | `docs/ui-restoration.md` 记录 approved-v3 8 项 SHA-256 核对一致；原始 manifest 未随重写仓分发。 |
| 2 | rect keyboard.js完整、circle差异全文、两端HML/CSS、原Trie源码读取。 | 基线 | `docs/ui-restoration.md` 记录已读取；原参考源码未在仓内（资产逐字节比对用例 skip）。 |
| 3 | 当前SDK组件/语法/file/device逐项核对。 | 已验证 | `tests/lite-source-contract.test.mjs::Lite sources stay ASCII and avoid unsupported runtime syntax`; `tests/lite-source-contract.test.mjs::HML bindings stay ES5 expressions without inline scripts`; `tests/lite-source-contract.test.mjs::all packaged resource and asset filenames are ASCII without spaces`; `tests/lite-source-contract.test.mjs::page HML image references resolve to exact lowercase ASCII asset paths`; `tests/shell-app.test.mjs::shell.ensure binds sandboxed store/session and surfaces unavailability`; `scripts/verify-source.py` |
| 4 | 原仓HEAD及未提交文件hash开发前后不变。 | 不适用 | 重写在独立工作目录进行，未改动原仓；本仓无原仓副本，无法本地复核原仓 hash。 |
| 5 | 无代理指令文件写入；无私钥/证书/真实正文进仓或产物。 | 部分 | 工作树干净：`python3 scripts/secret-audit.py` 仅命中已移出工作树的历史 blob（待用户授权改写历史）；未写入真实正文。 |
| 6 | 新建直接展开；空记录不保存。 | 已验证 | `tests/pages-integration.test.mjs::new note starts expanded and refuses whitespace-only save without creating a record`; `tests/editor-page.test.mjs::empty document never starts save` |
| 7 | 中文真实flash分片词库候选命中与消费剩余拼音。 | 已验证 | `tests/keyboard.test.mjs::real flash longest prefix and partial-pinyin consumption`; `tests/pages-integration.test.mjs::draft reload restores uncommitted pinyin, cursor and collapsed keyboard with real dictionary` |
| 8 | 英文小写/大写/数字符号切换；原类型图标。 | 已验证 | `tests/keyboard.test.mjs::edge overscroll cycles types; actual geometry only; original scaled sheets`; `tests/keyboard.test.mjs::all reference rows and shifted punctuation select by real scaled coordinates`; `tests/list-menu.test.mjs::menu tool icon ignores invalid session type and non-string actions are inert` |
| 9 | 原QWERTY横滑、到边类型切换、上滑/长按上层字符。 | 已验证 | `tests/keyboard.test.mjs::original 4 mappings; upper-row long press and trailing tap suppressed`; `tests/keyboard.test.mjs::upward swipe enters shift exactly once, horizontal drag never taps`; `tests/keyboard.test.mjs::edge overscroll cycles types; actual geometry only; original scaled sheets`; `tests/keyboard.test.mjs::negative: failed edge type switch restores sheet offset and keeps composition` |
| 10 | 原空格宽度策略，换行，文字/拼音删除。 | 已验证 | `tests/keyboard.test.mjs::negative: pending composition commit is atomic across space/newline/type`; `tests/keyboard.test.mjs::Unicode cursor, delete and middle insert preserve clusters and newline`; `tests/keyboard.test.mjs::keycap, Indic marks and CRLF stay whole across cursor, move and backspace` |
| 11 | 光标前后/开头/结尾移动，emoji/组合边界。 | 已验证 | `tests/keyboard.test.mjs::cursor boundaries match Unicode grapheme clusters for every index`; `tests/grapheme.test.mjs::grapheme bound/prev clamp offsets and never split clusters` |
| 12 | 应用内剪切板复制、粘贴，容量受控。 | 已验证 | `tests/session.test.mjs::clipboard rejects empty, non-string, invalid UTF8 and over-budget values`; `tests/session.test.mjs::clipboard dedupes, keeps at most eight entries and bounded total bytes`; `tests/keyboard.test.mjs::clipboard is application-local, bounded/deduped; paste at Unicode cursor`; `tests/pages-integration.test.mjs::menu clipboard copy and edit paste round-trip on real store with atomic budget refusal` |
| 13 | 现有记录编辑先收起、大面积正文、点字定位展开。 | 已验证 | `tests/pages-integration.test.mjs::existing record edit starts collapsed, tap expands at tapped glyph and toggling keeps body, pinyin and cursor` |
| 14 | 浏览正文不移动光标；收起展开不丢正文/拼音/光标。 | 已验证 | `tests/pages-integration.test.mjs::existing record edit starts collapsed, tap expands at tapped glyph and toggling keeps body, pinyin and cursor`; `tests/editor-page.test.mjs::missing pixel touch coordinate cannot invent document start` |
| 15 | 中段修改后同ID保存、创建日期不迁移。 | 已验证 | `tests/pages-integration.test.mjs::real store round-trip: edit update preserves created/revision and new note persists`; `tests/store.test.mjs::same ID update preserves date, full emoji text, accurate filters and flags` |
| 16 | 取消/放弃不覆盖原正文。 | 已验证 | `tests/pages-integration.test.mjs::edit cancel through exit menu round-trip: discard preserves original body and leaves no draft`; `tests/editor-page.test.mjs::cancel changed document cannot clear existing record` |
| 17 | 留草稿，应用重载恢复ID/正文/拼音/类型/光标/展开状态。 | 已验证 | `tests/pages-integration.test.mjs::true app reload restores saved record and persisted draft with pinyin, cursor and collapsed keyboard`; `tests/pages-integration.test.mjs::draft reload restores uncommitted pinyin, cursor and collapsed keyboard with real dictionary` |
| 18 | 置顶与取消置顶，首页置顶过滤。 | 已验证 | `tests/pages-integration.test.mjs::menu pin/unpin updates index pinned filter and confirm delete restores through trash` |
| 19 | 月→日期→当天所有记录，同日多条。 | 已验证 | `tests/pages-integration.test.mjs::month history handles year rollover, empty month and multiple same-day records`; `tests/pages-integration.test.mjs::list pages page, filter pinned, aggregate month, page day and restore trash with real store` |
| 20 | 回收站确认移入、恢复、无自动永久删除。 | 已验证 | `tests/pages-integration.test.mjs::trash keeps deleted records across reloads with no automatic permanent deletion`; `tests/list-menu.test.mjs::delete confirmation is required, failures remain visible, double taps fenced` |
| 21 | 阅读长文首中末和全文最后一句均可达。 | 已验证 | `tests/reader.test.mjs::all devices/fonts cover the last sentence and entire original text`; `tests/pages-integration.test.mjs::reading keeps anchor across font change, reaches last line and restores setting` |
| 22 | 三档字号、内容版本+正文锚点记忆，重开恢复。 | 已验证 | `tests/pages-integration.test.mjs::read ignores stale-revision settings, restores current revision tiers and never clobbers settings after read failure`; `tests/list-menu.test.mjs::read font controls preserve anchor and persist object via public callback` |
| 23 | 阅读三点菜单顺序保持；编辑三点为键盘工具。 | 已验证 | `tests/list-menu.test.mjs::read options preserve exact original operation order`; `tests/list-menu.test.mjs::tool and exit use the real parent edit action tokens without mutating session` |
| 24 | 连点保存只一次提交、不多建ID。 | 已验证 | `tests/editor-page.test.mjs::double completion is a single real callback save`; `tests/pages-integration.test.mjs::continuous taps, type switch commits pinyin and rapid save submits exactly once` |
| 25 | I/O失败，写盘停滞、重试，无假成功与旧记录覆盖。 | 已验证 | `tests/store.test.mjs::body write, index commit, verification failures keep previous body and retry`; `tests/store.test.mjs::commit write stall fences retries until late rollback; old body preserved`; `tests/pages-integration.test.mjs::save write stall times out honestly, fences retry until rollback, then real retry persists`; `tests/pages-integration.test.mjs::save failure keeps old body and editor snapshot, retry writes real edit` |
| 26 | 进程中断提交，重载恢复最后完整版本。 | 已验证 | `tests/pages-integration.test.mjs::interrupted index commit and orphan page recover the last complete version on reload`; `tests/store-performance.test.mjs::GC recovers interrupted intent without deleting current or previous blobs` |
| 27 | 草稿失败/磁盘满不假报已留草稿。 | 已验证 | `tests/edit-runtime.test.mjs::editor draft write failure is honest and later draft/save callbacks stay real`; `tests/pages-integration.test.mjs::draft failure is honest, retry persists, and complete draft state restores`; `tests/pages-integration.test.mjs::draft write stall blocks leave-draft honestly until late rollback, then retry persists` |
| 28 | 3072 UTF8新增预算整词原子拒绝；旧超限正文不截断。 | 已验证 | `tests/keyboard.test.mjs::negative: whole literal insertion respects 3072 UTF8 byte ceiling`; `tests/keyboard.test.mjs::negative: existing oversized content is never truncated and cannot grow`; `tests/store.test.mjs::legacy >3072-byte record loads/flags unchanged; edits may shrink but never silently truncate` |
| 29 | UTF8/emoji/组合符号与换行，内容可完整重建。 | 已验证 | `tests/store.test.mjs::UTF8 byte budget, emoji boundaries, lone surrogate detection`; `tests/store.test.mjs::unicode combining ZWJ variation roundtrip remains valid across 2800-byte seams`; `tests/reader.test.mjs::surrogates, combining marks, flags, skin tones, keycaps and ZWJ emoji stay whole`; `tests/pages-integration.test.mjs::extreme record with long unbroken text, marks after newline and lone CR reads and edits intact` |
| 30 | 大量记录分页，不加载所有正文/完整大索引。 | 已验证 | `tests/store-performance.test.mjs::140 sorted records page in one bounded scan per sequential request`; `tests/store.test.mjs::bounded small-index pagination, 140 records, pinned-first, cold reload`; `tests/list-menu.test.mjs::lists request bounded metadata and never load record body` |
| 31 | 连续进退/输入/翻页/类型切换、计时器回调停止。 | 已验证 | `tests/pages-integration.test.mjs::continuous taps, type switch commits pinyin and rapid save submits exactly once`; `tests/edit-runtime.test.mjs::editor flushes pending draft on hide and stops late timer callbacks after destroy`; `tests/keyboard.test.mjs::negative: pending lookup is cancelled and disposal suppresses all callbacks`; `tests/shell-app.test.mjs::focus timer rechecks visibility at fire time and clears its handle` |
| 32 | device失败/0/NaN保留加载与重试，不硬编码兜底。 | 已验证 | `tests/shell-app.test.mjs::shell.init rejects missing/zero/negative/NaN device dimensions without fabricating width`; `tests/shell-app.test.mjs::shell.init timeout clears stale geometry and sets retry hint; late success ignored`; `tests/pages-integration.test.mjs::page-level zero/NaN/bad-shape/exception device info never fabricates geometry`; `tests/pages-integration.test.mjs::page-level device failure leaves honest state and retries through the real store` |
| 33 | 真实SDK构建.app；registered pages和资源/font/version校验。 | 已验证 | CI build.yml run 50520159793 success，artifact liubai-unsigned-136；`scripts/build.sh` 调 `scripts/verify-source.py` 与 `scripts/verify-app.py`。 |
| 34 | 各page编译JS严格<49152B，图片解码预算。 | 部分 | `scripts/verify-app.py` 断言编译后每页 0 < size <= 49152（CI build run 50520159793 通过）；图片解码预算无本地自动化核对，列入真机/人工复核。 |
| 35 | hmlwsim上传原始.app，真实点击路由，不改app data或换首页。 | 已验证 | CI sim-preview run 50520360573 success，artifact sim-preview id 17322553334：`pages-manifest.json` 52/52 ok（13 态 × 4 档），`manifest.json` 6/6 ok。 |
| 36 | 模拟器缺失API源码负向复现、独立副本真实回调宿主。 | 部分 | 独立回调宿主 `qa/fs-host.js`（不改应用源码）与 `tests/file-host.mjs` 真实磁盘；`tests/shell-app.test.mjs::shell.ensure binds sandboxed store/session and surfaces unavailability`；hmlwsim 侧负向复现未自动化。 |
| 37 | 412×484整体每页、逐组件放大、同内容对照V3。 | 部分 | CI sim-preview run 50520360573 fit3 13 页截图 `ok=true`；逐组件放大与同内容 V3 对照因原始设计稿/对照 PNG 未随仓分发，仅按 `docs/ui-restoration.md` 人工核对。 |
| 38 | 390×390圆形遮罩同上。 | 部分 | CI sim-preview run 50520360573 circle390 13 页截图 `ok=true`；同 #37 的对照材料限制。 |
| 39 | 454×454圆形遮罩同上。 | 部分 | CI sim-preview run 50520360573 circle454 13 页截图 `ok=true`；同 #37 的对照材料限制。 |
| 40 | 336×480同上。 | 部分 | CI sim-preview run 50520360573 rect336x480 13 页截图 `ok=true`；同 #37 的对照材料限制。 |
| 41 | 首页3/小圆2完整行目标；导航位置跨页相同。 | 已验证 | `tests/layout.test.mjs::all four home layouts use whole safe slots and fixed hit targets`; `tests/layout.test.mjs::navigation header top position is identical across home, reader and editor` |
| 42 | 键位141px、合并槽44px、阅读空间及FIT3关键控件底≤410。 | 已验证 | `tests/layout.test.mjs::V3 editor preserves body height, 141px keys and 44px merged slot`; `tests/layout.test.mjs::reader fonts and entire line rectangles stay in contour` |
| 43 | 按行轮廓安全，标题不重复、中文标点/英文换行、末屏不虚构填充。 | 已验证 | `tests/reader.test.mjs::title is independent short first paragraph, once only, fits enlarged line and not editor`; `tests/reader.test.mjs::English prefers a whole word and Chinese closing/opening punctuation stays attached`; `tests/reader.test.mjs::anchors clamp safely, layouts change by raw UTF16 offset, EOF never loses final content`; `tests/reader.test.mjs::all devices/fonts cover the last sentence and entire original text` |
| 44 | 独立签名身份、签后bundle/version/CMS复核，未安装用户表。 | 阻塞 | 用户 2026-12-19 指示：签名与装表由用户自行完成；本任务交付终点为 CI 未签名 .app。 |
| 45 | FIT3型号代号/固件/API/WearEngine档案及heap核准。 | 阻塞 | 真机待验，需用户真机执行。 |
| 46 | JerryScript启动和3072字节编辑峰值/压力，无OOM。 | 阻塞 | 真机待验，需用户真机执行。 |
| 47 | 原生file读片偏移、双代提交、满盘、重启恢复与rawfile。 | 阻塞 | 真机待验，需用户真机执行。 |
| 48 | 表冠焦点与逐屏、触摸全局坐标/字宽/字形。 | 阻塞 | 真机待验，需用户真机执行。 |
| 49 | 原素材图片池连续换图释放与功耗。 | 阻塞 | 真机待验，需用户真机执行。 |
| 50 | 未实测型号不宣称兼容。 | 阻塞 | 未实测型号不宣称兼容；与 #45-#49 同属真机边界。 |
