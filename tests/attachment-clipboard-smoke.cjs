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
		const errors = [];
		dr.showAlert = (title, message) => errors.push(message);
		copy.doCommand();
		for (let i = 0; i < 100 && state.busy; i++) await Zotero.Promise.delay(50);
		if (state.busy || errors.length) throw Error("Copy menu command failed: " + errors.join("; "));
		const expected = await item.getFilePathAsync();
		const { Subprocess } = ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");
		const proc = await Subprocess.call({ command: "C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
			arguments: ["-NoProfile", "-NonInteractive", "-STA", "-Command",
				"Add-Type -AssemblyName System.Windows.Forms; $files = [System.Windows.Forms.Clipboard]::GetFileDropList(); [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($files -join [char]10))))"] });
		let encoded = "", chunk;
		while ((chunk = await proc.stdout.readString())) encoded += chunk;
		if ((await proc.wait()).exitCode !== 0) throw Error("Native clipboard reader failed");
		const nativePath = new TextDecoder().decode(Uint8Array.from(atob(encoded.trim()), c => c.charCodeAt(0)));
		if (nativePath !== expected) throw Error("Native file clipboard mismatch: " + JSON.stringify({ nativePath, expected, encoded }));
		report.checks.push("Windows FileDropList contains the exact PDF path including Unicode and spaces");
		await IOUtils.remove(expected);
		await state.refresh({ target: parent });
		if (!copy.disabled) throw Error("Missing file was enabled");
		let rejected = false;
		try { await dr._copyAttachmentFile(item); } catch { rejected = true; }
		if (!rejected) throw Error("Missing file was copied");
		report.checks.push("missing attachment disabled and rejected at command time");
		const paper = new Zotero.Item("journalArticle");
		paper.setField("title", "Clipboard test");
		await paper.saveTx();
		await win.ZoteroPane.selectItem(paper.id);
		await state.refresh({ target: parent });
		if (!menu.hidden || !copy.disabled) throw Error("Bibliographic item exposed file copy");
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
	prepare: dir => fs.writeFileSync(path.join(dir, "附件 sample.pdf"), "%PDF-1.4\n% Clipboard fixture\n%%EOF\n")
}).catch(err => { console.error(err.message); process.exitCode = 1; });
