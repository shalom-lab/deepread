// Real Zotero DOM and SQLite, with a local stand-in for the model.
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const report = { host: Zotero.version, checks: [] };
	const dr = Zotero.DeepRead;
	const check = (condition, message) => { if (!condition) throw Error(message); };
	const profile = PathUtils.join(dir, "profile");
	try {
		await Zotero.uiReadyPromise;
		check(Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile &&
			Zotero.DataDirectory.dir.startsWith(profile + "\\"), "Unexpected profile");
		await dr.Store.open();
		const alerts = [];
		dr.showAlert = (_, message) => alerts.push(message);
		dr.log = message => { if (message.includes("Failed")) report.diagnostic = message; };
		const win = Zotero.getMainWindow(), doc = win.document;
		const pane = doc.createElement("div");
		pane.style.width = "310px";
		doc.documentElement.appendChild(pane);
		const paper = new Zotero.Item("journalArticle");
		paper.setField("title", "Shortcut fixture");
		await paper.saveTx();
		const path = PathUtils.join(dir, "fixture.pdf");
		await IOUtils.writeUTF8(path, "%PDF-1.4\n% Local test file\n%%EOF");
		await Zotero.Attachments.importFromFile({ file: path, parentItemID: paper.id });
		await dr.savePromptPresets([{ name: "A", prompt: "First" }, { name: "B", prompt: "Second" }]);
		dr._refreshConfigStatus = () => {};
		await dr.renderItemPane(pane, paper);
		const other = doc.createElement("div");
		doc.documentElement.appendChild(other);
		await dr.renderItemPane(other, paper);
		const find = selector => pane.querySelector(selector);
		const picker = find("#deepread-preset-select");
		check(picker, "No item picker");
		const pin = async index => {
			const button = picker.querySelectorAll("[data-preset-pin]")[index];
			check(button.querySelector("svg"), "No pin SVG");
			button.click();
			await dr._presetPinWrite;
			await Zotero.Promise.delay(10);
		};
		picker.firstElementChild.click();
		await pin(1);
		await pin(0);
		await pin(1);
		await pin(1);
		const tags = () => [...pane.querySelectorAll("[data-pinned-send]")];
		check(tags().map(t => t.textContent).join() === "A,B", "Repin ordering failed");
		check(other.querySelectorAll("[data-pinned-send]").length === 2, "Other item pane did not update");
		picker.firstElementChild.click();
		report.checks.push("item menu SVG pins and repin ordering");
		const input = find("#deepread-chat-input"), run = find("#deepread-run-btn");
		const sends = [], fileCounts = [];
		const waitForSend = async () => {
			for (let i = 0; i < 200 && run.disabled; i++) await Zotero.Promise.delay(20);
			check(!run.disabled, "Send stayed locked");
		};
		let release;
		dr.syncProviderConfig = async () => {};
		dr.provider = { config: { apiKey: "fixture", model: "fixture" }, chat: async (history, config, data) => {
			sends.push(history.at(-1).content);
			fileCounts.push(data.files.length);
			if (sends.length === 2) throw Error("simulated interruption");
			return { content: "Done" };
		} };
		const read = dr._getPdfData.bind(dr);
		dr._getPdfData = async (...args) => {
			await new Promise(resolve => { release = resolve; });
			return read(...args);
		};
		const checkbox = find(".deepread-att-cb");
		check(checkbox?.checked && other.querySelector(".deepread-att-cb")?.checked, "Missing attachment selection");
		checkbox.click();
		input.value = "Unsent draft";
		tags()[1].click();
		other.querySelector("[data-pinned-send]").click();
		run.click();
		input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		await dr._refreshPresetUI(doc);
		check(run.disabled && tags().every(t => t.disabled), "Refresh unlocked a pending send");
		check(other.querySelector("#deepread-run-btn").disabled, "Other pane did not lock");
		release();
		await waitForSend();
		dr._getPdfData = read;
		check(!alerts.length && sends.join() === "Second" && input.value === "Unsent draft", "Shortcut duplicated or cleared draft: " + alerts);
		check(!other.querySelector("#deepread-run-btn").disabled, "Other pane stayed locked");
		report.checks.push("two item panes share pin state and make one request across tags, run and Enter while loading");
		dr.provider.config.apiKey = "";
		input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		await waitForSend();
		check(alerts.length === 1 && input.value === "Unsent draft" && !run.disabled, "Missing key lost the draft or locked the chat");
		report.checks.push("missing key leaves draft and controls intact");
		dr.provider.config.apiKey = "fixture";
		checkbox.click();
		input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
		input.value = "next draft";
		await waitForSend();
		check(alerts.length === 2 && input.value === "next draft", "Async send lost the new draft");
		checkbox.click();
		find(".deepread-resend-btn").click();
		await waitForSend();
		check(sends.join() === "Second,Unsent draft,Unsent draft" && fileCounts.join() === "0,1,0", "Attachment mismatch: " + fileCounts);
		check(input.value === "next draft" && !find(".deepread-resend-btn"), "Retry state did not reset");
		report.checks.push("shortcut, manual send and retry received 0, 1, 0 files from the initiating pane");
		find(".deepread-msg-action-preset").click();
		const dialog = doc.querySelector("dialog.deepread-save-preset");
		check(dialog?.open, "Save dialog failed to open");
		const name = dialog.querySelector("input");
		name.value = "   ";
		name.dispatchEvent(new win.Event("input"));
		check(dialog.querySelector("button[type=submit]").disabled, "Blank name accepted");
		name.value = "From message";
		name.dispatchEvent(new win.Event("input"));
		dialog.querySelector("button[type=submit]").click();
		for (let i = 0; i < 100 && dialog.open; i++) await Zotero.Promise.delay(20);
		check(!dialog.open && dr.cachedPresets.at(-1).prompt === "Second", "Message saved incorrectly");
		await Zotero.Promise.delay(30);
		check(other.querySelectorAll(".deepread-preset-option").length === 3, "Saved preset missing in other pane");
		report.checks.push("blank name rejected and message preset saved across both panes");
		await dr.Store.close();
		await dr.Store.open();
		check(dr._pinnedPresets(await dr.loadPromptPresets()).map(t => t.name).join() === "A,B", "SQLite lost pins");
		check((dr.Store.itemHistory().get(String(paper.id)) || []).map(m => m.content).join() === "Second,Done,Unsent draft,Done", "Unexpected persisted history");
		report.checks.push("SQLite reopen retains ordered shortcuts and two exchanges without duplicate retries");
		dr.handleDeleteSelected(paper, find("#deepread-chat-container"), new Set([0, 1]));
		for (const root of [pane, other]) {
			const rows = root.querySelectorAll(".deepread-msg-wrapper");
			check(rows.length === 2 && rows[0].textContent.includes("Unsent draft"), "Stale messages after deletion");
		}
		report.checks.push("both panels keep matching messages after removal");
		report.ok = true;
	} catch (e) { report.error = String(e) + "\n" + e.stack; }
	finally { await dr.Store.close(); }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

runSmoke({ name: "presets", modules: ["deepread.js", "tools/Store.js", "agents/SidebarChat.js"], exercise })
	.catch(e => { console.error(e.message); process.exitCode = 1; });
