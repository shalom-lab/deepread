<h1 align="center"><img src="images/logo.svg" width="48" height="48" alt=""><br>DeepRead for Zotero</h1>

<p align="center"><strong>AI 陪你精读科研论文</strong></p>

<p align="center">
  <a href="https://github.com/shalom-lab/deepread/releases/latest"><strong>下载插件</strong></a> ·
  <a href="https://shalom-lab.github.io/deepread/zh-CN/">官网</a> ·
  <a href="https://shalom-lab.github.io/deepread/zh-CN/#video">视频演示</a> ·
  <a href="#mcp">MCP</a> ·
  <a href="README.md">English</a>
</p>

在 Zotero 里对照 PDF 追问研究方法，读懂图表里的数字，把核实过的回答存为笔记。读完一批论文后，用浮窗整理文献，或通过 MCP 连接常用的 AI 助手。

[![Zotero 中的论文和阅读侧栏，示例回答区分了参与者和随机化单位](launch-kit/v0.12.31/site/zh-CN/reader.png)](launch-kit/v0.12.31/site/zh-CN/reader.png)

*每篇文献单独保存对话，切回来就能接着问。* [放大侧栏](launch-kit/v0.12.31/site/zh-CN/answer.png) · [完整案例](launch-kit/v0.12.31/site/zh-CN/article.md)

