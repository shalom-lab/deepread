/**
 * DeepRead Plugin Bootstrap
 * 参考 Zotero 7 官方模板结构
 */
var DeepRead;

if (typeof Services == 'undefined') {
	var { Services } = ChromeUtils.import("resource://gre/modules/Services.jsm");
}


function log(msg) {
	Zotero.logError("DeepRead: " + msg);
}

function install() {
	log("Installed");
}

async function startup({ id, version, rootURI }) {
	log("Starting up");
	
	// 注册配置页面（Zotero 7 标准方式）
	try {
		Zotero.PreferencePanes.register({
			pluginID: id,
			src: 'pref.xhtml'
		});
		log("Preference pane registered");
	} catch (error) {
		log(`Failed to register preference pane: ${error.message}`);
	}
	
	// 加载主逻辑模块
	const scriptURI = rootURI.endsWith('/') ? rootURI : rootURI + '/';
	Services.scriptloader.loadSubScript(scriptURI + 'deepread.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/Store.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/ToolRuntime.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/ZoteroInfo.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/ToolDiscovery.js');
	Services.scriptloader.loadSubScript(scriptURI + 'headless.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/OfficialMetaLookup.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/ZoteroAtomTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/OrganizeRenameTool.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/OrganizeAgent.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/SidebarOrganizeTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/AttachmentTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/TransferTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/LibraryTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'tools/ReaderTools.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/OrganizeDialog.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/McpClient.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/McpServer.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/ToolCenter.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/McpPreferences.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/SidebarChat.js');
	Services.scriptloader.loadSubScript(scriptURI + 'agents/DeepReadSidebar.js');
	DeepRead.init({ id, version, rootURI: scriptURI });

	
	try {
		await DeepRead.Store.open();
		DeepRead.chatHistory = DeepRead.Store.itemHistory();
		DeepRead.storageReady = true;
	} catch (e) {
		await DeepRead.Store.close();
		DeepRead.showAlert("DeepRead", (DeepRead._locale === "zh" ? "无法打开对话数据库：" : "Cannot open chat database: ") + e.message);
		throw e;
	}

	// 将 DeepRead 挂载到 Zotero 全局对象上，供 pref.xhtml 等独立上下文使用
	Zotero.DeepRead = DeepRead;
	DeepRead.McpServer.start();

	// i18n: locale is auto-detected inside DeepRead.init() using inline dictionaries

	// 全局注册 ItemPane 区块（Zotero 7 推荐在 startup 中完成一次性注册）
	// 窗口打开/关闭只负责渲染和清理，不再重复注册
	DeepRead.registerItemPane();
	
	// 如果窗口已经打开，立即初始化
	DeepRead.addToAllWindows();
	
	// 执行主逻辑
	await DeepRead.main();
}

function onMainWindowLoad({ window }) {
	// 窗口打开后，只做与具体窗口相关的初始化
	log("onMainWindowLoad triggered");
	if (DeepRead?.storageReady) DeepRead.addToWindow(window);
}

function onMainWindowUnload({ window }) {
	DeepRead.removeFromWindow(window);
}

async function shutdown() {
	log("Shutting down");
	DeepRead?.McpServer?.stop();
	await DeepRead?.ToolRuntime?.shutdown();
	DeepRead?.Mcp?.reset();
	if (DeepRead?.storageReady) {
		DeepRead.storageReady = false;
		DeepRead.unregisterItemPane();
		DeepRead.removeFromAllWindows();
		await DeepRead.saveChatHistory();
		await Promise.all(DeepRead._readingNoteWrites.values());
		if (DeepRead.SidebarChat && typeof DeepRead.SidebarChat.save === "function") {
			await DeepRead.SidebarChat.save();
		}
		await DeepRead.Store.close();
	}
	DeepRead = undefined;
}

function uninstall() {
	log("Uninstalled");
}
