// node tests/preferences-smoke.cjs <Zotero executable> <DeepRead XPI>
const { runSmoke } = require("./host-smoke.cjs");

async function exercise(dir) {
	const profile = PathUtils.join(dir, "profile");
	const report = { host: Zotero.version, checks: [] };
	const waitFor = async (test, reason) => {
		for (let i = 0; i < 160; i++) {
			const value = test();
			if (value) return value;
			await Zotero.Promise.delay(75);
		}
		throw Error(reason);
	};
	try {
		await Zotero.uiReadyPromise;
		if (Services.dirsvc.get("ProfD", Ci.nsIFile).path !== profile ||
			!Zotero.DataDirectory.dir.startsWith(profile + "\\")) throw Error("Unexpected test profile");
		const doc = Zotero.getMainWindow().document;
		const header = await waitFor(() => doc.querySelector('#deepread-sidebar-host [data-act="settings"]'), "Floating settings icon missing");
		const dr = Zotero.DeepRead;
		report.version = dr.version;
		const pane = Zotero.PreferencePanes.pluginPanes.find(p => p.pluginID === dr.id);
		report.pane = pane.id;
		const current = () => Services.wm.getMostRecentWindow("zotero:pref");
		const general = "zotero-prefpane-general";
		Zotero.Prefs.set("lastSelectedPrefPane", general);
		header.click();
		const win = await waitFor(current, "No preferences window");
		const verify = async label => {
			await waitFor(() => {
				const prefs = win.Zotero_Preferences;
				const fragment = win.document.getElementById("deepread-pref-fragment");
				return prefs?.navigation?.value === pane.id && fragment?.getBoundingClientRect().height > 0 &&
					fragment.querySelector("#deepread-gemini-apiKey-input");
			}, label + " did not show the DeepRead settings");
			if (current() !== win || Array.from(Services.wm.getEnumerator("zotero:pref")).length !== 1) throw Error("Duplicate preferences window");
			report.checks.push(label);
		};
		await verify("Floating icon opens DeepRead over last selected General");
		const frame = doc.querySelector('#deepread-sidebar-host [data-role="organize-frame"]');
		const api = await waitFor(() => frame?.contentDocument?.querySelector('[data-act="open-prefs"]'), "API link missing");
		const floating = frame.contentDocument;
		floating.querySelector('[data-act="tab-settings"]').click();
		const rows = () => Array.from(floating.querySelectorAll('[data-role="preset-admin"] .btn-link'),
			b => b.getBoundingClientRect());
		const before = rows();
		const gaps = before.slice(1).map((r, i) => r.top - before[i].bottom);
		if (before.length !== 4 || before.some(r => r.height !== 22 || r.left !== before[0].left) ||
			gaps.some(gap => gap !== 8)) throw Error("Unexpected floating link geometry: " + JSON.stringify({ before, gaps }));
		const arrow = floating.querySelector('[data-act="note-style-details"]');
		const hint = floating.getElementById(arrow.getAttribute("aria-controls"));
		if (!hint.hidden) throw Error("Note details should start collapsed");
		arrow.click();
		if (hint.hidden || rows()[2].top <= before[2].top) throw Error("Note details did not expand");
		arrow.click();
		if (!hint.hidden || rows().some((r, i) => r.top !== before[i].top)) throw Error("Gap left after collapse");
		report.checks.push("Four aligned 22px links with 8px gaps before and after toggling details");
		const links = dr._presetLinks(doc);
		doc.documentElement.appendChild(links);
		for (const [button, label] of [[header, "Floating icon"], [api, "API settings link"], [links.querySelector('[data-act="open-prefs"]'), "Reading panel icon"]]) {
			await win.Zotero_Preferences.navigateToPane(general);
			if (win.Zotero_Preferences.navigation.value !== general) throw Error("Could not select General");
			button.click();
			await verify(label + " returns to DeepRead in the same window");
		}
		win.close();
		report.ok = true;
	} catch (error) { report.error = String(error) + "\n" + error.stack; }
	await IOUtils.writeUTF8(PathUtils.join(dir, "result.json"), JSON.stringify(report));
	if (Services.dirsvc.get("ProfD", Ci.nsIFile).path === profile) Services.startup.quit(Ci.nsIAppStartup.eForceQuit);
}

if (!process.argv[3]) throw Error("Supply the path to the DeepRead XPI");
runSmoke({ name: "preferences", xpi: process.argv[3], exercise })
	.catch(error => { console.error(error.message); process.exitCode = 1; });
