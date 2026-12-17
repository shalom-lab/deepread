// Run with node tests/selection-smoke.cjs <path-to-zotero>. Uses a temporary profile.
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const report = { host: Zotero.version, checks: [] }, dr = Zotero.DeepRead;
	const profile = PathUtils.join(dir, "profile");
	const check = (ok, label) => { if (!ok) throw Error(label); report.checks.push(label); };
	async function waitFor(test) {
		for (let i = 0; i < 100; i++) {
			if (test()) return true;
			await Zotero.Promise.delay(50);
		}
		return false;
	}
	try {
		await Zotero.uiReadyPromise;
		check(Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile &&
			Zotero.DataDirectory.dir.replaceAll("\\", "/").startsWith(profile.replaceAll("\\", "/") + "/"), "isolated profile");
		await dr.Store.open();
		const win = Zotero.getMainWindow(), pane = win.ZoteroPane;
		const errors = [];
		dr.showAlert = (_, text) => errors.push(text);
		dr.rootURI = Services.io.newFileURI(Zotero.File.pathToFile(dir)).spec + "/";
		await waitFor(() => pane.collectionsView);
		await pane.collectionsView.waitForLoad();
		const collection = new Zotero.Collection();
		collection.name = "Recovery fixture";
		await collection.saveTx();
		const item = new Zotero.Item("book");
		item.setField("title", "Selection fixture");
		item.setCollections([collection.id]);
		await item.saveTx();
		await pane.collectionsView.selectCollection(collection.id);
		await pane.itemsView.waitForLoad();
		await pane.itemsView.selectItem(item.id);
		const original = pane.getSelectedCollections;
		const find = role => dr.SidebarChat._doc()?.querySelector('[data-role="' + role + '"]');
		try {
			pane.getSelectedCollections = function () { throw TypeError("this.collectionsView.getSelectedCollections is not a function"); };
			dr.addToWindow(win);
			const loaded = await waitFor(() => find("preset")?.value || errors.length);
			if (errors.length) throw Error(errors.join());
			check(loaded, "chat and presets opened despite throwing collection API");
			check(find("collection").hidden && find("selection").title.includes("Selection fixture"), "item badge independent of collections");
			await dr.SidebarChat._send("/tools", dr.SidebarChat._doc());
			const [sent, reply] = dr.SidebarChat._messages.slice(-2);
			check(sent.collections === null && sent.selection[0].itemID === item.id && sent.libraryID === item.libraryID &&
				reply.role === "assistant" && !errors.length,
				"local chat turn retained the selected item");
		} finally { pane.getSelectedCollections = original; }
		check(await waitFor(() => find("collection")?.title.includes(collection.name)), "collection recovered without reopening chat");
		const state = dr._attachmentMenus.get(win);
		const copy = win.document.getElementById("deepread-menuitem-copy-file");
		const originalItems = pane.getSelectedItems;
		try {
			state.items = [item];
			copy.disabled = false;
			pane.getSelectedItems = () => { throw Error("item tree unavailable"); };
			await state.refresh({ target: state.parent });
			check(copy.disabled && !state.items.length, "menu discarded the previous target");
			dr.SidebarChat.refreshSelection(dr.SidebarChat._frame);
		} finally { pane.getSelectedItems = originalItems; }
		check(await waitFor(() => find("selection")?.title.includes("Selection fixture")), "item selection recovered in the same collection");
		dr.removeFromWindow(win);
		check(!dr._multiSelectByWin.has(win) && !dr._attachmentMenus.has(win), "window cleanup");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	finally { await dr.Store.close(); }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "selection", modules: ["deepread.js", "tools/Store.js", "tools/ToolRuntime.js", "tools/ToolDiscovery.js",
	"agents/SidebarChat.js", "agents/DeepReadSidebar.js"], exercise })
	.catch(err => { console.error(err.message); process.exitCode = 1; });
