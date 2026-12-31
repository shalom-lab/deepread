const test = require("node:test");
const assert = require("node:assert/strict");
require("../deepread.js");

test("only explicit text notes are exported, once per ID and only on command", async t => {
	const note = (id, html) => ({ id, isNote: () => true, loadDataType: async () => {}, getNote: () => html });
	const a = note(1, "<p>First</p>"), b = note(2, "<p>Second</p>");
	const parent = { isRegularItem: () => true, getAttachments: () => [], getNotes: () => [3] };
	const items = [parent, a, b, a, note(4, "<p>&nbsp;<br></p>"), { ...note(5, "Deleted"), deleted: true }];
	global.Zotero = { isWin: true };
	const write = t.mock.method(DeepRead, "_noteClipboardFile", async item => ({ path: item.id + ".md" }));
	const copy = t.mock.method(DeepRead, "_copyWindowsAttachmentFiles", async () => {});
	assert.deepEqual(await DeepRead._collectAttachmentClipboardFiles(items), [{ note: a }, { note: b }]);
	assert.equal(write.mock.callCount(), 0);
	assert.equal(await DeepRead._copyAttachmentFiles(items), 2);
	assert.deepEqual(copy.mock.calls[0].arguments[0], [{ path: "1.md" }, { path: "2.md" }]);
});

test("explicit zero checks send no files, partial checks stay scoped and a broken file does not stop later reads", async t => {
	const paper = { id: 7, isRegularItem: () => true, getAttachments: () => [1, 2, 3] };
	const read = [];
	global.Zotero = { Items: { get: id => ({ id, isPDFAttachment: () => true, getFilePathAsync: async () => {
		read.push(id);
		if (id === 2) throw Error("unavailable");
		return id + ".pdf";
	} }) } };
	t.mock.method(DeepRead, "log", () => {});
	t.mock.method(DeepRead, "_readAttachmentFile", async (path, data) => { data.files.push(path); return data; });
	assert.deepEqual((await DeepRead._getPdfData(paper, [])).files, []);
	assert.deepEqual(read, []);
	assert.deepEqual((await DeepRead._getPdfData(paper, [2, 3])).files, ["3.pdf"]);
	assert.deepEqual(read, [2, 3]);
	assert.deepEqual((await DeepRead._getPdfData(paper)).files, ["1.pdf", "3.pdf"]);
});

test("a failed child lookup or path does not hide later files or duplicate linked paths", async t => {
	const file = (id, path) => ({ id, isFileAttachment: () => true, getFilePathAsync: async () => path });
	const entries = new Map([
		[2, { ...file(2), getFilePathAsync() { throw Error("invalid link"); } }],
		[3, file(3, "paper.pdf")], [4, file(4, "PAPER.pdf")], [5, file(5, "extra.pdf")]
	]);
	global.Zotero = {
		isWin: true, File: { pathToFile: path => ({ path, exists: () => true, isFile: () => true }) },
		Items: { getAsync: async id => { if (id === 1) throw Error("unavailable"); return entries.get(id); } }
	};
	t.mock.method(DeepRead, "log", () => {});
	const paper = { isRegularItem: () => true, getAttachments: () => [1, 2, 3, 4, 5] };
	const files = await DeepRead._collectAttachmentClipboardFiles([paper, entries.get(4)]);
	assert.deepEqual(files.map(f => f.path.toLowerCase()), ["paper.pdf", "extra.pdf"]);
});
