// Real Zotero DOM and SQLite. Hold attachment reads and replies at separate gates.
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const profile = PathUtils.join(dir, "profile");
	const dr = Zotero.DeepRead, report = { host: Zotero.version, checks: [] };
	const check = (ok, label) => { if (!ok) throw Error(label); report.checks.push(label); };
	async function waitFor(test) {
		for (let i = 0; i < 100; i++) {
			if (test()) return;
			await Zotero.Promise.delay(20);
		}
		throw Error("Timed out: " + test);
	}
	try {
		await Zotero.uiReadyPromise;
		check(Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile &&
			Zotero.DataDirectory.dir.startsWith(profile + "\\"), "isolated profile");
		await dr.Store.open();
		const win = Zotero.getMainWindow(), doc = win.document;
		const pane = doc.createElement("div");
		pane.style.cssText = "position:fixed;top:0;right:0;width:310px;height:580px";
		doc.documentElement.appendChild(pane);
		const paper = async title => {
			const item = new Zotero.Item("journalArticle");
			item.setField("title", title);
			await item.saveTx();
			return item;
		};
		const a = await paper("Paper A"), b = await paper("Paper B");
		const file = PathUtils.join(dir, "fixture.pdf");
		await IOUtils.writeUTF8(file, "%PDF-1.4\n% Local test file\n%%EOF");
		const attachment = await Zotero.Attachments.importFromFile({ file, parentItemID: a.id });
		dr._locale = "zh";
		const find = selector => pane.querySelector(selector);
		const pending = () => find(".deepread-loading-indicator-cls");
		const background = () => find(".deepread-background-chats");
		const messages = () => [...pane.querySelectorAll(".deepread-msg-content")].map(el => el.textContent.trim()).join();
		const send = text => {
			const input = find("#deepread-chat-input");
			input.value = text;
			input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		};
		const replies = new Map(), alerts = [];
		dr.showAlert = (_, text) => alerts.push(text);
		dr.syncProviderConfig = async () => {};
		dr._refreshConfigStatus = () => {};
		dr.provider = { config: { apiKey: "local", model: "fixture" },
			chat: history => new Promise(resolve => replies.set(history.at(-1).content, resolve)) };
		let release;
		dr._getPdfData = () => new Promise(resolve => { release = resolve; });
		await dr.renderItemPane(pane, a, "library");
		send("Q1");
		await waitFor(() => release);
		check(messages() === "Q1" && pending()?.textContent.includes("正在读取附件"), "question visible before file preparation finishes");
		release({});
		await waitFor(() => replies.has("Q1"));
		check(pending()?.querySelector('[role="status"]')?.textContent === "正在等待回复…" &&
			pending().scrollWidth <= pending().clientWidth, "waiting for model in narrow panel");
		const start = pending().textContent;
		await dr.renderItemPane(pane, b, "library");
		check(!messages() && !pending() && background()?.title.includes("Paper A"), "only background activity shown on B");
		await Zotero.Promise.delay(1150);
		await dr.renderItemPane(pane, attachment, "reader");
		check(pending() && pending().textContent !== start && messages() === "Q1", "elapsed time survives switching");
		check(find(".deepread-resend-btn").disabled, "pending question cannot be sent twice");
		await dr.renderItemPane(pane, b, "library");
		dr._getPdfData = async () => ({});
		send("Q2");
		await waitFor(() => replies.has("Q2"));
		const elapsed = pending().textContent;
		await waitFor(() => pending().textContent !== elapsed);
		replies.get("Q1")({ content: "A1" });
		await waitFor(() => !dr._sendingItems.has(a.id));
		check(messages() === "Q2" && pending() && background().hidden, "background completion leaves B waiting");
		replies.get("Q2")({ content: " " });
		await waitFor(() => !dr._sendingItems.has(b.id));
		check(!pending() && messages() === "Q2" && find(".deepread-chat-error"), "empty result ends waiting without a blank answer");
		await dr.renderItemPane(pane, a, "library");
		check(messages() === "Q1,A1" && !pending(), "reply on original paper");
		await dr.renderItemPane(pane, b, "library");
		replies.clear();
		find(".deepread-chat-error button").click();
		await waitFor(() => replies.has("Q2"));
		replies.get("Q2")({ content: "A2" });
		await waitFor(() => !dr._sendingItems.size);
		check(messages() === "Q2,A2" && !find(".deepread-chat-error") && !alerts.length, "retry without duplicates or stale errors");
		await Promise.all([dr.renderItemPane(pane, a, "library"), dr.renderItemPane(pane, b, "library")]);
		check(pane.querySelectorAll("#deepread-chat-container").length === 1 && messages() === "Q2,A2", "latest render wins");
		send("Q3");
		await waitFor(() => replies.has("Q3"));
		pane.style.display = "none";
		await Zotero.Promise.delay(160);
		const longReply = "Long reply ".repeat(150);
		replies.get("Q3")({ content: longReply });
		await waitFor(() => !dr._sendingItems.size);
		pane.style.display = "block";
		const chat = find("#deepread-chat-container");
		for (let i = 0; i < 50 && chat.scrollHeight - chat.scrollTop > chat.clientHeight + 2; i++) await Zotero.Promise.delay(50);
		check(chat.scrollTop > 0 && chat.scrollHeight - chat.scrollTop <= chat.clientHeight + 2, "reply visible after hidden tab reopens");
		await dr.Store.close();
		await dr.Store.open();
		const saved = dr.Store.itemHistory();
		check([a, b].every((item, i) => saved.get(String(item.id)).map(m => m.content).join() ===
			["Q1,A1", "Q2,A2,Q3," + longReply][i]), "SQLite contains only the correct exchanges");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	finally { await dr.Store.close(); }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "reading-chat", modules: ["deepread.js", "tools/Store.js", "agents/SidebarChat.js"], exercise })
	.catch(e => { console.error(e.message); process.exitCode = 1; });
