// node tests/attachment-clipboard-smoke.cjs "C:\Program Files\Zotero\zotero.exe"
const fs = require("node:fs");
const path = require("node:path");
const { samplePDF } = require("./reader-smoke.cjs");
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const report = { host: Zotero.version, checks: [] };
	try {
		await Zotero.uiReadyPromise;
		if (Services.dirsvc.get("ProfD", Ci.nsIFile).path !== PathUtils.join(dir, "profile")) throw Error("Unexpected profile");
		const dr = Zotero.DeepRead;
		dr.log = message => { (report.diagnostics ||= []).push(message); };
		dr.rootURI = Services.io.newFileURI(Zotero.File.pathToFile(dir)).spec + "/";
		await Zotero.Libraries.get(Zotero.Libraries.userLibraryID).waitForDataLoad("item");
		const item = await Zotero.Attachments.importFromFile({ file: PathUtils.join(dir, "附件 sample.pdf"), libraryID: Zotero.Libraries.userLibraryID });
		const win = Zotero.getMainWindow();
		await win.ZoteroPane.selectItem(item.id);
		dr._installOrganizeMenus(win);
		const parent = win.document.getElementById("zotero-itemmenu");
		const state = dr._attachmentMenus.get(win);
		await state.refresh({ target: parent });
		const menu = win.document.getElementById("deepread-menuitem-organize");
		const copy = win.document.getElementById("deepread-menuitem-copy-file");
		if (menu.localName !== "menu" || copy.parentNode.parentNode !== menu || copy.disabled || menu.hidden) throw Error("Attachment submenu unavailable");
		report.checks.push("native XUL submenu enabled for a local PDF");
		parent.openPopup(win.document.documentElement, "after_start", 0, 0, false, false);
		await Zotero.Promise.delay(200);
		await state.refresh({ target: parent });
		const icon = menu.querySelector(".menu-icon, .menu-iconic-icon");
		if (!icon || icon.getBoundingClientRect().width < 1 || win.getComputedStyle(icon).display === "none") throw Error("Menu icon not visible");
		if (!win.getComputedStyle(menu).listStyleImage.includes("icon16.png")) throw Error("Brain icon not assigned");
		const image = new win.Image();
		image.src = menu.getAttribute("image");
		await image.decode();
		if (!image.naturalWidth) throw Error("Brain image did not load");
		parent.hidePopup();
		report.checks.push("brain icon loads and occupies a visible icon slot in the native popup");
		const errors = [];
		let completions = 0;
		const originalCopy = dr._copyAttachmentFiles.bind(dr);
		dr._copyAttachmentFiles = async items => { const count = await originalCopy(items); completions++; return count; };
		dr.showAlert = (title, message) => errors.push(message);
		const copySelection = async () => {
			const before = completions;
			parent.openPopup(win.document.documentElement, "after_start", 0, 0, false, false);
			menu.open = true;
			await Zotero.Promise.delay(200);
			await state.refresh({ target: parent });
			if (copy.disabled) throw Error("Copy command is disabled");
			await new Promise((resolve, reject) => {
				const timer = setTimeout(() => reject(Error("Native menu command not dispatched")), 5000);
				copy.addEventListener("command", () => { clearTimeout(timer); resolve(); }, { once: true, capture: true });
				copy.parentNode.activateItem(copy);
			});
			for (let i = 0; i < 400 && state.busy; i++) await Zotero.Promise.delay(50);
			if (state.busy || errors.length) throw Error("Copy menu command failed: " + errors.join("; "));
			if (completions !== before + 1) throw Error("Menu command did not finish copying");
			parent.hidePopup();
		};
		await copySelection();
		const expected = await item.getFilePathAsync();
		const { Subprocess } = ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");
		const readFiles = async (paste = false) => {
			const output = PathUtils.join(dir, "clipboard-read.txt");
			await IOUtils.remove(output, { ignoreAbsent: true });
			const proc = await Subprocess.call({ command: "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
				arguments: ["-NoProfile", "-NonInteractive", "-STA", "-WindowStyle", "Hidden", "-File", PathUtils.join(dir, "read-clipboard.ps1"), ...(paste ? ["-Paste"] : [])] });
			if ((await proc.wait()).exitCode !== 0) throw Error("Native clipboard reader failed: " + await proc.stderr.readString());
			const encoded = await IOUtils.readUTF8(output);
			return new TextDecoder().decode(Uint8Array.from(atob(encoded.trim()), c => c.charCodeAt(0))).split("\n");
		};
		const singlePaths = await readFiles();
		if (JSON.stringify(singlePaths) !== JSON.stringify([expected])) throw Error("Single native file clipboard mismatch");
		report.checks.push("Windows FileDropList contains the exact PDF path including Unicode and spaces");
		const second = await Zotero.Attachments.linkFromFile({ file: PathUtils.join(dir, "备注 ' $(literal) 文本.txt"), libraryID: item.libraryID });
		await win.ZoteroPane.selectItems([item.id, second.id]);
		await state.refresh({ target: parent });
		if (copy.disabled || menu.hidden || !copy.getAttribute("label").includes("2")) throw Error("Batch copy not enabled with count");
		await copySelection();
		const paths = [expected, await second.getFilePathAsync()].sort();
		if (JSON.stringify((await readFiles()).sort()) !== JSON.stringify(paths)) throw Error("Batch native file clipboard mismatch");
		report.checks.push("batch menu copies PDF and linked text file together; Unicode, spaces, quotes and dollar syntax preserved literally");
		const paper = new Zotero.Item("journalArticle");
		paper.setField("title", "Clipboard test");
		await paper.saveTx();
		item.parentID = paper.id;
		await item.saveTx();
		second.parentID = paper.id;
		await second.saveTx();
		const note = new Zotero.Item("note");
		note.parentID = paper.id;
		note.setNote("<p>Mixed selection note</p>");
		await note.saveTx();
		const emptyPaper = new Zotero.Item("journalArticle");
		emptyPaper.setField("title", "No attachments");
		await emptyPaper.saveTx();
		await win.ZoteroPane.selectItem(paper.id);
		await state.refresh({ target: parent });
		if (copy.disabled || menu.hidden || !copy.getAttribute("label").includes("2")) throw Error("Parent paper did not resolve both attachments");
		await copySelection();
		if (JSON.stringify((await readFiles()).sort()) !== JSON.stringify(paths)) throw Error("Parent attachment clipboard mismatch");
		await win.ZoteroPane.selectItem(note.id);
		await state.refresh({ target: parent });
		if (copy.disabled || !copy.getAttribute("label").includes("1")) throw Error("Note menu unavailable");
		await copySelection();
		const [md] = await readFiles();
		if (!md.endsWith(".md") || (await IOUtils.readUTF8(md)).trim() !== "Mixed selection note") throw Error("Note file content mismatch");
		report.checks.push("single note copies as a readable Markdown file");
		const reading = new Zotero.Item("note");
		reading.parentID = paper.id;
		reading.addTag("DeepRead/AutoSync", 1);
		const messages = [{ role: "user", content: dr.getString("default-preset-prompt") },
			{ role: "assistant", content: "## 主要结果\n\n**样本量** 107", model: "hidden-model" }];
		reading.setNote(dr._buildDeepReadNoteHTML({ noteTitle: "混选测试 DeepRead", messages, sync: true }));
		await reading.saveTx();
		await win.ZoteroPane.selectItems([reading.id, item.id]);
		await state.refresh({ target: parent });
		if (copy.disabled || !copy.getAttribute("label").includes("2")) throw Error("Note + PDF menu unavailable");
		await copySelection();
		const pair = await readFiles(true);
		const markdown = pair.find(p => p.endsWith(".md"));
		if (pair.length !== 2 || !pair.includes(expected) || !markdown) throw Error("Expected exactly a note and a PDF");
		const pasted = p => PathUtils.join(dir, "pasted", PathUtils.filename(p));
		for (let i = 0; i < 100 && !(await IOUtils.exists(pasted(expected)) && await IOUtils.exists(pasted(markdown))); i++) {
			await Zotero.Promise.delay(100);
		}
		const original = await IOUtils.read(expected), pdf = await IOUtils.read(pasted(expected));
		if (pdf.length !== original.length || !pdf.every((byte, i) => byte === original[i])) throw Error("Pasted PDF differs");
		const content = await IOUtils.readUTF8(pasted(markdown));
		if (content !== await IOUtils.readUTF8(markdown) || !content.includes("## 主要结果") || !content.includes("**样本量** 107")
			|| /hidden-model|data-deepread|Please thoroughly|请仔细阅读|Markdown source/.test(content)) throw Error("Pasted Markdown mismatch: " + content);
		report.checks.push("Windows Shell pasted exactly one PDF and one DeepRead note, both byte-checked, no hidden transcript");
		await win.ZoteroPane.selectItems([paper.id, item.id, second.id, note.id, emptyPaper.id]);
		await state.refresh({ target: parent });
		if (copy.disabled || menu.hidden || !copy.getAttribute("label").includes("3")) throw Error("Mixed selection not deduplicated");
		await copySelection();
		const mixed = await readFiles();
		const newMd = mixed.find(p => p.endsWith(".md"));
		if (!newMd || newMd === md || mixed.length !== 3 || !paths.every(p => mixed.includes(p))) throw Error("Mixed selection clipboard mismatch");
		report.checks.push("explicit note and two unique files copied together without overwriting previous export");
		await IOUtils.remove(expected);
		await win.ZoteroPane.selectItems([paper.id, item.id, second.id, emptyPaper.id]);
		await state.refresh({ target: parent });
		if (copy.disabled || menu.hidden || !copy.getAttribute("label").includes("1")) throw Error("Missing file blocked the remaining file");
		await copySelection();
		if (JSON.stringify(await readFiles()) !== JSON.stringify([await second.getFilePathAsync()])) throw Error("Remaining file not copied");
		if (await dr._copyAttachmentFiles([item, second]) !== 1) throw Error("Command-time check did not skip the missing file");
		report.checks.push("missing files are skipped at popup and command time; at least one local file keeps copy enabled");
		await win.ZoteroPane.selectItems([emptyPaper.id, item.id]);
		await state.refresh({ target: parent });
		if (menu.hidden || !copy.disabled || !copy.getAttribute("tooltiptext")) throw Error("Empty selection must retain the disabled menu and explanation");
		let rejected = false;
		try { await dr._copyAttachmentFiles([emptyPaper, item]); } catch { rejected = true; }
		if (!rejected) throw Error("Empty batch was copied");
		if (JSON.stringify(await readFiles()) !== JSON.stringify([await second.getFilePathAsync()])) throw Error("Empty batch replaced clipboard");
		report.checks.push("no available files leaves a visible disabled menu and preserves the previous clipboard");
		dr._installOrganizeMenus(win);
		if (win.document.querySelectorAll("#deepread-menuitem-organize").length !== 1) throw Error("Duplicate menu");
		dr._removeAttachmentMenu(win);
		if (win.document.getElementById("deepread-menuitem-organize")) throw Error("Menu not removed");
		report.checks.push("reinstall and cleanup leave no duplicate menu");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === PathUtils.join(dir, "profile")) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "clipboard", modules: ["deepread.js"], exercise,
	prepare: dir => {
		fs.writeFileSync(path.join(dir, "附件 sample.pdf"), samplePDF());
		fs.writeFileSync(path.join(dir, "备注 ' $(literal) 文本.txt"), "Clipboard fixture");
		fs.mkdirSync(path.join(dir, "images"));
		fs.mkdirSync(path.join(dir, "pasted"));
		fs.mkdirSync(path.join(dir, "vendor/marked"), { recursive: true });
		fs.copyFileSync(path.join(__dirname, "../vendor/marked/marked.umd.js"), path.join(dir, "vendor/marked/marked.umd.js"));
		fs.copyFileSync(path.join(__dirname, "../images/icon16.png"), path.join(dir, "images/icon16.png"));
		fs.writeFileSync(path.join(dir, "read-clipboard.ps1"), `
param([switch]$Paste)
Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class NativeClipboard {
 [DllImport("user32.dll")] static extern bool OpenClipboard(IntPtr owner);
 [DllImport("user32.dll")] static extern bool CloseClipboard();
 [DllImport("user32.dll")] static extern IntPtr GetClipboardData(uint format);
 [DllImport("shell32.dll", CharSet=CharSet.Unicode)] static extern uint DragQueryFileW(IntPtr drop, uint index, StringBuilder name, uint size);
 public static string Read() {
  for (int attempt = 0; !OpenClipboard(IntPtr.Zero); attempt++) {
   if (attempt >= 20) throw new Exception("Clipboard busy");
   System.Threading.Thread.Sleep(50);
  }
  try {
   var drop = GetClipboardData(15);
   if (drop == IntPtr.Zero) throw new Exception("No native file list");
   var files = new List<string>();
   uint count = DragQueryFileW(drop, uint.MaxValue, null, 0);
   for (uint i=0; i<count; i++) {
    uint size = DragQueryFileW(drop, i, null, 0) + 1;
    var name = new StringBuilder((int)size);
    DragQueryFileW(drop, i, name, size);
    files.Add(name.ToString());
   }
   return Convert.ToBase64String(Encoding.UTF8.GetBytes(string.Join("\\n", files)));
  } finally { CloseClipboard(); }
 }
}
'@
$ErrorActionPreference = 'Stop'
$data = [NativeClipboard]::Read()
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'clipboard-read.txt'), $data)
if ($Paste) {
    $paths = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($data)).Split([char]10)
    if ($paths.Count -ne 2) { throw 'Unexpected clipboard count' }
    foreach ($p in $paths) {
        if (!$p.StartsWith($PSScriptRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Clipboard changed' }
    }
    $shell = New-Object -ComObject Shell.Application
    $shell.NameSpace((Join-Path $PSScriptRoot 'pasted')).Self.InvokeVerb('paste')
}
`);
	}
}).catch(err => { console.error(err.message); process.exitCode = 1; });
