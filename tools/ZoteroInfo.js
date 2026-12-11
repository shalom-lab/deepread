/* Read-only diagnostics shared by the floating chat and the MCP bridge. */
(function () {
	const runtime = DeepRead.ToolRuntime;
	function addonManager() {
		// Zotero 7 uses the JSM on older Gecko releases.
		try {
			return ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager;
		} catch {
			return ChromeUtils.import("resource://gre/modules/AddonManager.jsm").AddonManager;
		}
	}
	function pluginInfo(addon) {
		return { id: addon.id, name: addon.name, version: addon.version, active: addon.isActive ?? null };
	}
	function libraryInfo(lib) {
		return lib ? { id: lib.libraryID, name: lib.name, type: lib.libraryType,
			editable: lib.editable ?? null, filesEditable: lib.filesEditable ?? null } : null;
	}
	function page(rows, query, offset, limit) {
		const needle = query.trim().toLowerCase();
		const matches = rows.filter(row => [row.id, row.name].some(v => String(v).toLowerCase().includes(needle)));
		matches.sort((a, b) => a.name.localeCompare(b.name) || String(a.id).localeCompare(String(b.id)));
		const entries = matches.slice(offset, offset + limit);
		return { total: matches.length, entries, nextOffset: offset + entries.length < matches.length ? offset + entries.length : null };
	}
	DeepRead.registerTool({
		name: "deepread_zotero_info", domain: "context", source: "deepread", floatingChat: true,
		description: "Inspect Zotero/DeepRead/MCP versions, platform, locale and current library permissions. List or search installed plugins, libraries or native tool status with action and query.",
		descriptionZh: "查询 Zotero、DeepRead 和 MCP 宿主版本、平台、语言与当前库权限，或按名称和 ID 搜索插件、文献库及原生工具状态。",
		annotations: { readOnlyHint: true },
		inputSchema: { type: "object", additionalProperties: false, properties: {
			action: { type: "string", enum: ["overview", "plugins", "libraries", "tools"] },
			query: { type: "string", maxLength: 150, description: "Name or ID substring for a list action." },
			offset: { type: "integer", minimum: 0 }, limit: { type: "integer", minimum: 1, maximum: 50 }
		} },
		async run({ action = "overview", query = "", offset = 0, limit = 15 }, message) {
			if (action === "plugins") {
				let addons;
				try { addons = await addonManager().getAddonsByTypes(["extension"]); }
				catch { throw new Error(runtime.t("无法读取 Zotero 插件清单。", "Zotero plugin inventory is unavailable.")); }
				return page(addons.map(pluginInfo), query, offset, limit);
			}
			if (action === "libraries") {
				return page(Zotero.Libraries.getAll().map(libraryInfo), query, offset, limit);
			}
			if (action === "tools") {
				const rows = Object.values(DeepRead.ToolRegistry).filter(s => s.floatingChat).map(s => ({
					id: s.name, name: s.name, domain: s.domain, enabled: runtime.enabled(s),
					registeredWithHost: DeepRead.McpServer?.exportsName(s.name) ?? false, requiresReview: typeof s.apply === "function"
				}));
				return page(rows, query, offset, limit);
			}
			let hostPlugin = null, hostLookupAvailable = true;
			try {
				const addon = await addonManager().getAddonByID(DeepRead.McpServer.hostPluginID);
				if (addon) hostPlugin = pluginInfo(addon);
			} catch { hostLookupAvailable = false; }
			const bridge = DeepRead.McpServer?.status();
			const lib = message?.libraryID ? Zotero.Libraries.get(message.libraryID) : null;
			return {
				zoteroVersion: Zotero.version ?? null, deepReadVersion: DeepRead.version ?? null,
				platform: typeof Services !== "undefined" ? Services.appinfo?.OS ?? null : null,
				locale: Zotero.locale ?? null, currentLibrary: libraryInfo(lib),
				mcp: { hostPlugin, hostLookupAvailable, hostAPIAvailable: bridge?.hostAvailable ?? false,
					exportEnabled: bridge?.enabled ?? false, exportedToolCount: bridge?.count ?? 0,
					hostServerConfiguredEnabled: bridge?.hostAvailable ? !bridge.hostDisabled : null,
					externalServersEnabled: DeepRead.Mcp?.isEnabled() ?? false }
			};
		}
	});
})();
