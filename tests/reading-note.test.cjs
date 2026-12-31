const test = require("node:test");
const assert = require("node:assert/strict");
require("../deepread.js");
require("../agents/SidebarChat.js");

function noteCSSFixture(t, initial = "") {
	const css = require("node:fs").readFileSync(require("node:path").join(__dirname, "../extras/deepread-note.css"), "utf8").trim();
	const values = new Map([["note.css", initial]]);
	const prefs = {
		get: (key, global) => values.get(global && key === "extensions.zotero.note.css" ? "note.css" : key),
		set: (key, value, global) => {
			assert.equal(!!global, key !== "note.css");
			values.set(key, value);
		}
	};
	global.Zotero = { Prefs: prefs, File: { getResourceAsync: async url => {
		assert.equal(url, "jar:file:///DeepRead.xpi!/extras/deepread-note.css");
		return css;
	} } };
	DeepRead.rootURI = "jar:file:///DeepRead.xpi!/";
	t.after(() => { delete DeepRead._noteCSS; });
	return { css, prefs };
}

test("applying note CSS twice preserves existing styles and edits made before removal", async t => {
	const custom = "/* 自定义 */\r\np { color: blue; }\n";
	const { css, prefs } = noteCSSFixture(t, custom);
	await Promise.all([DeepRead._setNoteStyle("apply"), DeepRead._setNoteStyle("apply")]);
	const applied = prefs.get("note.css");
	assert.ok(applied.startsWith(custom));
	assert.equal(applied.split(css).length, 2);
	prefs.set("note.css", applied + "\n/* later */");
	await DeepRead._setNoteStyle("remove");
	assert.equal(prefs.get("note.css"), custom + "\n/* later */");
	assert.equal(DeepRead._noteStyleState().managed, false);
});

test("refresh updates only unmodified managed CSS and does not re-enable a removed style", async t => {
	const { css, prefs } = noteCSSFixture(t, "/* custom */");
	DeepRead._noteCSS = "/* earlier */";
	await DeepRead._setNoteStyle("apply");
	delete DeepRead._noteCSS;
	Zotero.File.getContentsFromURLAsync = Zotero.File.getResourceAsync;
	delete Zotero.File.getResourceAsync;
	await DeepRead._setNoteStyle("refresh");
	assert.ok(prefs.get("note.css").includes(css));
	assert.ok(!prefs.get("note.css").includes("earlier"));
	const edited = prefs.get("note.css").replace("14px", "17px");
	prefs.set("note.css", edited);
	await DeepRead._setNoteStyle("refresh");
	await assert.rejects(DeepRead._setNoteStyle("apply"));
	assert.equal(prefs.get("note.css"), edited);
	prefs.set("note.css", "");
	await DeepRead._setNoteStyle("refresh");
	assert.equal(prefs.get("note.css"), "");
});

test("a manually pasted copy is recognized without duplicating it or rewriting on startup", async t => {
	const { css, prefs } = noteCSSFixture(t);
	const pasted = css.replace(/\n/g, "\r\n");
	prefs.set("note.css", pasted);
	await DeepRead._setNoteStyle("refresh");
	await DeepRead._setNoteStyle("apply");
	assert.equal(prefs.get("note.css"), pasted);
	assert.equal(DeepRead._noteStyleState().block, pasted);
	await DeepRead._setNoteStyle("remove");
	assert.equal(prefs.get("note.css"), "");
});

test("a failed CSS load or write leaves the original setting intact and is retryable", async t => {
	const { prefs } = noteCSSFixture(t, "/* original */");
	t.mock.method(Zotero.File, "getResourceAsync").mock.mockImplementationOnce(async () => "");
	await assert.rejects(DeepRead._setNoteStyle("apply"));
	assert.equal(prefs.get("note.css"), "/* original */");
	const set = prefs.set;
	t.mock.method(prefs, "set", (key, ...args) => {
		if (key === "note.css") throw Error("locked");
		set(key, ...args);
	});
	await assert.rejects(DeepRead._setNoteStyle("apply"), /locked/);
	assert.equal(prefs.get("note.css"), "/* original */");
	assert.equal(DeepRead._noteStyleState().managed, false);
	prefs.set.mock.restore();
	await DeepRead._setNoteStyle("apply");
	assert.ok(DeepRead._noteStyleState().managed);
});