图示来自 Windows 上的 Zotero 10.0.8 与 DeepRead v0.12.31。回答依据 [Aiello 等的论文](https://doi.org/10.1371/journal.pone.0029744)（CC BY）编写，供演示使用。

## 🛠️ 快速开始

1. 从 [GitHub Releases](https://github.com/shalom-lab/deepread/releases/latest) 下载最新的 `.xpi` 插件文件。
2. 打开 Zotero 的「工具 → 插件」，点击齿轮，选择从文件安装。按提示重启。
3. 在 Zotero 设置的 DeepRead 页面配置 Gemini、OpenAI 或 DeepSeek 的 API Key，并选择模型。Gemini 密钥可从 [Google AI Studio](https://aistudio.google.com/) 获取。
4. 阅读单篇论文无需启用 MCP。插件清单声明最低版本为 Zotero 7.0。实测环境见上方图注。

**无需密钥也能检查安装。** 打开 DeepRead 浮窗，输入 `/tools`。看到按来源分组的工具清单，就说明浮窗已经可用。

## 从一张结果表开始

打开[这篇开放获取的流感试验](https://doi.org/10.1371/journal.pone.0029744)的 PDF，在阅读侧栏核对附件。确认允许发送后，试着问下面这个问题。

> 这项试验是按人还是按住宿单元随机分组？请区分参与人数和随机化单位数，并标明页码。

对照 PDF 第 2 页，确认 **1,178 名参与者，37 个住宿单元随机分组**。再追问表 4 的调整后率比 0.57，对照第 6 页的置信区间。勾选核实过的回答，点「存为笔记」，在原文献下查看子笔记。

## 功能概览

| 你要做的事 | 在 DeepRead 里怎么做 |
| --- | --- |
| 逐篇提取研究信息 | 把研究设计、样本量和主要结局写进同一条预设。用图钉固定后逐篇点击发送，星标设默认项。 |
| 在别的电脑上接着问 | 开启自动阅读笔记，等 Zotero 同步子笔记。另一台电脑打开同一条目便能恢复对话。[同步条件](#对话与上下文) |
| 核对图表和高亮 | 在浮窗指定已打开 PDF 的页码，获取该页文字或页图。列出标注后可跳回原处。页图需要支持图像的模型。 |
| 清理题录和附件 | 有 DOI 或 PMID 时可用 Crossref 或 PubMed 核对题名。[预览改名方案](launch-kit/v0.12.31/site/zh-CN/organize.png)，只执行勾选的改动。合并重复项前可比较记录、指定主条目。 |
| 带着笔记去写作 | 右键选择「DeepRead → 复制文件」。Windows 可混选本地 PDF 和笔记，笔记变成临时 Markdown 文件。其他系统一次复制一个文件。 |
| 准备引文和书目 | 让浮窗用已安装的 CSL 样式生成引文，或导入、导出 RIS 和 BibTeX。 |
| 连接外部助手 | [双向 MCP](#mcp) 可让浮窗调用外部工具，也可让本机助手在你审核后修改文库。 |

浮窗默认有 30 个内置工具。[复制示例提问](https://shalom-lab.github.io/deepread/zh-CN/#tasks) · [工具与操作对照](plan.md#v0120-工具对照) · [实机测试范围](docs/tool-compatibility.md)

## 📖 使用指南

### 自动 PDF 提取策略

阅读器默认勾选当前 PDF。选中父条目时默认勾选支持的附件，选中单个附件时默认只勾选该文件。发送前可以取消勾选，全部取消时只用题名和摘要等文本信息。PDF 和 Word 的实际支持取决于服务商和模型。

### 会话管理

阅读侧栏和浮窗各自保存预设和固定顺序。点「填入」先修改，点快捷标签直接发送。消息栏可复制单条回答。只选择父条目来复制文件时，仅收集本地附件，要导出笔记请明确选中它。

### 🎨 笔记样式

在 DeepRead 浮窗或阅读侧栏的「设置」中点击「应用笔记样式」。本机所有 Zotero 笔记会使用[配套样式](extras/deepread-note.css)，无需重启。点击「移除笔记样式」即可保留其他自定义样式，去掉 DeepRead 的排版。

插件保存后会读回设置并核对。要手动查看，请打开 Zotero 设置 → 高级 → 设置编辑器，搜索 `extensions.zotero.note.css`。插件添加的样式以 `/* DeepRead:note-style */` 开头。

插件更新时只替换由按钮添加、且没有手动修改过的样式。自定义 CSS 可写在 DeepRead 样式区块之外。样式切换不会改写笔记内容，也不会删除旧笔记中的 Markdown 附录。

### 对话与上下文

可在同一篇论文里连续追问。发送前检查服务商、模型和附件，实际可用上下文受模型限制。再次打开文献时可以接着查看本地保存的记录。

**换电脑继续阅读**　两台电脑都需使用 DeepRead 0.12.33 或更新版本来恢复新版笔记。在 A 电脑开启「自动将单条目辅助阅读对话同步为子笔记」。等 Zotero 把带 `DeepRead/AutoSync` 标签的子笔记同步到 B 电脑，再打开对应条目或 PDF。B 电脑会恢复问答，后续追问会带上这些内容。要把新的回复也写回笔记，请在 B 电脑开启同一选项。

已有对话和笔记开头一致时，只补齐笔记中新增的消息。两边分别编辑的内容会各自保留。已清空的本地对话、手动「存为笔记」的副本和浮窗会话不自动导入。旧笔记没有记录模型名称，恢复时仅显示问答。

等待回复时可以切换文献或 PDF 标签页。阅读侧栏会显示后台处理的文献数量，鼠标悬停可查看标题。切回原文献可查看已用时间或回复。若未收到回复，点「重试」即可重新发送同一问题。

## MCP

在「设置 → DeepRead → MCP 工具」中，两种连接方向可以单独开启。阅读单篇论文和使用内置工具都无需连接 MCP。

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
提问和回复分别保存。
- **发送时存入**：当你点击“发送”或“执行预设”时，用户的问题会立即追加入历史并写入磁盘。
- **回复时存入**：当 AI 完成回答并渲染到 UI 后，回复内容（包含模型信息）会再次触发写入磁盘。

### 3. UI 实时同步
同一篇文献在不同窗口共享对话。
- 如果你同时打开了主界面的侧边栏和独立的 PDF 阅读器窗口，在一个窗口中进行的对话操作（发送、等待、接收回复）会通过 `data-top-item-id` 标签实时同步映射到所有相关窗口的 UI 上，无需手动刷新。


---

## 从源码构建

在仓库根目录使用 Node.js 22。安装插件的用户可以跳过此步骤。

```sh
npm install
node --test tests/*.test.cjs
npm run build
```

生成的 `deepread-v<版本号>.xpi` 位于仓库根目录。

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
示例用第一条预设向模型发送题名、摘要等信息，保存到阅读历史。要附带文件，请将允许发送的附件 ID 数组作为第五个参数传入。额外创建子笔记的代码默认注释。

```javascript
// 请按所用服务商的频率限制调整间隔。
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

        // 每次成功后间隔 5 秒。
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

[近期版本与安装包](https://github.com/shalom-lab/deepread/releases) · 下方保留早期版本记录。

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
