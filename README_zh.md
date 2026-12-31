<p align="center"><img src="images/logo.svg" width="72" alt="DeepRead" /></p>

# DeepRead for Zotero

[English](README.md) · [简体中文](README_zh.md) · [官网](https://shalom-lab.github.io/deepread/zh-CN/) · [下载插件](https://github.com/shalom-lab/deepread/releases/latest) · [实操案例](launch-kit/v0.12.31/site/zh-CN/article.md) · [视频演示](https://shalom-lab.github.io/deepread/zh-CN/#video)

**在 Zotero 里用 AI 读懂科研论文。** 打开一篇 PDF，在阅读侧栏提问、追问研究方法和结果，核对原文后把回答存成笔记。整理文献时，打开浮窗核对批量修改建议。

![在 Zotero 阅读侧栏核对一项流感试验的研究设计](launch-kit/v0.12.31/site/zh-CN/reader.png)

图示来自 Windows 上的 Zotero 10.0.8 和 DeepRead v0.12.31。论文为 [Aiello 等，PLOS ONE，2012](https://doi.org/10.1371/journal.pone.0029744)（CC BY），回答为根据原文编写的演示内容。

## 从一张结果表开始

1. 打开论文，核对标题和要发送的附件。在阅读侧栏问「这项试验按个人还是按住宿单元随机分组？请给出页码。」
2. 接着问「表 4 的调整后率比 0.57 怎么解释？请结合置信区间说明。」对照 PDF 第 6 页核实。
3. 勾选核实过的回答，点击「存为笔记」。常问的问题可以存为预设。星标设默认，图钉添加快捷标签。点标签会直接发送。

## 功能概览

- **阅读侧栏**　支持中英文界面和按文献保存的对话。支持 PDF 和 Word 附件，实际文件能力取决于服务商与模型。
- **浮窗整理**　选中文献后在浮窗提出整理要求。检查附件改名等变更，只执行你勾选的项目。输入 `/tools` 可查看当前工具。
- **附件复制**　在文献列表右键选择 DeepRead → 复制附件文件。混选会跳过无本地文件的条目。批量复制目前支持 Windows。
- **双语预设**　单篇阅读与浮窗各有自己的预设、默认项和固定顺序。
- 📝 **智能笔记归档**：保存笔记时采用带时间戳的标题；正文为 **HTML 富文本 + 可折叠 Markdown 原文**（便于阅读与以后提取）。
- 🎨 **配套笔记美化**：推荐配合 Zotero 官方 `extensions.zotero.note.css`，样式见下方「配套笔记 CSS」。
- **整理核对**　[查看浮窗示例](launch-kit/v0.12.31/site/zh-CN/organize.png)。示例方案演示改名审核，未实际执行。
- 📖 **PDF 阅读器上下文感知** *(v0.4.0)*：当 Zotero 内置阅读器中打开了某个 PDF，DeepRead 会**自动切换对话上下文**到该 PDF，无论侧边栏选中的是什么条目。标题栏会显示绿色 `📖 阅读器` 标记作为确认。
- 📋 **一键复制消息** *(v0.4.0)*：每条对话消息右上角都有 📋 复制图标，点击即可将内容写入剪贴板，并弹出中英双语成功提示。

## 🛠️ 快速开始

1. 从 [GitHub Releases](https://github.com/shalom-lab/deepread/releases) 下载最新的 `.xpi` 插件文件。
2. 打开 Zotero 的「工具 → 插件」，点击齿轮，选择从文件安装。按提示重启。
3. 在 Zotero 设置的 DeepRead 页面配置 Gemini、OpenAI 或 DeepSeek 的 API Key，并选择模型。Gemini 密钥可从 [Google AI Studio](https://aistudio.google.com/) 获取。
4. 阅读单篇论文无需启用 MCP。插件清单声明最低版本为 Zotero 7.0。实测环境见上方图注。

## 📖 使用指南

### 自动 PDF 提取策略
插件会根据当前状态智能判断分析范围（优先级从高到低）：
- **阅读器中打开了 PDF**：自动使用**正在阅读的 PDF** 作为对话上下文 *(v0.4.0+)*。
- **选中单条 PDF**：精确分析当前文件。
- **选中主文献条目**：自动打包所有子级 PDF 附件（如正文 + 附录）联合分析。
- **无 PDF 附件**：自动降级为基于"标题 + 摘要"进行纯文本对话。

### 会话管理
- **执行预设**：在下拉列表中选择预设（如"深度阅读"），点击"执行"即可一键开始。
- **自由对话**：在底部输入框输入任何问题。
- **复制消息**：点击消息气泡上的 📋 图标，一键复制消息内容到剪贴板。
- **保存结果**：勾选感兴趣的消息，点击工具栏的「存为笔记」。新版笔记上方是排版好的 HTML，文末可展开 **Markdown 原文** 全选复制。

### 🎨 配套笔记 CSS（强烈推荐）

DeepRead 负责把对话存成好看的 HTML；Zotero 笔记编辑器的观感则用官方隐藏偏好美化。两者配套，侧栏对话和笔记阅读会更统一。

1. 打开 `编辑` → `设置` → `高级` → `配置编辑器`
2. 搜索并双击 `extensions.zotero.note.css`
3. 打开仓库里的 [`extras/deepread-note.css`](extras/deepread-note.css)，**全部复制粘贴**进去
4. 确定后 **重启 Zotero**

完整样式如下（与仓库文件同步，可直接复制）：

```css
/* DeepRead 配套笔记样式 — 详见 extras/deepread-note.css */
.primary-editor {
  background: #faf9f7 !important;
  max-width: 42em !important;
  margin: 0 auto !important;
  padding: 18px 28px 48px !important;
  box-sizing: border-box !important;
  line-height: 1.7 !important;
  color: #222 !important;
  font-size: 15px !important;
}

.primary-editor h1 {
  font-size: 1.55em !important;
  font-weight: 700 !important;
  margin: 1.1em 0 0.45em !important;
  padding-bottom: 0.25em !important;
  border-bottom: 1px solid #e6e2dc !important;
  color: #1a1a1a !important;
}

.primary-editor h2 {
  font-size: 1.28em !important;
  font-weight: 700 !important;
  margin: 1em 0 0.4em !important;
  padding-left: 0.45em !important;
  border-left: 3px solid #1e88e5 !important;
  color: #1a1a1a !important;
}

.primary-editor h3 {
  font-size: 1.12em !important;
  font-weight: 650 !important;
  margin: 0.9em 0 0.35em !important;
  color: #1565c0 !important;
}

.primary-editor h4,
.primary-editor h5,
.primary-editor h6 {
  font-size: 1em !important;
  font-weight: 650 !important;
  margin: 0.75em 0 0.3em !important;
  color: #444 !important;
}

.primary-editor p {
  margin: 0 0 0.75em !important;
  text-indent: 0 !important;
}

.primary-editor ul,
.primary-editor ol {
  margin: 0.4em 0 0.85em !important;
  padding-left: 1.5em !important;
}

.primary-editor li {
  margin: 0.2em 0 !important;
}

.primary-editor blockquote {
  margin: 0.7em 0 !important;
  padding: 0.45em 0.85em !important;
  border-left: 3px solid #90caf9 !important;
  background: #f3f7fb !important;
  color: #555 !important;
}

.primary-editor blockquote p {
  margin: 0.25em 0 !important;
}

.primary-editor pre,
.primary-editor code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 0.92em !important;
}

.primary-editor code {
  padding: 0.1em 0.35em !important;
  background: #f0f2f5 !important;
  border-radius: 3px !important;
}

.primary-editor pre {
  margin: 0.7em 0 !important;
  padding: 0.75em 0.9em !important;
  background: #f4f6f8 !important;
  border: 1px solid #e2e8ef !important;
  border-radius: 6px !important;
  white-space: pre-wrap !important;
  overflow-x: auto !important;
}

.primary-editor table {
  border-collapse: collapse !important;
  width: 100% !important;
  margin: 0.8em 0 !important;
  font-size: 0.95em !important;
}

.primary-editor th,
.primary-editor td {
  border: 1px solid #dde3ea !important;
  padding: 0.45em 0.6em !important;
  vertical-align: top !important;
}

.primary-editor th {
  background: #edf3fa !important;
  font-weight: 700 !important;
}

.primary-editor hr {
  border: none !important;
  border-top: 1px solid #e0e0e0 !important;
  margin: 1.1em 0 !important;
}

.primary-editor a {
  color: #1565c0 !important;
  text-decoration: none !important;
  border-bottom: 1px solid rgba(21, 101, 192, 0.28) !important;
}

.primary-editor strong {
  font-weight: 700 !important;
  color: #111 !important;
}

.primary-editor em {
  font-style: italic !important;
  color: #333 !important;
}

.primary-editor details {
  margin: 0.9em 0 !important;
  padding: 0.35em 0.6em !important;
  border: 1px dashed #d7dee7 !important;
  border-radius: 6px !important;
  background: #fff !important;
}

.primary-editor details > summary {
  cursor: pointer !important;
  font-weight: 650 !important;
  color: #1565c0 !important;
  margin-bottom: 0.35em !important;
}

.primary-editor .deepread-md-source,
.primary-editor pre[data-deepread-md="1"] {
  background: #f7f8fa !important;
  border-color: #d9e1ea !important;
}
```

> 也可只打开 [`extras/deepread-note.css`](extras/deepread-note.css) 复制，避免 README 里漏行。旧笔记若仍是纯文本 `<pre>`，需重新「存为笔记」才会是新版 HTML。

### 对话与上下文

可在同一篇论文里连续追问。发送前检查服务商、模型和附件，实际可用上下文受模型限制。再次打开文献时可以接着查看本地保存的记录。

**换电脑继续阅读**　在 A 电脑开启「自动将单条目辅助阅读对话同步为子笔记」。等 Zotero 把带 `DeepRead/AutoSync` 标签的子笔记同步到 B 电脑，再打开对应条目或 PDF。B 电脑会恢复问答，后续追问会带上这些内容。要把新的回复也写回笔记，请在 B 电脑开启同一选项。

已有对话和笔记开头一致时，只补齐笔记中新增的消息。两边分别编辑的内容会各自保留。已清空的本地对话、手动「存为笔记」的副本和浮窗会话不自动导入。旧笔记没有记录模型名称，恢复时仅显示问答。

等待回复时可以切换文献或 PDF 标签页。阅读侧栏会显示后台处理的文献数量，鼠标悬停可查看标题。切回原文献可查看已用时间或回复。若未收到回复，点「重试」即可重新发送同一问题。

### 浮窗工具与外接 MCP

在浮窗输入 `/tools` 或问「你现在支持哪些功能？」即可查看已启用的工具及其来源。查询清单无需模型 API Key。关闭外接 MCP 时，浮窗默认可用 30 个原生工具，支持文献检索、整理、分类与标签、阅读器与标注、笔记、引文、导入导出及统计。问「我装了 Better BibTeX 吗？启用了吗？」或「当前库的附件可写吗？」，即可通过只读工具 `deepread_zotero_info` 查询。[工具与操作对照表](plan.md#v0120-工具对照)

浮窗按任务选择发给模型的工具。例如，「整理选中的附件」默认只提供读取选区、列出附件、生成整理方案和查找工具。直接贴入文字要求润色时，可以省去全部工具。若还要求将润色结果写入笔记，浮窗会提供笔记工具并在写入前请求确认。

运行「条目整理」后，浮窗按条目或附件 ID 显示旧值和建议值。勾选要接受的行，点「执行所选 N 项」才会写入文献库。执行回执分开列出磁盘文件名和 Zotero 显示标题的实际变化，某一步失败时也能看出另一步是否成功。

同一轮里需要确认的外接 MCP 调用也会列在这张清单里，可以展开查看完整参数。执行后，外接工具的回执显示服务返回的内容。遇到超时或断连，会标明执行结果待核实。

在「设置 → DeepRead → MCP 工具」展开「配置外部服务（JSON）」，填写服务方提供的 Streamable HTTP 地址，保存后勾选「DeepRead 调用外部工具」。下面的示例使用本机 Zotero MCP 的默认端口，另一个服务暂时停用。请按实际服务修改地址。

```json
{
  "mcpServers": {
    "zotero": { "url": "http://127.0.0.1:23120/mcp" },
    "research": { "url": "https://example.org/mcp", "enabled": false }
  }
}
```

关闭「DeepRead 调用外部工具」会保留配置，也不影响对外共享。可以保存 `{"mcpServers": {}}` 清空服务列表。

在「设置 → DeepRead → MCP 工具」展开「管理与测试工具」，可查看参数、最近一次调用和耗时，单独停用工具，或输入 JSON 参数测试。测试写入也会显示勾选清单。删除、合并等操作需要主动勾选。

### 从其他应用连接 DeepRead 工具

1. 保持 Zotero 运行，在「设置 → Zotero MCP Plugin」里启用服务器。如果没有这个设置页，先安装 [Zotero MCP 插件](https://github.com/cookjohn/zotero-mcp/releases/latest)。
2. 打开「设置 → DeepRead → MCP 工具」，勾选「其他应用调用 DeepRead 工具」，点「复制地址」。无需勾选「DeepRead 调用外部工具」。
3. 也可以展开「给 AI 助手的连接请求」，点「复制连接请求」，粘贴给同一台电脑上支持 MCP 的助手。使用默认端口时，内容是「请用 Streamable HTTP 连接我本机的 DeepRead MCP（`http://127.0.0.1:23120/mcp`），并列出名称以 `deepread_` 开头的工具。」
4. 如果客户端需要手动配置，在它的 MCP 设置里选择 **Streamable HTTP**，填入本机客户端地址。刷新工具列表，看到 `deepread_` 开头的工具即可确认连接成功。

写工具先返回 `planId` 和各行 ID。客户端提交 `deepread_apply_plan` 后，你在 Zotero 中勾选并执行或取消，客户端再用 `deepread_plan_result` 查看结果。方案五分钟内有效，只能提交一次，完成后的回执保留五分钟。

## 🔐 数据与隐私

对话和预设保存在本机 `deepread.sqlite`。模型服务会收到问题、相关上下文及勾选的附件。启用外部工具后，工具调用还可能向相应服务发送参数。请先核实文献授权、机构要求和服务商的数据政策，尤其是涉及未发表材料或敏感信息时。

## ⚙️ 技术实现细节

### 1. 存储结构与区分
对话和预设保存在 Zotero 数据目录下的 `deepread.sqlite` 中。

- 每段对话占一行，消息按顺序保存为 JSON。单条目对话按顶层条目 ID 关联，条目面板和阅读器共享历史。浮窗对话按会话 ID 独立保存。
- 单条目和浮窗各有一张预设表，分别保留各自的顺序和默认预设。
- 第五张表 `tools` 保存已实现的原生工具目录，可按工具名、领域和浮窗可用性核对。插件启动时按当前版本同步目录，工具的执行函数随插件代码加载。外接 MCP 工具按已启用服务的实时清单发现。
- 升级后首次打开时，插件在同一个事务内导入旧 JSON 并核对记录。旧文件保留在原处，迁移成功后，后续读写使用 SQLite。

### 2. 存入时机
插件采用**即时持久化**策略，确保数据安全：
- **发送时存入**：当你点击“发送”或“执行预设”时，用户的问题会立即追加入历史并写入磁盘。
- **回复时存入**：当 AI 完成回答并渲染到 UI 后，回复内容（包含模型信息）会再次触发写入磁盘。

### 3. UI 实时同步
DeepRead 支持**跨窗口实时同步**：
- 如果你同时打开了主界面的侧边栏和独立的 PDF 阅读器窗口，在一个窗口中进行的对话操作（发送、等待、接收回复）会通过 `data-top-item-id` 标签实时同步映射到所有相关窗口的 UI 上，无需手动刷新。


---

## 💻 开发者 API：无头自动化模式 (Headless / Action Tags)

DeepRead 底层暴露了 `Zotero.DeepRead.runHeadless` 等无头接口，完美支持通过 Zotero 的 **Run JavaScript** 或 **Action Tags** 插件进行批量自动化脚本调用。即使左侧对话面板未打开，依然能后台提取 PDF 并请求大模型。

### 示例 1: 打印所有已存储的预设
在 `工具 -> 开发者 -> 运行 JavaScript` 面板中，执行以下代码查看所有可用预设与提示词：

```javascript
let presets = await Zotero.DeepRead.loadPromptPresets();
let output = "【DeepRead 预设列表】\n" + "=".repeat(40) + "\n";
presets.forEach((p, index) => {
    let mark = index === 0 ? " (默认⭐)" : "";
    output += `序号: [${index}]${mark}\n标签: ${p.name}\n内容: ${p.prompt}\n` + "-".repeat(40) + "\n";
});
return output;
```

### 示例 2: 批量静默总结 (自动建笔记)
框选多篇文献，使用默认预设（预设 [0]）对所有带附件的条目批量发问，并自动生成下级笔记。

```javascript
// 简单的延时函数，防止触发免费 API (如 15 RPM) 的速率限制
const sleep = ms => new Promise(r => Zotero.setTimeout(r, ms));

let items = ZoteroPane.getSelectedItems();
if (items.length === 0) return "请先选中至少一篇文献！";

let presets = await Zotero.DeepRead.loadPromptPresets();
let prompt = presets[0].prompt;

for (let item of items) {
    if (!item.isRegularItem() || item.getAttachments().length === 0) continue;
    
    try {
        // API 签名: runHeadless(item, prompt, saveToHistory, sendHistory)
        // 参数3 (true): 将生成结果写入本地对话历史，之后在侧边栏可见
        // 参数4 (false): 提问时不携带历史上下文 (极速纯净单次提问，省 Token 无干扰)
        let aiResult = await Zotero.DeepRead.runHeadless(item, prompt, true, false);
        
        // 如果你希望将结果额外生成为独立的黄色笔记，取消下方注释放开：
        // let note = new Zotero.Item('note');
        // note.setNote(`【AI 批量处理: ${presets[0].name}】<br/><br/>${aiResult.replace(/\\n/g, '<br/>')}`);
        // note.parentID = item.id;
        // await note.saveTx();

        // 每次跑完强制休息 5 秒钟 (60秒内最多跑12次)，严守 15 RPM 限制
        await sleep(5000);
    } catch (e) {
        Zotero.warn("文章 《" + item.getField("title") + "》 出错: " + e.message);
    }
}
return "所有批量摘要任务已完成！";
```

### 示例 3: 读取选中文献的过往对话记录
如果你想用脚本提取曾经和 AI 聊过的历史记录（例如将某篇文章的完整讨论一键导出），可以使用内部暴露的历史接口：

```javascript
let items = ZoteroPane.getSelectedItems();
if (items.length === 0) return "请先选中一篇文献！";

let targetItem = items[0];
// 获取该文献的所有底层对话记录
let histData = Zotero.DeepRead._getOrCreateHistory(targetItem);

let output = `【文献: ${targetItem.getField('title')}】 的历史对话共 ${histData.history.length} 条:\n\n`;
histData.history.forEach((msg, idx) => {
    let roleName = msg.role === 'user' ? '🧑‍💻 User' : '🤖 AI';
    output += `[${idx + 1}] ${roleName}:\n${msg.content}\n` + "-".repeat(30) + "\n";
});
return output;
```

### 示例 4: 批量清理由于 AI 未回复产生的孤立提问
如果你在批量处理时因为网络或 API 欠费导致 AI 没回复，本地会留下只有提问没有回答的“孤立记录”。可以使用此脚本一键清理选中的条目：

```javascript
let items = ZoteroPane.getSelectedItems();
let count = 0;

for (let item of items) {
    if (!item.isRegularItem()) continue;
    
    // 获取该条目的历史记录主键
    let key = Zotero.DeepRead._getHistoryKey(item);
    // 获取历史数据
    let histData = Zotero.DeepRead._getOrCreateHistory(item);
    
    // 判定条件：历史记录只有 1 条，且该条记录是用户发送的（说明 AI 还没回或者失败了）
    if (histData.history.length === 1 && histData.history[0].role === 'user') {
        Zotero.DeepRead.chatHistory.delete(key);
        count++;
    }
}

if (count > 0) {
    // 统一执行一次磁盘同步
    await Zotero.DeepRead.saveChatHistory();
    return `成功清理了 ${count} 条由于 AI 未回复而产生的孤立提问记录。`;
}

return "未发现符合条件的孤立记录。";
```


---

## 📋 更新日志

### v0.7.3
- 🚜 **移除单开模式**：由于 Zotero 对该特性的底层支持并不完善，现已将其移除，以保证核心功能的稳定性。

### v0.7.2
- 🚜 **移除 CAJ 格式支持**：移除了不稳定的 CAJ 文件解析逻辑，精简代码，专注于质量更高的 PDF 与 Word 附件直投。
- 🐛 **UI 渲染修复**：修复了在主界面与 PDF 阅读器并存时，设置面板“当前配置”状态框可能出现的显示冲突。

### v0.7.1
- ✨ **跨窗口同步**：实现了聊天记录与加载状态在主界面和独立 PDF 窗口之间的实时双向同步。
- ✨ **阅读器模式增强**：彻底修复了独立 PDF 窗口下无法识别当前文献及预设列表加载失败的问题。
- ✨ **数据自动迁移**：支持将旧版本挂载在附件 ID 下的对话记录自动合并到父条目下，确保升级后记录不丢失。
- ✨ **交互优化**：右键菜单新增“重新发送”功能，支持对失败的提问进行快捷补发；优化了预设列表的选择状态与按钮联动。


### v0.7.0
- ✨ **Developer API**: 隆重推出“无头模式（Headless API）”，为高级用户和第三方插件（如 Action Tags / Run JS）提供完整的批量处理底层接口支持！
- 🔧 支持通过 API 自由切换是否持久化生成笔记、是否向 AI 添加历史对话上下文，极大提高了第三方扩展调用插件的灵活性。

### v0.6.6
- [UI] **侧边栏优化**：对超长附件文件名进行了防溢出处理，超过 30 字符自动截断，但智能保留 `[PDF]` 等后缀，防止界面撑爆。
- [UI] **预设下拉框界面优化**：限制过长的预设名字长度，超过30字符则截断，避免侧边栏宽度被拉伸。

### v0.6.5
- [UI] **实时配置透明化**：在设置页底部增加“当前配置”展示区，直观看到正在生效的模型、温度与 Token。
- [Model] **Gemini 3.1 默认化**：全平台初始默认模型统一为 `gemini-3.1-flash-lite-preview`。
- [Chat] **历史溯源**：AI 回复增加模型名称标注，每条回复及其历史记录均可追溯具体的调用模型。
- [Bugfix] **配置同步加固**：修复从全局设置切换模型后，工作面板偶尔存在时延或残留旧模型的问题。
- [UI] **设置页优化**：增加 API 实时额度查询链接及更多视觉微调。

### v0.6.2
- 🎨 **新增插件图标**：为 Zotero 插件管理器增加了正式的 Logo 图标支持。
- 📝 **描述优化**：精简并优化了插件的描述信息，更清晰地展示多格式支持特性。

### v0.6.1
- ✨ **模型列表深度适配**：根据 Google AI Studio 免费层级最新配额，优化了模型选择列表。
- ✨ **新增高额度模型**：加入 **gemini-3.1-flash-lite (500次/日)**、**gemma-4-31b (1500次/日)** 等高性价比型号。
- ✨ **内置配额提示**：设置界面直接显示各模型的每日免费额度，方便用户管理资源。
- ✨ **更聪明的默认值**：将默认模型设为 `gemini-3.1-flash-lite`，兼顾速度与稳定性。

### v0.6.0
- ✨ **多格式支持**：新增对 **Word (.doc, .docx)** 格式附件的支持，自动识别并投喂给 AI。
- ✨ **右键菜单交互**：消息新增右键菜单，支持单条“存为笔记”、“存为预设”、“折叠/展开”及“删除”。
- ✨ **消息折叠功能**：每条消息可独立折叠/展开，工具栏新增一键切换全局折叠状态。
- ✨ **笔记命名优化**：存为笔记时采用 `AI 阅读笔记 - 日期时间` 格式，正文增加文献关联。
- ✨ **预设管理升级**：新增“设为默认”功能，修复了跨页面的预设列表实时刷新延迟。
- 🛠️ **UI 精简与交互**：移除了冗余按钮，增加了批量删除前的二次确认弹窗，修复了 Zotero 设置页的模型选中同步 Bug。

### v0.5.1
- 🎨 优化了 UI 加载动画，移除了重复的沙漏图标。
- 🐛 修复了右键菜单在某些 Zotero 窗口环境下 'doc.body is null' 的报错。

### v0.5.0
- ✨ 初步引入对 Word 附件的识别能力。
- ✨ 实现了基础的消息折叠交互。
- ✨ **PDF 阅读器上下文感知**：自动检测 Zotero 阅读器中当前打开的 PDF，并将其作为对话上下文，标题栏显示 `📖 阅读器` 徽章确认。
- ✨ **消息一键复制**：每条对话消息新增 📋 复制图标，支持中英双语剪贴板反馈。
- 🐛 **修复**：阅读器模式下"删除选中"、"存为笔记"、"存为预设"等操作现在可以正确识别勾选状态（原因：跨文档 `getElementById` 找到了错误节点）。
- 🐛 **修复**：阅读器模式下新发送的消息和加载指示器现在可以正确显示在聊天面板中（原因：消息被追加到了错误的文档上下文）。

### v0.2.0
- ✨ 为每条消息气泡添加了 📋 复制图标。

### v0.1.0
- 🎉 首次发布：对话、预设管理、历史持久化、一键转笔记。

---

## 🤝 参与贡献

如果你在使用过程中发现 Bug 或有任何功能建议，欢迎提交 [Issue](https://github.com/shalom-lab/deepread/issues) 或 [Pull Request](https://github.com/shalom-lab/deepread/pulls)。

## 📜 许可证

项目在 [package.json](package.json) 中声明采用 MIT 许可。

---
<p align="center">Made with ❤️ for Academic Research</p>
