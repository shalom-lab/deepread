/* Preferences are also a local test client of the registered tool contracts. */
(function () {
	const R = DeepRead.ToolRuntime, { t } = R;
	const key = spec => JSON.stringify([spec.server || "", spec.mcpName || spec.name]);

	async function testTool(tool, args, win) {
		const check = () => {
			if (!R.enabled(tool) || (!tool.server && (!tool.floatingChat || DeepRead.ToolRegistry[tool.name] !== tool))) {
				throw new Error(t("工具未启用或仅供内部调用", "Tool disabled or internal"));
			}
		};
		check();
		R.validate(tool, args);
		const message = R.capture(win), start = Date.now();
		let status = "error";
		try {
			let result;
			if (tool.apply) {
				const plan = await tool.run(args, message);
				if (!plan.rows.length) result = [...plan.notes, t("没有变更", "No changes")].join("\n");
				else {
					const picked = await R.review(win, plan.rows, tool.name);
					if (!picked?.size) { status = "cancelled"; return t("已取消", "Cancelled"); }
					check();
					result = await R.applyReviewed(tool, plan, picked);
				}
			} else if (tool.server || tool.annotations?.readOnlyHint !== true) {
				const rows = [{ id: "test", name: tool.name, detail: JSON.stringify(args, null, 2), selected: tool.annotations?.destructiveHint !== true }];
				const picked = await R.review(win, rows, tool.server || tool.name);
				if (!picked?.has("test")) { status = "cancelled"; return t("已取消", "Cancelled"); }
				check();
				result = tool.server ? await DeepRead.Mcp.callTool(tool, args) : await tool.run(args, message);
			} else result = await tool.run(args, message);
			status = tool.apply ? "reviewed" : "ok";
			if (!tool.server && tool.name === "deepread_read_pdf" && result?.image) return result;
			return typeof result === "string" ? result : JSON.stringify(result, null, 2);
		} finally { R.recordTool(tool, status, Date.now() - start); }
	}

	DeepRead.ToolCenter = { testTool, mount(root) {
		const el = id => root.querySelector('[data-tools="' + id + '"]');
		const doc = root.ownerDocument, list = el("list"), bridge = DeepRead.McpServer;
		const create = name => doc.createElementNS("http://www.w3.org/1999/xhtml", name);
		let rows = [], remote = [], state = [], generation = 0, testing = false;
		const selected = () => rows.find(r => key(r) === list.value);
		function status() {
			const info = bridge.status();
			el("export").checked = info.enabled;
			const ready = info.enabled && info.hostAvailable && !info.hostDisabled && info.endpoint && info.count > 0;
			const url = ready ? info.endpoint : "";
			if (el("endpoint").value !== url) el("copy-status").textContent = "";
			el("connection").hidden = !ready;
			el("endpoint").value = url;
			el("connect-prompt").textContent = ready ? t(
				`请用 Streamable HTTP 连接我本机的 DeepRead MCP（${info.endpoint}），并列出名称以 deepread_ 开头的工具。`,
				`Please connect to my local DeepRead MCP service at ${info.endpoint} using Streamable HTTP and list the tools whose names start with deepread_.`
			) : "";
			let message = "";
			if (info.enabled) {
				if (info.error) message = info.error;
				else if (!info.hostAvailable) message = t("请先安装或启用支持工具注册的 Zotero MCP 插件。", "Install or enable a Zotero MCP plugin version that supports tool registration.");
				else if (info.hostDisabled) message = t("请在 Zotero MCP 插件设置中启用服务器。", "Enable the server in the Zotero MCP plugin settings.");
				else if (!info.endpoint) message = t("请在 Zotero MCP 插件设置中检查服务器端口。", "Check the server port in the Zotero MCP plugin settings.");
				else if (!info.count) message = t("尚无可共享的工具，请检查下方工具列表。", "No tools to share. Check the tool list below.");
				else message = t(`已向 Zotero MCP 注册 ${info.count} 个工具`, `${info.count} tools registered with Zotero MCP`);
			}
			el("host").textContent = message;
		}
		function online(tool) { return !tool.server || state.some(s => s.id === tool.server && s.state === "online"); }
		function paint() {
			const tool = selected();
			if (!tool) return;
			const internal = !tool.server && !tool.floatingChat;
			const last = R.lastCall(tool);
			const about = (DeepRead._locale === "zh" && tool.descriptionZh) || tool.description || "";
			const risk = tool.risk || (tool.apply ? "review" : tool.annotations?.readOnlyHint && !tool.server ? "low" : "unknown");
			const policy = internal ? t("内部步骤", "Internal") : tool.apply || tool.server && DeepRead.SidebarChat._needsConfirm({ name: tool.name }, [tool])
				? t("需核对", "Review required") : t("只读", "Read-only");
			el("info").textContent = [about, [tool.domain || tool.server, risk, policy].join(" · "), last ?
				t("最近调用 ", "Last call ") + new Date(last.at).toLocaleString() + " · " + last.status + " · " + last.elapsedMs + " ms" : ""].filter(Boolean).join("\n");
			el("schema").textContent = JSON.stringify(tool.inputSchema || {}, null, 2);
			el("enabled").checked = R.enabled(tool); el("enabled").disabled = internal;
			el("test").disabled = testing || internal || !R.enabled(tool) || !online(tool);
		}
		function fill() {
			const native = Object.values(DeepRead.ToolRegistry);
			const prev = list.value;
			rows = DeepRead.Mcp.isEnabled() ? native.concat(remote) : native;
			list.replaceChildren();
			const groups = new Map();
			for (const spec of rows) {
				const source = spec.server || t("DeepRead 原生", "DeepRead native");
				if (!groups.has(source)) {
					const group = create("optgroup"); group.label = source; groups.set(source, group); list.appendChild(group);
				}
				const opt = create("option"); opt.value = key(spec); opt.textContent = spec.name; groups.get(source).appendChild(opt);
			}
			if (rows.some(r => key(r) === prev)) list.value = prev;
			const available = rows.filter(r => (r.server || r.floatingChat) && online(r) && R.enabled(r));
			el("counts").textContent = t("原生注册 ", "Registered native ") + native.length + t(" · 可用 ", " · Available ") + available.length +
				(R.lastOffered != null ? t(" · 上次提交模型 ", " · Last sent to model ") + R.lastOffered : "") +
				(state.length ? " · " + t("外接 MCP：", "External MCP: ") + state.map(s => s.id + " · " + s.state).join(" / ") : "");
			paint(); status();
		}
		async function refresh() {
			const token = ++generation;
			try {
				const tools = DeepRead.Mcp.isEnabled() ? await DeepRead.Mcp.listTools() : [];
				if (token !== generation) return;
				state = DeepRead.Mcp.statuses();
				remote = tools.filter(tool => !(DeepRead.Mcp.isLocalZoteroTool(tool) && bridge.exportsName(tool.mcpName)));
				fill();
			} catch (e) { el("result").textContent = e.message; }
		}
		const refreshIfOpen = () => { if (el("center").open) refresh(); };
		root.addEventListener("deepread-mcp-change", refreshIfOpen);
		el("export").onchange = () => {
			try {
				bridge.setEnabled(el("export").checked);
				refreshIfOpen();
			} catch (e) {
				status();
				el("host").textContent = e.message;
				return;
			}
			status();
		};
		el("center").ontoggle = refreshIfOpen;
		let copyTimer;
		function copy(request) {
			status();
			if (el("connection").hidden) return;
			doc.defaultView.clearTimeout(copyTimer);
			try {
				DeepRead._writeClipboard(request ? el("connect-prompt").textContent : el("endpoint").value, doc);
				el("copy-status").textContent = request ? t("已复制连接请求", "Connection request copied") : t("已复制地址", "URL copied");
				copyTimer = doc.defaultView.setTimeout(() => { el("copy-status").textContent = ""; }, 2500);
			} catch (e) { el("copy-status").textContent = e.message; }
		}
		el("copy-url").onclick = () => copy(false);
		el("copy-prompt").onclick = () => copy(true);
		el("refresh").onclick = refresh;
		el("args").value = "{}";
		list.onchange = () => { el("args").value = "{}"; el("result").textContent = ""; paint(); };
		el("enabled").onchange = () => {
			try { R.setEnabled(selected(), el("enabled").checked); fill(); DeepRead.SidebarChat._refreshMcpStatus().catch(() => {}); }
			catch (e) { el("result").textContent = e.message; paint(); }
		};
		el("test").onclick = async () => {
			if (testing) return;
			const tool = selected(); testing = true; list.disabled = true; paint();
			try {
				const result = await testTool(tool, JSON.parse(el("args").value), Zotero.getMainWindow());
				if (result?.image) {
					const image = create("img");
					image.alt = "#" + result.attachmentID + " p." + result.page;
					image.style.maxWidth = "100%";
					image.src = "data:" + result.image.mimeType + ";base64," + result.image.data;
					el("result").replaceChildren(image);
				} else el("result").textContent = result;
			}
			catch (e) { el("result").textContent = e.message || String(e); }
			finally { testing = false; list.disabled = false; paint(); }
		};
		// Keep preferences fast to open. Discovery starts when the list is expanded.
		fill();
	} };
})();
