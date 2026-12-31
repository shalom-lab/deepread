<h1 align="center"><img src="images/logo.svg" width="48" height="48" alt=""><br>DeepRead for Zotero</h1>

<p align="center"><strong>Read research papers with AI</strong></p>

<p align="center">
  <a href="https://github.com/shalom-lab/deepread/releases/latest"><strong>Download</strong></a> ·
  <a href="https://shalom-lab.github.io/deepread/">Website</a> ·
  <a href="https://shalom-lab.github.io/deepread/#video">Demo</a> ·
  <a href="#mcp">MCP</a> ·
  <a href="README_zh.md">简体中文</a>
</p>

Ask about the methods, interpret tables and save verified answers as notes beside your PDF in Zotero. Organize your library in the floating panel or connect your AI assistant through MCP.

[![A Zotero PDF and a sample reply distinguishing participants from units of randomization](launch-kit/v0.12.31/site/en/reader.png)](launch-kit/v0.12.31/site/en/reader.png)

*Each paper keeps its own conversation. Come back and pick up where you left off.* [View sidebar](launch-kit/v0.12.31/site/en/answer.png) · [Full case study](launch-kit/v0.12.31/site/en/article.md)

Captured with DeepRead v0.12.31 in Zotero 10.0.8 on Windows. The example answer was prepared from [Aiello et al.](https://doi.org/10.1371/journal.pone.0029744) (CC BY).

## 🛠️ Quick Start

1. Download the latest `.xpi` from [GitHub Releases](https://github.com/shalom-lab/deepread/releases/latest).
2. Open Zotero’s plugin manager under Tools. Use the gear menu to install from file. Restart if prompted.
3. In Zotero settings, open DeepRead and configure an API key for Gemini, OpenAI or DeepSeek. Select your model. For Gemini, see [Google AI Studio](https://aistudio.google.com/).
4. Reading a paper works without MCP. The manifest declares a minimum Zotero version of 7.0. See the screenshot caption for the tested environment.

**Check your installation without a key.** Open the floating panel and enter `/tools`. A list of tools grouped by source confirms that the panel is ready.

## Start with a results table

Open the PDF of [this open-access influenza trial](https://doi.org/10.1371/journal.pone.0029744) and check the selected attachment. Confirm you can send it to your provider, then try this question.

> Did the trial randomize individuals or residence houses? Give the number of participants, the number of units randomized and the page reference.

Check page 2 for **1,178 participants and 37 randomized residence houses**. Ask about the adjusted rate ratio of 0.57 in Table 4 and verify its confidence interval on page 6. Select the answers you checked, click **Save to Note** and look for a child note under the paper.

## Features

| Task | How to do it |
| --- | --- |
| Extract the same fields across papers | Save study design, sample size and outcome as one prompt. Pin it for one-click sending or star it as the default. |
| Continue on another computer | Enable automatic reading notes. After Zotero syncs the child note, reopen the item to [restore the conversation](#conversation-history). |
| Check figures and highlights | Use floating chat to read a page of an open PDF, list annotations or jump to a highlight. Page images require a compatible model. |
| Clean up records and files | Check titles against Crossref or PubMed using a DOI or PMID. [Review filenames](launch-kit/v0.12.31/site/en/organize.png) before applying selected changes. Compare duplicates and choose the primary item before merging. |
| Take notes into writing | Right-click and select **DeepRead → Copy Files**. On Windows, copy local PDFs and selected notes together. Notes become temporary Markdown files. Other platforms copy one file at a time. |
| Prepare references | Use an installed CSL style for in-text citations and bibliographies, or import and export RIS and BibTeX. |
| Connect an assistant | [MCP](#mcp) lets floating chat use external services or lets another assistant propose edits for local review. |

Floating chat includes 30 built-in tools by default. [Try the prompts](https://shalom-lab.github.io/deepread/#tasks) · [Tool list](plan.md#v0120-工具对照) · [Tested configurations](docs/tool-compatibility.md)

## 📖 Usage Guide

### Automatic PDF Packing

The reader selects the open PDF by default. Selecting a parent item checks supported attachments, while selecting a single attachment checks just that file. Uncheck all files to use item text such as the title and abstract. PDF and Word support depends on your provider and model.

### Interaction

The reading and floating panels keep separate presets and pin orders. Fill inserts text for editing, while a pinned shortcut sends immediately. Use the copy icon on a message to copy its text. Copying a parent item collects only local attachments, so select notes explicitly to export them.

### 🎨 Note style

Open **Settings** in the floating panel or **Presets** in the reading panel and click **Apply note style**. The [stylesheet](extras/deepread-note.css) applies to all Zotero notes on this device without restarting Zotero. **Remove note style** removes only DeepRead's styling.

DeepRead reads the saved preference back to verify it. To inspect it yourself, open Zotero Settings → Advanced → Config Editor and search for `extensions.zotero.note.css`. The plugin's block starts with `/* DeepRead:note-style */`.

DeepRead updates the style on upgrade only if you applied it with the button and left the managed block intact. Put other custom CSS outside that block. Changing styles leaves note content intact, including Markdown appendices in older notes.

### Conversation history

Ask follow-up questions about the same paper. Check the provider, model and selected attachments before sending. Context limits depend on the model. Reopening an item restores its saved conversation.

**Continue on another computer.** Use DeepRead 0.12.33 or later on both computers to restore notes in the new format. Enable automatic reading notes on the first computer. Once Zotero syncs the child note tagged `DeepRead/AutoSync`, open the same item or PDF on the second computer. DeepRead restores the conversation and includes it in follow-up questions. Enable automatic reading notes there too to write new replies back to the note.

DeepRead appends missing messages when the note extends the local chat. If the histories diverge, it keeps them separate. It skips explicitly cleared chats, manual snapshots and floating conversations. Older notes lack model names, so only the questions and answers are restored.

You can switch papers or PDF tabs while waiting for a reply. Hover over the background count in the reading panel to see which papers are still active. Return to the original paper to see the elapsed time or the reply. If the request fails, select **Retry** to send the same question again.

## MCP

The two switches in **Settings → DeepRead → MCP Tools** are independent. Reading a paper and using built-in tools work without MCP.

### Use external tools in DeepRead

In **Settings → DeepRead → MCP Tools**, expand **Configure external services (JSON)**. Use the Streamable HTTP URL supplied by each service, save the configuration and enable **Use external tools in DeepRead**. This lets floating chat call those services. Tool sharing is independent.

### Connect an MCP client to DeepRead

1. Keep Zotero running. In **Settings → Zotero MCP Plugin**, enable the server. Install the [Zotero MCP plugin](https://github.com/cookjohn/zotero-mcp/releases/latest) if that settings pane is missing.
2. In **Settings → DeepRead → MCP Tools**, enable **Share DeepRead tools with other apps**. Use **Copy URL** to copy the current local address. **Use external tools in DeepRead** can stay off.
3. Expand **Connection request for your AI assistant**, copy the request, and paste it into an MCP-capable assistant on this computer. With the default port it reads “Please connect to my local DeepRead MCP service at `http://127.0.0.1:23120/mcp` using Streamable HTTP and list the tools whose names start with `deepread_`.”
4. If the client requires manual setup, select **Streamable HTTP** in its MCP settings and enter the local client URL. Refresh the tool list and look for names starting with `deepread_` to verify the connection.

For example, ask your assistant to find papers with a particular tag. For edits, DeepRead returns a single-use plan valid for five minutes. The client calls `deepread_apply_plan`, you review the requested rows in Zotero, and the client retrieves a receipt with `deepread_plan_result`. The receipt remains available for five minutes after completion.

Floating chat offers tools according to the task. A request to rewrite text may use no tools. Saving that text as a note requires review. Inspect or disable individual tools in **Settings → DeepRead → MCP Tools**.

## 🔐 Data & Privacy

DeepRead stores chats and presets locally in `deepread.sqlite`. Your configured model provider receives questions, relevant context and selected files. External tools can also send arguments to their services. Check file permissions, institutional requirements and provider policies before sending sensitive or unpublished material.

## Build from source

Run these commands from the repository root with Node.js 22. Skip this section if you use the release XPI.

```sh
npm install
node --test tests/*.test.cjs
npm run build
```

The build writes `deepread-v<version>.xpi` to the repository root.

## 💻 Developer API: Headless Automation Mode

DeepRead exposes internal APIs such as `Zotero.DeepRead.runHeadless`, perfectly enabling batch automation scripts through Zotero's built-in **Run JavaScript** or integrations with plugins like **Action Tags**. It extracts text and prompts the AI seamlessly in the background without requiring the UI pane to be open.

### Example 1: View Configured Presets
In `Tools -> Developer -> Run JavaScript`, execute this snippet to fetch all your saved presets:

```javascript
let presets = await Zotero.DeepRead.loadPromptPresets();
let output = "【DeepRead Presets】\n" + "=".repeat(40) + "\n";
presets.forEach((p, index) => {
    let mark = index === 0 ? " (Default⭐)" : "";
    output += `Index: [${index}]${mark}\nName: ${p.name}\nPrompt: ${p.prompt}\n` + "-".repeat(40) + "\n";
});
return output;
```

### Example 2: Batch Summarization (Auto-Creates Notes)
This example sends item text such as the title and abstract with the first preset and saves replies in reading history. To include files, pass the permitted attachment IDs as the fifth argument. The extra child note code is commented out by default.

```javascript
// Adjust the interval to your provider’s rate limits.
const sleep = ms => new Promise(r => Zotero.setTimeout(r, ms));

let items = ZoteroPane.getSelectedItems();
if (items.length === 0) return "Please select at least one item!";

let presets = await Zotero.DeepRead.loadPromptPresets();
let prompt = presets[0].prompt;

for (let item of items) {
    if (!item.isRegularItem() || item.getAttachments().length === 0) continue;
    
    try {
        // API Signature: runHeadless(item, prompt, saveToHistory, sendHistory)
        // Param 3 (true): Sync results to the chat history panel naturally
        // Param 4 (false): Do NOT send previous history to the AI (Fast, clean extraction saving tokens)
        let aiResult = await Zotero.DeepRead.runHeadless(item, prompt, true, false);
        
        // If you want to automatically generate a Zotero child note as well, uncomment the following lines:
        // let note = new Zotero.Item('note');
        // note.setNote(`【AI Batch Processing: ${presets[0].name}】<br/><br/>${aiResult.replace(/\\n/g, '<br/>')}`);
        // note.parentID = item.id;
        // await note.saveTx();

        // Pause for 5 seconds between requests (max 12 requests per minute)
        await sleep(5000);
    } catch (e) {
        Zotero.warn("Item 《" + item.getField("title") + "》 failed: " + e.message);
    }
}
return "Batch task completed!";
```

### Example 3: Read Specific Item Chat History
If you want to extract past conversations you had with the AI regarding a specific item, you can access the internal history arrays programmatically:

```javascript
let items = ZoteroPane.getSelectedItems();
if (items.length === 0) return "Please select an item!";

let targetItem = items[0];
// Fetch the raw dialogue records
let histData = Zotero.DeepRead._getOrCreateHistory(targetItem);

let output = `【Item: ${targetItem.getField('title')}】 has ${histData.history.length} messages:\n\n`;
histData.history.forEach((msg, idx) => {
    let roleName = msg.role === 'user' ? '🧑‍💻 User' : '🤖 AI';
    output += `[${idx + 1}] ${roleName}:\n${msg.content}\n` + "-".repeat(30) + "\n";
});
return output;
```

---

## 📋 Changelog

[Recent releases](https://github.com/shalom-lab/deepread/releases) · Historical notes below.

### v0.7.3
- 🚜 **Removed Single PDF Mode**: This feature has been removed due to unstable underlying support in Zotero, ensuring a more reliable core experience.

### v0.7.2
- 🚜 **Removed CAJ Support**: Removed unstable CAJ file parsing logic to focus on high-quality PDF and Word integration.
- 🐛 **UI Rendering Fix**: Resolved potential display conflicts in the "Current Config" panel across different window states.

### v0.7.1
- ✨ **Cross-window Sync**: Real-time synchronization of chat logs and loading states between the main interface and independent PDF windows.
- ✨ **Enhanced Reader Mode**: Fixed document identification and preset loading issues in independent PDF windows.
- ✨ **Auto Migration**: Legacy chat records are now automatically migrated to parent bibliographical items.
- ✨ **Interaction Improvements**: Added "Resend" to the context menu and optimized preset list management.

### v0.7.0
- ✨ **Developer API**: Introduced the "Headless Automation Mode", allowing power users and 3rd-party plugins (like Action Tags / Run JS) to execute DeepRead's capabilities in the background.
- 🔧 Added precise API toggle controls (`saveToHistory` and `sendHistory`) for maximum scriptability and API rate-limit optimization.

### v0.6.6
- [UI] **Attachment Rendering**: Truncated long attachment titles to 30 characters in the sidebar to prevent layout stretching, while intelligently preserving file extensions (e.g., `... [PDF]`).
- [UI] **Preset Name Rendering**: Truncated long preset names in dropdowns and management lists to 30 characters to prevent sidebar stretching.

### v0.6.5
- [UI] **Config Transparency**: Added a "Current Config" panel in the settings tab to display active Model, Temp, and Tokens.
- [Model] **Gemini 3.1 Default**: Standardized the initial default model to `gemini-3.1-flash-lite-preview` across the plugin.
- [Chat] **Historical Stamps**: AI responses now include labels with the model name, tracked in chat history.
- [Bugfix] **Sync Hardening**: Improved preference synchronization to ensure instant model switching without latency.
- [UI] **Settings Refinement**: Added a quick link to check API quotas and optimized footer styling.

### v0.6.2
- 🎨 **Plugin Icons**: Added official logo support for the Zotero Add-ons Manager.
- 📝 **Description Optimization**: Refined the plugin description to better reflect multi-format support.

### v0.6.1
- ✨ **Quota-Aware Model Selection**: Re-organized model list based on latest Google AI Studio Free Tier RPD (Requests Per Day) limits.
- ✨ **New High-Quota Models**: Added **gemini-3.1-flash-lite (500 RPD)**, **gemma-4-31b (1500 RPD)**, and others.
- ✨ **UI Guidance**: Integrated quota labels directly in the settings dropdown for easy resource management.
- ✨ **Optimized Defaults**: Set `gemini-3.1-flash-lite` as the new default for the best free-tier experience.

### v0.6.0
- ✨ **Multi-format Support**: Added support for **Word (.doc, .docx)** attachments.
- ✨ **Context Menu**: Added right-click menu for messages, supporting individual "Save as Note," "Save as Preset," and "Delete."
- ✨ **Collapsible Messages**: Individual messages can be folded/unfolded. New toolbar toggle for global state.
- ✨ **Note Naming**: Saved notes now use `AI Reading Note - Date Time` format with linked item info.
- ✨ **Preset Upgrades**: Added "Set as Default" for presets and fixed real-time list sync across tabs.
- 🛠️ **UI Refinement**: Steamlined toolbar by removing redundant buttons, added confirmation dialogs for bulk deletions, and fixed model selection sync bug in settings.

### v0.5.1
- 🎨 Optimized loading animations and removed redundant indicators.
- 🐛 Fixed right-click menu error ('doc.body is null') in specific Zotero window environments.

### v0.5.0
- ✨ Initial support for Word attachments.
- ✨ Implemented basic message folding.

### v0.4.0
- ✨ **PDF Reader Context Detection**: Auto-detects the currently open PDF in Zotero's reader and uses it as the chat context, overriding the library selection. Displays a `📖 Reader` badge as confirmation.
- ✨ **Copy Button**: Added a 📋 copy icon to each message bubble with bilingual clipboard feedback.
- 🐛 **Fix**: Delete / Save to Note / Save as Preset now correctly detect checked messages in reader mode (was using stale `getElementById` across document contexts).
- 🐛 **Fix**: New messages and the loading indicator now correctly render in the reader tab's chat panel (was appending to the wrong document context).

### v0.2.0
- ✨ Added copy icon to each message bubble for quick clipboard access.

### v0.1.0
- 🎉 Initial release: chat, preset management, history persistence, and Save to Note.

---

## 🤝 Contributing

If you find a bug or have a suggestion, feel free to open an [Issue](https://github.com/shalom-lab/deepread/issues) or submit a [Pull Request](https://github.com/shalom-lab/deepread/pulls).

## 📜 License

The project declares the MIT license in [package.json](package.json).

---
<p align="center">Made with ❤️ for Academic Research</p>
