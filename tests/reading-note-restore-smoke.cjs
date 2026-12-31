// Exercise real Zotero note serialization with distinct source and target IDs.
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const dr = Zotero.DeepRead, report = { host: Zotero.version, checks: [] };
	const check = (ok, name) => { if (!ok) throw Error(name); report.checks.push(name); };
	const profile = PathUtils.join(dir, "profile");
	try {
		await Zotero.uiReadyPromise;
		check(Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile &&
			Zotero.DataDirectory.dir.startsWith(profile + "\\"), "isolated profile");
		await dr.Store.open();
		dr._refreshConfigStatus = () => {};
		const doc = Zotero.getMainWindow().document, pane = doc.createElement("div");
		doc.documentElement.appendChild(pane);
		const paper = async () => {
			const parent = new Zotero.Item("journalArticle");
			parent.setField("title", "Same title");
			await parent.saveTx();
			return parent;
		};
		const a = await paper(), b = await paper(), unrelated = await paper();
		const key = String(b.id);
		const file = PathUtils.join(dir, "demo.pdf");
		await IOUtils.writeUTF8(file, "%PDF-1.4\n%%EOF");
		const pdf = await Zotero.Attachments.importFromFile({ file, parentItemID: b.id });
		const turns = [{ role: "user", content: "A < B & C?" },
			{ role: "assistant", content: "Methods\n\n---\n\n**AI**\n\nResults 📖", model: "demo" }];
		dr._locale = "zh";
		dr.setReadingNoteSync(true);
		dr.chatHistory.set(String(a.id), turns);
		await dr.saveChatHistory(String(a.id));
		const source = Zotero.Items.get(a.getNotes()[0]);
		await source.loadDataType("note");
		const wire = JSON.parse(JSON.stringify(source.toJSON()));
		check(wire.tags.some(t => t.tag === "DeepRead/AutoSync") && wire.note.includes("data-deepread-turns"),
			"Zotero JSON includes tag and message boundaries");
		const target = new Zotero.Item("note");
		target.libraryID = b.libraryID;
		target.parentID = b.id;
		target.setNote(wire.note);
		target.setTags(wire.tags);
		await target.saveTx();
		await target.reload(["note", "tags"], true);
		const original = target.getNote();
		dr.setReadingNoteSync(false);
		dr._locale = "en";
		check(!dr.chatHistory.has(key), "no target history before import");
		await dr.renderItemPane(pane, pdf, "reader");
		const count = () => pane.querySelectorAll(".deepread-msg-wrapper").length;
		check(count() === 2 && pane.textContent.includes("A < B & C?"), "PDF pane shows synced turns");
		check(JSON.stringify(dr.chatHistory.get(key)) === JSON.stringify(turns), "roles, text and model restored");
		await dr.renderItemPane(pane, unrelated, "library");
		check(!count(), "same-title paper stays empty");
		await dr.renderItemPane(pane, b, "library");
		check(count() === 2 && target.getNote() === original, "reopening does not duplicate or rewrite");
		await dr.Store.close();
		await dr.Store.open();
		dr.chatHistory = dr.Store.itemHistory();
		check(dr.chatHistory.get(key).length === 2, "local SQLite survived reopen");
		dr.syncProviderConfig = async () => {};
		dr._getPdfData = async () => null;
		dr.provider = { config: { apiKey: "local", model: "demo" }, async chat(messages) {
			check(messages.length === 3 && messages[1].content === turns[1].content, "follow-up sees imported turns");
			return { content: "Done" };
		} };
		dr.setReadingNoteSync(true);
		await dr.handleSendMessage(b, "Continue");
		await dr.saveChatHistory(key);
		check(b.getNotes().length === 1 && dr._readingNoteMessages(target.getNote()).length === 4, "continues the same child note");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	finally { await dr.Store.close(); }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "reading-note-restore", modules: ["deepread.js", "tools/Store.js", "agents/SidebarChat.js"], exercise })
	.catch(e => { console.error(e.message); process.exitCode = 1; });
