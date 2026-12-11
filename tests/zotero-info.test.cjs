const test = require("node:test");
const assert = require("node:assert/strict");
require("../deepread.js");
require("../tools/ToolRuntime.js");
require("../tools/ZoteroInfo.js");
const spec = DeepRead.ToolRegistry.deepread_zotero_info;
const lib = { libraryID: 3, name: "Group A", libraryType: "group", editable: true, filesEditable: false };
const host = { id: "host", name: "Zotero MCP", version: "1.7", isActive: true };
const bbt = { id: "bbt", name: "Better BibTeX", version: "8", isActive: false, privateValue: "omit" };
function fixture(t) {
	let enumerations = 0;
	const api = { getAddonByID: async id => id === host.id ? host : null,
		getAddonsByTypes: async types => { assert.deepEqual(types, ["extension"]); enumerations++; return [host, bbt]; } };
	global.ChromeUtils = { importESModule: () => ({ AddonManager: api }) };
	global.Services = { appinfo: { OS: "WINNT" } };
	global.Zotero = { version: "7", locale: "zh-CN", Libraries: { get: id => id === 3 && lib, getAll: () => [lib] } };
	DeepRead.version = "1";
	DeepRead.McpServer = { hostPluginID: host.id, status: () => ({ enabled: true, hostAvailable: true, count: 1, hostDisabled: true }),
		exportsName: name => name === spec.name };
	t.mock.method(DeepRead.ToolRuntime, "enabled", () => true);
	return { api, enumerations: () => enumerations, run: (args, msg = { libraryID: 3 }) => spec.run(DeepRead.ToolRuntime.validate(spec, args), msg) };
}
test("overview uses selected library permissions and a single host lookup", async t => {
	const f = fixture(t);
	const overview = await f.run({});
	assert.equal(overview.mcp.hostPlugin.version, "1.7");
	assert.equal(overview.zoteroVersion, "7");
	assert.equal(overview.mcp.hostServerConfiguredEnabled, false);
	assert.equal(overview.currentLibrary.filesEditable, false);
	assert.equal(overview.currentLibrary.editable, true);
	assert.equal((await f.run({}, {})).currentLibrary, null);
	assert.equal(f.enumerations(), 0);
});
test("list actions filter, paginate and expose only selected fields", async t => {
	const f = fixture(t);
	const first = await f.run({ action: "plugins", limit: 1 });
	assert.equal(first.total, 2);
	assert.equal(first.nextOffset, 1);
	assert.equal((await f.run({ action: "plugins", offset: 1 })).entries[0].id, "host");
	assert.deepEqual((await f.run({ action: "plugins", query: "bIbTeX" })).entries,
		[{ id: "bbt", name: "Better BibTeX", version: "8", active: false }]);
	assert.equal((await f.run({ action: "plugins", query: "missing" })).total, 0);
	assert.equal((await f.run({ action: "libraries", query: "3" })).entries[0].id, 3);
	assert.equal((await f.run({ action: "tools", query: "zotero_info" })).entries[0].registeredWithHost, true);
});
test("uses legacy addon module and distinguishes missing host from unavailable API", async t => {
	const f = fixture(t);
	global.ChromeUtils = { importESModule() { throw Error(); }, import: () => ({ AddonManager: f.api }) };
	f.api.getAddonByID = async () => null;
	assert.equal((await f.run({})).mcp.hostLookupAvailable, true);
	assert.equal((await f.run({ action: "plugins" })).total, 2);
	delete global.ChromeUtils.import;
	assert.equal((await f.run({})).mcp.hostLookupAvailable, false);
	await assert.rejects(f.run({ action: "plugins" }), /inventory|清单/);
});