test("failed verification rolls back our write but never overwrites an intervening edit", async t => {
	const { prefs } = noteCSSFixture(t, "/* custom */");
	const get = prefs.get;
	let concurrentEdit = false;
	t.mock.method(prefs, "get", (key, global) => {
		if (key !== "extensions.zotero.note.css") return get(key, global);
		if (concurrentEdit) prefs.set("note.css", "/* edited elsewhere */");
		throw Error("verification unavailable");
	});
	await assert.rejects(DeepRead._setNoteStyle("apply"), /verification unavailable/);
	assert.equal(prefs.get("note.css"), "/* custom */");
	assert.equal(DeepRead._noteStyleState().managed, false);
	concurrentEdit = true;
	await assert.rejects(DeepRead._setNoteStyle("apply"), /verification unavailable/);
	assert.equal(prefs.get("note.css"), "/* edited elsewhere */");
});

test("the rendered note starts with the answer, with follow-ups but no transcript appendix", t => {
	const dr = DeepRead;
	t.mock.method(dr, "_ensureMarked", () => require("../vendor/marked/marked.umd.js"));
	for (const lang of ["zh", "en"]) {
		const prompt = dr._strings[lang]["default-preset-prompt"];
		const messages = [
			{ role: "user", content: prompt },
			{ role: "assistant", content: "## Results\n\n- **One** example 📖", model: "demo" },
			{ role: "user", content: "What about A < B & C?" },
			{ role: "assistant", content: "A 'quote' and \"another\"\n\n---\n\n**AI**\n\nStill one turn." }
		];
		const render = (sync, rows = messages) => dr._buildDeepReadNoteHTML({ noteTitle: "Paper", messages: rows, sync });
		const visible = render(false);
		assert.match(visible, /<h1>Paper<\/h1><div><h2>Results<\/h2>/);
		assert.match(visible, /<blockquote><p>What about A &lt; B &amp; C\?/);
		assert.doesNotMatch(visible, /data-deepread|details|summary|Item:|Markdown|请仔细阅读|Please thoroughly/);
		assert.ok(render(false, messages.slice(0, 1)).includes(prompt.split("\n")[0]));
		const managed = render(true);
		assert.equal(managed.replace(/ data-deepread-turns="[^"]*"/, ""), visible);
		assert.deepEqual(dr._readingNoteMessages(managed), messages);
		assert.deepEqual(dr._readingNoteMessages(render(true, [])), []);
		assert.equal(dr._readingNoteMessages(managed.replace("user", "system")), null);
	}
});

test("v0.12.32 indexed notes still restore quoted role labels and models", () => {
	const answer = "A\n\n---\n\n**You**\n\nB";
	const index = DeepRead._escapeHTML(JSON.stringify([[answer.length, "demo"]]));
	const html = '<pre data-deepread-md="1" data-deepread-turns="' + index + '">**AI**\n\n' + answer + '</pre>';
	assert.deepEqual(DeepRead._readingNoteMessages(html), [{ role: "assistant", content: answer, model: "demo" }]);
});

test("reading history sync updates one child, preserves manual snapshots and respects the switch", async t => {
	const items = new Map();
	const prefs = new Map();
	const library = { editable: true };
	const parent = {
		id: 17, libraryID: 1, isRegularItem: () => true,
		getField: key => ({ title: "Paper", publicationTitle: "Nature", year: "2025" })[key] || "",
		getCreatorsJSON: () => [{ creatorType: "author", lastName: "Wang" }, { creatorType: "author", lastName: "Li" }],
		getNotes: () => [...items.values()].filter(n => n.parentID === 17).map(n => n.id)
	};
	items.set(parent.id, parent);
	class Note {
		tags = new Set();
		addTag(tag) { this.tags.add(tag); }
		hasTag(tag) { return this.tags.has(tag); }
		getNote() { return this.html; }
		setNote(html) { this.html = html; }
		async saveTx() {
			await new Promise(resolve => setImmediate(resolve));
			this.id ??= 100 + items.size;
			items.set(this.id, this);
		}
	}
	global.Zotero = { Items: { get: id => items.get(id) }, Item: Note, Libraries: { get: () => library },
		Prefs: { get: k => prefs.get(k), set: (k, v) => prefs.set(k, v) } };
	DeepRead.Store = { saveHistory: async () => {} };
	DeepRead._locale = "en";
	DeepRead._currentChatDiv = { getAttribute: () => "17" };
	t.mock.method(DeepRead, "_markdownToHTML", text => DeepRead._escapeHTML(text));
	const history = [{ role: "user", content: "First question" }];
	DeepRead.chatHistory.set("17", history);
	await DeepRead.saveChatHistory("17");
	assert.equal(parent.getNotes().length, 0);
	await Promise.all([DeepRead.setReadingNoteSync(true), DeepRead.saveChatHistory("17")]);
	assert.equal(parent.getNotes().length, 1);
	const synced = items.get(parent.getNotes()[0]);
	assert.match(synced.html, /<h1>Wang et al\._Nature_2025_DeepRead<\/h1>.*First question/s);
	synced.html = synced.html.replace(/<h1>.*?<\/h1>/, "<h1>Wang et al._Nature——2025——DeepRead</h1>");
	DeepRead._currentChatDiv = null;
	await DeepRead.handleSaveAsNote(parent, null, [0]);
	const manual = items.get(parent.getNotes()[1]);
	const snapshot = manual.html;
	assert.equal(manual.tags.size, 0);
	history.push({ role: "assistant", content: "New answer" });
	await DeepRead.saveChatHistory("17");
	assert.match(synced.html, /First question.*New answer/s);
	assert.match(synced.html, /<h1>Wang et al\._Nature_2025_DeepRead<\/h1>/);
	assert.equal(parent.getNotes().length, 2);
	DeepRead.setReadingNoteSync(false);
	DeepRead.chatHistory.set("17", []);
	await DeepRead.saveChatHistory("17");
	assert.match(synced.html, /New answer/);
	DeepRead.setReadingNoteSync(true);
	library.editable = false;
	await DeepRead.saveChatHistory("17");
	assert.match(synced.html, /New answer/);
	library.editable = true;
	await DeepRead.saveChatHistory("17");
	assert.doesNotMatch(synced.html, /First question|New answer/);
	assert.equal(manual.html, snapshot);
});

test("reading note titles handle institutions, editors, abbreviated journals and absent fields", () => {
	const item = {
		getField: key => ({ publicationTitle: "Full Journal Title", journalAbbreviation: "J Abbr", date: "March 1889" })[key] || "",
		getCreatorsJSON: () => [{ creatorType: "editor", lastName: "Smith" }, { creatorType: "author", name: "WHO" }]
	};
	assert.equal(DeepRead._readingNoteTitle(item), "WHO_J Abbr_1889_DeepRead");
	item.getCreatorsJSON = () => [];
	assert.equal(DeepRead._readingNoteTitle(item), "J Abbr_1889_DeepRead");
	item.getField = () => "";
	assert.equal(DeepRead._readingNoteTitle(item), "DeepRead");
});

function setupSync(t) {
	const dr = DeepRead, saved = [], key = "88";
	const parent = { id: 88, libraryID: 2, isRegularItem: () => true, getNotes: () => [90, 91],
		getField: () => "", getCreatorsJSON: () => [] };
	const manual = { libraryID: 2, parentItemID: 88, hasTag: () => false, getNote: () => { throw Error("read manual note"); } };
	const auto = { libraryID: 2, parentItemID: 88, hasTag: tag => tag === "DeepRead/AutoSync",
		async loadDataType(type) { assert.equal(type, "note"); this.loaded = true; },
		getNote() { assert.ok(this.loaded); return this.html; }, setNote(v) { this.html = v; },
		async saveTx() { this.writes = (this.writes || 0) + 1; } };
	const items = new Map([[88, parent], [90, manual], [91, auto]]);
	global.Zotero = { Items: { get: id => items.get(id) }, Libraries: { get: () => ({ editable: true }) }, logError() {} };
	dr._locale = "en";
	dr.chatHistory.delete(key);
	t.mock.method(dr, "_pref", () => true);
	dr.Store = { async saveHistory(map, id) { saved.push(structuredClone(map.get(id))); } };
	const legacy = markdown => `<h1>old</h1><pre data-deepread-md="1">${dr._escapeHTML(markdown)}</pre>`;
	auto.html = legacy("**您**\n\nWhy <x> & \"y\"?\n\n---\n\n**AI**\n\nLine 1\n\n---\n\nLine 2");
	t.after(() => { dr.chatHistory.delete(key); dr._sendingItems.delete(88); });
	return { dr, parent, auto, saved, key, legacy };
}

test("legacy auto notes restore across languages and concurrent renders without writing back", async t => {
	const { dr, parent, auto, saved, key, legacy } = setupSync(t);
	const original = auto.html;
	await Promise.all([dr._restoreReadingNote(parent), dr._restoreReadingNote(parent)]);
	assert.deepEqual(saved, [[{ role: "user", content: 'Why <x> & "y"?' }, { role: "assistant", content: "Line 1\n\n---\n\nLine 2" }]]);
	assert.equal(auto.html, original);
	assert.equal(auto.writes, undefined);
	dr.chatHistory.get(key)[1].model = "local-label";
	auto.html = legacy("**You**\n\nWhy <x> & \"y\"?\n\n---\n\n**AI**\n\nLine 1\n\n---\n\nLine 2\n\n---\n\n**You**\n\nFollow up");
	await dr._restoreReadingNote(parent);
	assert.equal(saved[1][1].model, "local-label");
	assert.equal(saved[1][2].content, "Follow up");
	assert.equal(auto.writes, undefined);
});

test("conflicting histories, malformed notes and explicitly cleared histories stay separate", async t => {
	const { dr, parent, auto, saved, key } = setupSync(t);
	const local = [{ role: "user", content: "Local" }];
	dr.chatHistory.set(key, local);
	assert.match(await dr._restoreReadingNote(parent), /differ/);
	await dr.saveChatHistory(key);
	assert.equal(auto.writes, undefined);
	assert.equal(dr.chatHistory.get(key), local);
	dr.chatHistory.set(key, []);
	await dr._restoreReadingNote(parent);
	assert.deepEqual(dr.chatHistory.get(key), []);
	dr.chatHistory.delete(key);
	auto.html = "<h1>DeepRead</h1><pre>**You**\n\nNot a managed note</pre>";
	assert.match(await dr._restoreReadingNote(parent), /Could not restore/);
	assert.equal(saved.length, 1);
	assert.equal(dr.chatHistory.has(key), false);
});

test("deleted, foreign, loading and unsaved notes cannot replace a local conversation", async t => {
	const { dr, parent, auto, saved, key } = setupSync(t);
	auto.deleted = true;
	await dr._restoreReadingNote(parent);
	auto.deleted = false;
	auto.libraryID = 3;
	await dr._restoreReadingNote(parent);
	auto.libraryID = 2;
	dr._sendingItems.set(88, {});
	await dr._restoreReadingNote(parent);
	dr._sendingItems.clear();
	auto.loadDataType = async () => { throw new Error("sync in progress"); };
	assert.match(await dr._restoreReadingNote(parent), /Could not restore/);
	assert.equal(dr.chatHistory.has(key), false);
	assert.deepEqual(saved, []);
});

test("failed local persistence can be retried without touching the synced original", async t => {
	const { dr, parent, auto, key, saved } = setupSync(t);
	const original = auto.html;
	const save = t.mock.method(dr.Store, "saveHistory");
	save.mock.mockImplementationOnce(async () => { throw new Error("database busy"); });
	assert.match(await dr._restoreReadingNote(parent), /Could not restore/);
	assert.equal(dr.chatHistory.has(key), false);
	await dr._restoreReadingNote(parent);
	assert.equal(saved[0].length, 2);
	assert.equal(auto.html, original);
	assert.equal(auto.writes, undefined);
});

test("a note changed on another computer between import and reply cannot be silently overwritten", async t => {
	const { dr, parent, auto, key, legacy } = setupSync(t);
	await dr._restoreReadingNote(parent);
	dr.chatHistory.get(key).push({ role: "user", content: "B's new question" });
	const remote = auto.html = legacy("**You**\n\nA's new question");
	await dr.saveChatHistory(key);
	assert.equal(auto.html, remote);
	assert.equal(auto.writes, undefined);
	assert.match(await dr._restoreReadingNote(parent), /differ/);
	assert.equal(dr.chatHistory.get(key).at(-1).content, "B's new question");
});

test("a remote deletion cannot be undone by adding a reply to the stale local chat", async t => {
	const { dr, parent, auto, key, legacy } = setupSync(t);
	await dr._restoreReadingNote(parent);
	for (const md of ["**You**\n\nWhy <x> & \"y\"?", ""]) {
		const shortened = auto.html = legacy(md);
		assert.match(await dr._restoreReadingNote(parent), /differ/);
		dr.chatHistory.get(key).push({ role: "user", content: "Local follow-up" });
		await dr.saveChatHistory(key);
		assert.equal(auto.html, shortened);
		assert.equal(auto.writes, undefined);
	}
});
