const test = require("node:test");
const assert = require("node:assert/strict");
require("../deepread.js");
require("../tools/ToolRuntime.js");
require("../agents/SidebarChat.js");
require("../agents/OrganizeAgent.js");

const chat = DeepRead.SidebarChat, runtime = DeepRead.ToolRuntime;
const collection = { id: 12, key: "ABC", libraryID: 1, name: "Topic" };
const item = { id: 8, key: "P", libraryID: 1, getDisplayTitle: () => "Paper",
	isRegularItem: () => true, getAttachments: () => [] };
const unavailable = () => { throw Error("tree not ready"); };
function fixture(pane) {
	const win = { ZoteroPane: pane };
	const badge = { dataset: {} }, selection = {};
	const doc = { defaultView: { frameElement: { ownerDocument: { defaultView: win } } },
		querySelector: s => s.includes("collection") ? badge : selection };
	const refresh = only => chat.refreshSelection({ contentDocument: doc }, only);
	return { badge, selection, doc, win, refresh };
}

test("an unready collectionsView does not block items, chat refresh or later recovery", () => {
	const pane = { getSelectedItems: () => [item], collectionsView: {},
		getSelectedCollections() { return this.collectionsView.getSelectedCollections(); },
		getSelectedCollection: () => collection };
	const { win, doc, refresh, badge, selection } = fixture(pane);
	refresh();
	assert.deepEqual(chat._selectedCollections(doc), []);
	assert.equal(runtime.capture(win).collections, null);
	assert.equal(badge.hidden, true);
	assert.match(selection.title, /Paper/);
	pane.collectionsView.getSelectedCollections = () => [collection, { ...collection, id: 15, name: "Second" }];
	refresh(true);
	assert.match(badge.title, /Topic.*\n.*Second/);
	assert.deepEqual(runtime.capture(win).collections.map(c => c.collectionID), [12, 15]);
	pane.collectionsView = null;
	refresh(true);
	assert.equal(badge.title, "");
	assert.equal(badge.hidden, true);
});

test("legacy collection APIs are used only in the absence of newer ones", () => {
	const pane = { getSelectedCollection: () => collection };
	assert.equal(DeepRead._selectedCollections(pane)[0].collectionID, 12);
	pane.collectionsView = { getSelectedCollections: () => [] };
	assert.deepEqual(DeepRead._selectedCollections(pane), []);
	for (const value of [null, {}, [null], [collection, {}], [{ get name() { unavailable(); } }]]) {
		pane.getSelectedCollections = () => value;
		assert.equal(DeepRead._selectedCollections(pane), null);
	}
	assert.equal(DeepRead._selectedCollections({ get collectionsView() { unavailable(); } }), null);
	assert.equal(DeepRead._selectedCollections({ getSelectedCollection: unavailable }), null);
});

test("item, library and reader failures are isolated and the next tick retries the same collection", t => {
	const pane = { getSelectedCollections: () => [collection], getSelectedLibraryID: unavailable, getSelectedItems: unavailable };
	const { win, refresh, badge, selection } = fixture(pane);
	DeepRead.ReaderTools = { capture: unavailable };
	t.after(() => { delete DeepRead.ReaderTools; });
	refresh();
	assert.equal(selection.title, "");
	assert.match(badge.title, /Topic/);
	const msg = runtime.capture(win);
	assert.equal(msg.selection, null);
	assert.equal(msg.reader, null);
	assert.equal(msg.libraryID, null);
	assert.equal(msg.collections[0].collectionID, 12);
	assert.throws(() => runtime.selectedItem(msg, item.id));
	pane.getSelectedItems = () => [item];
	refresh(true);
	assert.match(selection.title, /Paper/);
	pane.getSelectedItems = () => [{ ...item, getAttachments: unavailable }];
	assert.equal(runtime.capture(win).selection, null);
});

test("multi-row selections use the plural library API and never guess across libraries", () => {
	const pane = { getSelectedLibraryIDs: () => [1], getSelectedLibraryID: unavailable,
		getSelectedItems: () => [item], getSelectedCollections: unavailable };
	const { win } = fixture(pane);
	assert.equal(runtime.capture(win).libraryID, 1);
	pane.getSelectedLibraryIDs = () => [1, 2];
	const msg = runtime.capture(win);
	assert.equal(msg.libraryID, null);
	assert.throws(() => runtime.libraryID(msg), /only one library/);
});

test("a detached frame or dead pane cannot pick up selections from another window", () => {
	global.Zotero = { getActiveZoteroPane: () => ({ getSelectedItems: () => [item, item] }) };
	assert.deepEqual(DeepRead.OrganizeAgent.getSelectedTopItems(), [item]);
	const { win, refresh } = fixture();
	Object.defineProperty(win, "ZoteroPane", { get: unavailable });
	refresh();
	assert.equal(runtime.capture(win).selection, null);
	assert.deepEqual(DeepRead._selectedTopItems(DeepRead._getPane(win)), []);
	global.Zotero.getActiveZoteroPane = unavailable;
	assert.deepEqual(DeepRead.OrganizeAgent.getSelectedTopItems(), []);
	chat.refreshSelection({ get contentDocument() { unavailable(); } });
	assert.deepEqual(chat._selectedCollections({ get defaultView() { unavailable(); } }), []);
});

test("the poller binds late item trees once, follows replacements and detaches on unload", t => {
	let tick, view;
	const win = {
		document: { getElementById: () => null, querySelector: () => null },
		ZoteroPane: { get itemsView() { return view || unavailable(); } },
		setInterval(fn) { tick = fn; return 1; }, clearInterval() { tick = null; }
	};
	const events = [];
	function tree(id) {
		return { onSelect: {
			addListener(fn) { this.listener = fn; events.push("+" + id); },
			removeListener(fn) { if (this.listener === fn) events.push("-" + id); }
		} };
	}
	const refresh = t.mock.method(DeepRead, "_refreshMultiSelectPane", () => {});
	DeepRead._installMultiSelectPane(win);
	view = tree("first");
	tick();
	tick();
	view = tree("second");
	tick();
	view.onSelect.listener();
	assert.equal(refresh.mock.callCount(), 5);
	DeepRead.removeFromWindow(win);
	assert.equal(tick, null);
	assert.deepEqual(events, ["+first", "-first", "+second", "-second"]);
});
