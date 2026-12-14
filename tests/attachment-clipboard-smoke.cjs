// node tests/attachment-clipboard-smoke.cjs "C:\Program Files\Zotero\zotero.exe"
const fs = require("node:fs");
const path = require("node:path");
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
		const readFiles = async () => {
			const output = PathUtils.join(dir, "clipboard-read.txt");
			await IOUtils.remove(output, { ignoreAbsent: true });
			const proc = await Subprocess.call({ command: "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
				arguments: ["-NoProfile", "-NonInteractive", "-STA", "-WindowStyle", "Hidden", "-File", PathUtils.join(dir, "read-clipboard.ps1")] });
			if ((await proc.wait()).exitCode !== 0) throw Error("Native clipboard reader failed");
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
		// Put a valid file on the clipboard before testing rejection of a partial batch.
		await dr._copyAttachmentFile(second);
		await IOUtils.remove(expected);
		await state.refresh({ target: parent });
		if (!copy.disabled) throw Error("Missing file was enabled");
		let rejected = false;
		try { await dr._copyAttachmentFiles([item, second]); } catch { rejected = true; }
		if (!rejected) throw Error("Missing file was copied");
		if (JSON.stringify(await readFiles()) !== JSON.stringify([await second.getFilePathAsync()])) throw Error("Failed batch replaced clipboard");
		report.checks.push("batch with a missing file is disabled and rejected without replacing the clipboard");
		const paper = new Zotero.Item("journalArticle");
		paper.setField("title", "Clipboard test");
		await paper.saveTx();
		await win.ZoteroPane.selectItem(paper.id);
		await state.refresh({ target: parent });
		if (!menu.hidden || !copy.disabled) throw Error("Bibliographic item exposed file copy");
		await win.ZoteroPane.selectItems([paper.id, second.id]);
		await state.refresh({ target: parent });
		if (!menu.hidden || !copy.disabled) throw Error("Mixed selection silently exposed a partial copy");
		dr._installOrganizeMenus(win);
		if (win.document.querySelectorAll("#deepread-menuitem-organize").length !== 1) throw Error("Duplicate menu");
		dr._removeAttachmentMenu(win);
		if (win.document.getElementById("deepread-menuitem-organize")) throw Error("Menu not removed");
		report.checks.push("ordinary item hidden; reinstall and cleanup leave no duplicate menu");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === PathUtils.join(dir, "profile")) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "clipboard", modules: ["deepread.js"], exercise,
	prepare: dir => {
		fs.writeFileSync(path.join(dir, "附件 sample.pdf"), "%PDF-1.4\n% Clipboard fixture\n%%EOF\n");
		fs.writeFileSync(path.join(dir, "备注 ' $(literal) 文本.txt"), "Clipboard fixture");
		fs.mkdirSync(path.join(dir, "images"));
		fs.copyFileSync(path.join(__dirname, "../images/icon16.png"), path.join(dir, "images/icon16.png"));
		fs.writeFileSync(path.join(dir, "read-clipboard.ps1"), `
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
  if (!OpenClipboard(IntPtr.Zero)) throw new Exception("Clipboard busy");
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
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'clipboard-read.txt'), [NativeClipboard]::Read())
`);
	}
}).catch(err => { console.error(err.message); process.exitCode = 1; });
