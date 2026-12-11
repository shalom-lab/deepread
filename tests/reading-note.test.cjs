const test = require("node:test");
const assert = require("node:assert/strict");
require("../deepread.js");
require("../agents/SidebarChat.js");

test("copy note CSS uses the complete bundled stylesheet and shows setup steps only on success", async t => {
	const fs = require("node:fs");
	const path = require("node:path");
	const css = fs.readFileSync(path.join(__dirname, "../extras/deepread-note.css"), "utf8");
	const side = DeepRead.SidebarChat;
	const alerts = [];
	global.Zotero = { File: { getResourceAsync: async url => {
		assert.equal(url, "jar:file:///DeepRead.xpi!/extras/deepread-note.css");
		return css;
	} } };
	DeepRead.rootURI = "jar:file:///DeepRead.xpi!/";
	DeepRead._locale = "zh";
	t.mock.method(DeepRead, "showAlert", (...args) => alerts.push(args));
	const copy = t.mock.method(DeepRead, "_writeClipboard", value => assert.equal(value, css));
	await side._copyNoteCSS({});
	assert.equal(copy.mock.callCount(), 1);
	assert.equal(alerts.length, 1);
	assert.match(alerts[0][1], /配置编辑器[\s\S]*extensions\.zotero\.note\.css[\s\S]*重启/);
	Zotero.File.getContentsFromURLAsync = Zotero.File.getResourceAsync;
	delete Zotero.File.getResourceAsync;
	copy.mock.mockImplementation(() => { throw Error("clipboard unavailable"); });
	await side._copyNoteCSS({});
	assert.equal(copy.mock.callCount(), 2);
	assert.deepEqual(alerts[1], ["无法复制 Zotero 笔记样式", "clipboard unavailable"]);
});

test("reading history sync updates one child, preserves manual snapshots and respects the switch", async () => {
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
	DeepRead._markdownToHTML = text => DeepRead._escapeHTML(text);
	const history = [{ role: "user", content: "First question" }];
	DeepRead.chatHistory.set("17", history);
	await DeepRead.saveChatHistory("17");
	assert.equal(parent.getNotes().length, 0);
	await Promise.all([DeepRead.setReadingNoteSync(true), DeepRead.saveChatHistory("17")]);
	assert.equal(parent.getNotes().length, 1);
	const synced = items.get(parent.getNotes()[0]);
	assert.match(synced.html, /<h1>Wang et al\._Nature_2025_DeepRead<\/h1>.*First question.*Updated:/s);
	synced.html = "<h1>Wang et al._Nature——2025——DeepRead</h1>";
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
