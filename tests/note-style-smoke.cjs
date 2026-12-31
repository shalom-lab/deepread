// node tests/note-style-smoke.cjs <Zotero executable>
const fs = require("node:fs");
const path = require("node:path");
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const report = { host: Zotero.version, checks: [] };
	const profile = PathUtils.join(dir, "profile");
	try {
		await Zotero.uiReadyPromise;
		if (Services.dirsvc.get("ProfD", Ci.nsIFile).path !== profile ||
			!Zotero.DataDirectory.dir.startsWith(profile + "\\")) throw Error("Unexpected test profile");
		const dr = Zotero.DeepRead, doc = Zotero.getMainWindow().document;
		dr.rootURI = Services.io.newFileURI(Zotero.File.pathToFile(dir)).spec.replace(/\/?$/, "/");
		if (await IOUtils.exists(PathUtils.join(dir, "preview.xpi"))) {
			dr.rootURI = "jar:" + dr.rootURI + "preview.xpi!/";
			dr._locale = "zh";
		}
		const custom = ".primary-editor { font-size: 19px !important; } /* 保留 */";
		Zotero.Prefs.set("note.css", custom);
		const note = new Zotero.Item("note");
		note.setNote('<div data-schema-version="9"><h1>Title</h1><h2>Methods</h2><p>Test</p></div>');
		await note.saveTx();
		const html = note.getNote();
		const editor = doc.createXULElement("note-editor");
		editor.style.cssText = "width:400px;height:350px;display:flex;flex-direction:column";
		doc.documentElement.appendChild(editor);
		editor.mode = "edit";
		editor.item = note;
		for (let i = 0; i < 60 && !editor._editorInstance; i++) await Zotero.Promise.delay(100);
		await editor._editorInstance._initPromise;
		const win = editor._iframe.contentWindow;
		const links = dr._presetLinks(doc);
		doc.documentElement.appendChild(links);
		const button = links.querySelector('[data-act="note-style"]');
		const toggle = links.querySelector('[data-act="note-style-details"]');
		const details = doc.getElementById(toggle.getAttribute("aria-controls"));
		if (!details.hidden || details.getBoundingClientRect().height) throw Error("Style details visible by default");
		toggle.click();
		if (details.hidden || toggle.getAttribute("aria-expanded") !== "true" || Zotero.Prefs.get("note.css") !== custom) {
			throw Error("Showing details changed the style or did not open");
		}
		const check = async (size, active) => {
			let actual;
			for (let i = 0; i < 100; i++) {
				const root = win.document.querySelector(".primary-editor");
				if (root) actual = win.getComputedStyle(root).fontSize;
				if (actual === size && button.getAttribute("aria-pressed") === String(active)) break;
				await Zotero.Promise.delay(50);
			}
			if (actual !== size || button.getAttribute("aria-pressed") !== String(active)) {
				throw Error("Expected " + size + ", got " + actual + " / " + button.textContent + " / " + button.title);
			}
			const hint = doc.getElementById(button.getAttribute("aria-describedby"));
			if (!hint?.querySelector('[role="status"]') || hint.querySelector("code")?.textContent !== "extensions.zotero.note.css") throw Error("Missing style description");
			if (Services.prefs.getStringPref("extensions.zotero.note.css") !== Zotero.Prefs.get("note.css")) throw Error("Config editor value mismatch");
			report.checks.push(button.textContent + " · " + actual + " · " + hint.innerText);
		};
		await check("19px", false);
		button.click();
		await check("14px", true);
		if (details.hidden) throw Error("Applying style closed the details");
		toggle.click();
		if (!details.hidden || details.getBoundingClientRect().height) throw Error("Style details failed to collapse");
		if (!Zotero.Prefs.get("note.css").startsWith(custom)) throw Error("Custom CSS overwritten");
		button.click();
		await check("19px", false);
		if (!details.hidden) throw Error("Removing style opened details");
		report.checks.push("Style and details buttons operate independently");
		if (Zotero.Prefs.get("note.css") !== custom || note.getNote() !== html) throw Error("Original style or note was changed");
		report.checks.push("Open editor refreshed twice, original CSS restored exactly, note unchanged");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "note-style", modules: ["deepread.js"], exercise, prepare(dir) {
	if (process.argv[3]) return fs.copyFileSync(process.argv[3], path.join(dir, "preview.xpi"));
	fs.mkdirSync(path.join(dir, "extras"));
	fs.copyFileSync(path.join(__dirname, "../extras/deepread-note.css"), path.join(dir, "extras/deepread-note.css"));
} }).catch(e => { console.error(e.message); process.exitCode = 1; });
