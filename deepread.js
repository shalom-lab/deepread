/**
 * DeepRead - 主逻辑模块
 * 参考 Zotero 7 官方模板结构
 * 注意：全局变量 DeepRead 由 bootstrap.js 声明，这里只复用，不再重新 var
 */
DeepRead = {
	id: null,
	version: null,
	rootURI: null,
	initialized: false,
	provider: null,
	chatHistory: new Map(),
	_sendingItems: new Map(),
	_replyErrors: new WeakMap(),
	_readingNoteWrites: new Map(),
	_readingNoteBases: new WeakMap(),
	ToolRegistry: Object.create(null),
	// Built-in scripts register their descriptors before Store.open() syncs the catalog.
	registerTool(tool) {
		if (!tool.name || !tool.domain || !tool.source || !tool.description) throw new Error("Incomplete DeepRead tool descriptor");
		if (Object.hasOwn(this.ToolRegistry, tool.name)) throw new Error("Duplicate DeepRead tool: " + tool.name);
		this.ToolRegistry[tool.name] = tool;
		return tool;
	},
	/** @type {string|null} Zotero 7 ItemPaneManager 返回的 section 句柄，shutdown 时 unregister */
	registeredSectionID: null,
	/** @type {HTMLElement|null} 当前渲染的聊天容器，供 _appendMessageToUI 等方法直接使用 */
	_currentChatDiv: null,

	init({ id, version, rootURI }) {
		if (this.initialized) return;
		this.id = id;
		this.version = version;
		this.rootURI = rootURI;
		this.initialized = true;
		// Detect locale once at startup
		this._locale = (typeof Zotero !== "undefined" && Zotero.locale && Zotero.locale.startsWith("zh")) ? "zh" : "en";
		try { this._migrateLegacyPrefs(); } catch (e) { /* ignore */ }
	},

	// ── Inline i18n dictionary ──
	_strings: {
		zh: {
			"star-project": "在 GitHub 给 DeepRead 点个 Star ↗",
			"model-everyday": "日常",
			"model-balanced": "均衡",
			"model-budget": "便宜",
			"summary-heading": "【摘要】",
			"table-heading": "【表格提取】",
			"title-heading": "AI \u8f85\u52a9\u9605\u8bfb",
			"current-item": "\u5f53\u524d\u6587\u732e\uff1a",
			"untitled": "\u672a\u547d\u540d",
			"tab-chat": "\u5bf9\u8bdd",
			"tab-presets": "\u8bbe\u7f6e",
			"preset-name-placeholder": "\u9884\u8bbe\u540d\u79f0",
			"btn-add-preset": "\u65b0\u5efa\u9884\u8bbe",
			"btn-save-changes": "\u4fdd\u5b58\u4fee\u6539",
			"btn-run": "\u53d1\u9001",
			"btn-fill-input": "\u586b\u5165",
			"btn-running": "\u5904\u7406\u4e2d...",
			"btn-send": "\u53d1\u9001",
			"btn-save-note": "\u5b58\u4e3a\u7b14\u8bb0",
			"btn-save-preset": "\u5b58\u4e3a\u9884\u8bbe",
			"btn-delete-selected": "\u5220\u9664\u9009\u4e2d",
			"btn-clear-all": "\u6e05\u7a7a\u5168\u90e8",
			"select-all": "\u5168\u9009",
			"role-user": "\u60a8",
			"hint-pdf": "\ud83d\udcce \u5c06\u81ea\u52a8\u6302\u8f7d {count} \u4e2a\u9644\u4ef6\u7ed9 AI",
			"hint-no-pdf": "\u26a0\ufe0f \u5f53\u524d\u65e0\u53ef\u7528\u9644\u4ef6 (\u4ec5\u57fa\u4e8e\u6807\u9898/\u6458\u8981\u5206\u6790)",
			"att-section": "\u9644\u4ef6",
			"att-selected": "\u5df2\u9009 {n}/{total}",
			"att-token-hint": "\u52fe\u9009\u7684\u9644\u4ef6\u4f1a\u5728\u6bcf\u6b21\u53d1\u9001\u65f6\u5e26\u4e0a\uff1b\u8ffd\u95ee\u53ef\u53d6\u6d88\u52fe\u9009\u4ee5\u7701 token",
			"att-expand": "\u5c55\u5f00\u9644\u4ef6",
			"att-collapse": "\u6536\u8d77\u9644\u4ef6",
			"btn-fold-all": "\u6298\u53e0\u5168\u90e8",
			"btn-unfold-all": "\u5c55\u5f00\u5168\u90e8",
			"btn-set-default": "\u8bbe\u4e3a\u9ed8\u8ba4",
			"default-mark": " [\u9ed8\u8ba4]",
			"menu-save-note": "\u5b58\u4e3a\u7b14\u8bb0",
			"menu-save-preset": "\u5b58\u4e3a\u9884\u8bbe",
			"menu-toggle": "\u6298\u53e0/\u5c55\u5f00",
			"menu-delete": "\u5220\u9664\u6d88\u606f",
			"hint-loading": "\u23f3 AI \u601d\u8003\u4e2d\uff0c\u8bf7\u7a0d\u5019...",
			"input-placeholder": "\u8f93\u5165\u4f60\u60f3\u4e86\u89e3\u7684\u5185\u5bb9\uff0c\u4f8b\u5982\u201c\u5e2e\u6211\u603b\u7ed3\u8fd9\u7bc7\u6587\u7ae0\u201d\u3002",
			"alert-title": "DeepRead",
			"alert-no-apikey": "\u8bf7\u5148\u5728\u8bbe\u7f6e\u4e2d\u914d\u7f6e API Key",
			"alert-min-presets": "\u81f3\u5c11\u4fdd\u7559\u4e00\u4e2a\u9884\u8bbe",
			"alert-check-note": "\u8bf7\u5148\u52fe\u9009\u8981\u5b58\u4e3a\u7b14\u8bb0\u7684\u6d88\u606f",
			"alert-note-ok": "\u5df2\u6210\u529f\u5c06 {count} \u6761\u6d88\u606f\u5b58\u4e3a\u7b14\u8bb0 \u2705",
			"alert-check-del": "\u8bf7\u5148\u52fe\u9009\u8981\u5220\u9664\u7684\u6d88\u606f",
			"alert-check-preset": "\u8bf7\u5148\u52fe\u9009\u8981\u5b58\u4e3a\u9884\u8bbe\u7684\u6d88\u606f\uff08\u5efa\u8bae\u52fe\u9009\u60a8\u53d1\u9001\u7684\u63d0\u793a\u8bcd\uff09",
			"alert-preset-name-prompt": "\u8bf7\u8f93\u5165\u65b0\u9884\u8bbe\u7684\u540d\u79f0\uff1a",
			"alert-preset-name-default": "\u65b0\u9884\u8bbe",
			"confirm-clear": "\u786e\u5b9a\u8981\u6e05\u7a7a\u5f53\u524d\u6587\u732e\u7684\u6240\u6709\u5bf9\u8bdd\u8bb0\u5f55\u5417\uff1f\u6b64\u64cd\u4f5c\u4e0d\u53ef\u6062\u590d\u3002",
			"confirm-delete-selected": "\u786e\u5b9a\u8981\u5220\u9664\u9009\u4e2d\u7684\u6d88\u606f\u5417\uff1f",
			"cleared": "\u8bb0\u5f55\u5df2\u6e05\u7a7a\u3002",
			"alert-cleared": "\u5bf9\u8bdd\u8bb0\u5f55\u5df2\u6e05\u7a7a \ud83d\uddd1\ufe0f",
			"render-error": "\u6e32\u67d3\u9519\u8bef",
			"summary-fail": "\u751f\u6210\u6458\u8981\u5931\u8d25\uff1a{error}",
			"extract-fail": "\u63d0\u53d6\u8868\u683c\u6570\u636e\u5931\u8d25\uff1a{error}",
			"send-fail": "\u53d1\u9001\u6d88\u606f\u5931\u8d25\uff1a{error}",
			"note-record": "DeepRead \u5bf9\u8bdd\u8bb0\u5f55",
			"untitled-item": "\u672a\u547d\u540d\u6587\u732e",
			"read-pdf-fail": "\u8bfb\u53d6\u9644\u4ef6\u5931\u8d25: ",
			"get-pdf-fail": "\u83b7\u53d6\u9644\u4ef6\u5931\u8d25: ",
			"default-preset-name": "\u6df1\u5ea6\u9605\u8bfb",
			"default-preset-prompt": "\u8bf7\u4ed4\u7ec6\u9605\u8bfb\u8fd9\u7bc7\u8bba\u6587\uff0c\u5e76\u6309\u4ee5\u4e0b\u7ed3\u6784\u603b\u7ed3\uff1a\n1. \u7814\u7a76\u80cc\u666f\u4e0e\u65f6\u95f4\u5730\u70b9\n2. \u6838\u5fc3\u95ee\u9898\u4e0e\u7814\u7a76\u76ee\u7684\n3. \u5173\u952e\u7ed3\u679c\u4e0e\u6570\u636e\n4. \u53ef\u501f\u9274\u7684\u7814\u7a76\u65b9\u6cd5\n5. \u8bba\u6587\u7684\u4eae\u70b9\u4e0e\u4e0d\u8db3\n\u8bf7\u4f7f\u7528\u4e2d\u6587\uff0c\u8bed\u8a00\u4e13\u4e1a\u7b80\u6d01\u3002",
			"alert-copy-ok": "\u590d\u5236\u6210\u529f \u2705"
		},
		en: {
			"star-project": "Star DeepRead on GitHub ↗",
			"model-everyday": "Everyday",
			"model-balanced": "Balanced",
			"model-budget": "Budget",
			"summary-heading": "Summary",
			"table-heading": "Extracted table",
			"title-heading": "AI Assisted Reading",
			"current-item": "Current item: ",
			"untitled": "Untitled",
			"tab-chat": "Chat",
			"tab-presets": "Presets",
			"preset-name-placeholder": "Preset Name",
			"btn-add-preset": "New Preset",
			"btn-save-changes": "Save Changes",
			"btn-run": "Send",
			"btn-fill-input": "Fill",
			"btn-running": "Processing...",
			"btn-send": "Send",
			"btn-save-note": "Save to Note",
			"btn-save-preset": "Save as Preset",
			"btn-delete-selected": "Delete Selected",
			"btn-clear-all": "Clear All",
			"select-all": "Select All",
			"role-user": "You",
			"hint-pdf": "\ud83d\udcce Automatically mounting {count} attachment(s) for AI",
			"hint-no-pdf": "\u26a0\ufe0f No supported attachment (title/abstract only)",
			"att-section": "Attachments",
			"att-selected": "{n}/{total} selected",
			"att-token-hint": "Checked files are attached on every send; uncheck for follow-ups to save tokens",
			"att-expand": "Expand attachments",
			"att-collapse": "Collapse attachments",
			"btn-fold-all": "Fold All",
			"btn-unfold-all": "Expand All",
			"btn-set-default": "Set as Default",
			"default-mark": " [Default]",
			"menu-save-note": "Save as Note",
			"menu-save-preset": "Save as Preset",
			"menu-toggle": "Fold/Unfold",
			"menu-delete": "Delete Message",
			"hint-loading": "\u23f3 AI is thinking, please wait...",
			"input-placeholder": "Ask anything, e.g. \"Summarize this paper for me.\"",
			"alert-title": "DeepRead",
			"alert-no-apikey": "Please configure your API Key in settings first.",
			"alert-min-presets": "At least one preset must be kept.",
			"alert-check-note": "Please check the messages you want to save as a note.",
			"alert-note-ok": "Successfully saved {count} message(s) as a note \u2705",
			"alert-check-del": "Please check the messages you want to delete.",
			"alert-check-preset": "Please check the messages to save as a preset (recommend selecting your own prompts).",
			"alert-preset-name-prompt": "Enter a name for the new preset:",
			"alert-preset-name-default": "New Preset",
			"confirm-clear": "Are you sure you want to clear all chat history for this item? This action cannot be undone.",
			"confirm-delete-selected": "Are you sure you want to delete the selected messages?",
			"cleared": "History cleared.",
			"alert-cleared": "Chat history cleared \ud83d\uddd1\ufe0f",
			"render-error": "Render error",
			"summary-fail": "Failed to generate summary: {error}",
			"extract-fail": "Failed to extract data: {error}",
			"send-fail": "Failed to send message: {error}",
			"note-record": "DeepRead Chat Record",
			"untitled-item": "Untitled Item",
			"read-pdf-fail": "Failed to read attachment: ",
			"get-pdf-fail": "Failed to get attachment: ",
			"default-preset-name": "Deep Read",
			"default-preset-prompt": "Please thoroughly read this paper and summarize it with the following structure:\n1. Research background\n2. Core problems and objectives\n3. Key results and data\n4. Methods worth adopting\n5. Highlights and limitations\nPlease use concise professional language.",
			"alert-copy-ok": "Copied successfully ✅"
		}
	},

	getString(key, params) {
		const dict = this._strings[this._locale] || this._strings["en"];
		let s = dict[key] || key;
		if (params) {
			for (const [k, v] of Object.entries(params)) {
				s = s.replace(`{${k}}`, v);
			}
		}
		return s;
	},

	log(msg) {
		Zotero.logError("DeepRead: " + msg);
	},

	showAlert(title, msg) {
		try {
			let win = null;
			if (typeof Zotero !== "undefined" && Zotero.getMainWindow) {
				win = Zotero.getMainWindow();
			}
			if (win && win.alert) {
				win.alert(title + "\n\n" + msg);
			} else if (typeof Services !== "undefined" && Services.prompt) {
				Services.prompt.alert(win || null, title, msg);
			} else {
				this.log(`ALERT: ${title} - ${msg}`);
			}
		} catch (e) {
			this.log(`showAlert Failed: ${e.message}. Msg was: ${msg}`);
		}
	},

	// A window can outlive its pane. Never substitute another window's selection.
	_getPane(win) {
		try { return win?.ZoteroPane ?? null; }
		catch { return null; }
	},

	_selectedItems(pane) {
		try {
			const items = pane?.getSelectedItems?.();
			return Array.isArray(items) ? items : null;
		} catch { return null; }
	},

	// null means unavailable, [] means a successful read with no collections.
	// Do not turn a failed multi-selection into a guessed single selection.
	_selectedCollections(pane) {
		try {
			let rows;
			if (typeof pane?.getSelectedCollections === "function") rows = pane.getSelectedCollections();
			else {
				const view = pane?.collectionsView;
				if (typeof view?.getSelectedCollections === "function") rows = view.getSelectedCollections();
				else if (typeof pane?.getSelectedCollection === "function") {
					const row = pane.getSelectedCollection();
					rows = row ? [row] : [];
				}
			}
			if (!Array.isArray(rows)) return null;
			const records = rows.map(c => ({ collectionID: c.id, key: c.key, libraryID: c.libraryID, name: c.name }));
			return records.every(c => Number.isSafeInteger(c.collectionID) && c.collectionID > 0) ? records : null;
		} catch { return null; }
	},

	_getTopLevelItem(item) {
		if (!item) return null;
		if (item.isRegularItem && item.isRegularItem()) return item;
		if (item.parentItemID) {
			const parent = Zotero.Items.get(item.parentItemID);
			if (parent) return parent;
		}
		// 如果本身是附件但没有父条目，则它自己就是顶层条目
		return item;
	},

	_getHistoryKey(item) {
		const topItem = this._getTopLevelItem(item);
		return topItem ? String(topItem.id) : String(item.id);
	},

	_xmlText(str) {
		if (!str) return "";
		return String(str).replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "");
	},

	_escapeHTML(str) {
		return this._xmlText(str)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&#39;");
	},

	_unescapeHTML(str) {
		if (!str) return "";
		return String(str)
			.replace(/&lt;/g, "<")
			.replace(/&gt;/g, ">")
			.replace(/&quot;/g, '"')
			.replace(/&#39;/g, "'")
			.replace(/&amp;/g, "&");
	},

	_katex: null,

	/** 加载内嵌 KaTeX（通用 TeX 渲染，替代手写符号替换） */
	_ensureKatex(doc) {
		if (this._katex && typeof this._katex.renderToString === "function") return this._katex;
		try {
			const win = doc && doc.defaultView;
			if (win && win.katex) {
				this._katex = win.katex;
				return this._katex;
			}
			if (typeof katex !== "undefined") {
				this._katex = katex;
				return this._katex;
			}
			const uri = this.rootURI + "vendor/katex/katex.min.js";
			if (win) {
				Services.scriptloader.loadSubScript(uri, win);
				if (win.katex) {
					this._katex = win.katex;
					return this._katex;
				}
			}
			const sandbox = {};
			Services.scriptloader.loadSubScript(uri, sandbox);
			this._katex = sandbox.katex || (typeof katex !== "undefined" ? katex : null);
			return this._katex;
		} catch (e) {
			this.log(`KaTeX load failed: ${e.message || e}`);
			return null;
		}
	},

	_injectKatexAssets(doc) {
		if (!doc) return;
		if (!doc.getElementById("deepread-katex-css") && this.rootURI) {
			const link = doc.createElement("link");
			link.id = "deepread-katex-css";
			link.rel = "stylesheet";
			link.type = "text/css";
			link.href = this.rootURI + "vendor/katex/katex.min.css";
			(doc.head || doc.documentElement).appendChild(link);
		}
		this._ensureKatex(doc);
	},

	/** 下标/上标里的中文等非 ASCII 包进 \\text{}，否则 KaTeX 会报错 */
	_prepareTexForKatex(tex) {
		let s = String(tex || "").trim();
		s = s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'");
		const wrapText = (body) => {
			if (!/[\u0080-\uFFFF]/.test(body)) return body;
			if (/\\text\s*\{/.test(body) || /\\mathrm\s*\{/.test(body)) return body;
			return `\\text{${body}}`;
		};
		s = s.replace(/_\{([^{}]*)\}/g, (_, b) => `_{${wrapText(b)}}`);
		s = s.replace(/\^\{([^{}]*)\}/g, (_, b) => `^{${wrapText(b)}}`);
		return s;
	},

	_matchingBrace(s, openIdx) {
		if (!s || s[openIdx] !== "{") return -1;
		let depth = 0;
		for (let i = openIdx; i < s.length; i++) {
			if (s[i] === "{") depth++;
			else if (s[i] === "}") {
				depth--;
				if (depth === 0) return i;
			}
		}
		return -1;
	},

	_extendLatexForward(s, i) {
		while (i < s.length) {
			const ch = s[i];
			if (ch === "{") {
				const close = this._matchingBrace(s, i);
				if (close < 0) break;
				i = close + 1;
				continue;
			}
			if (ch === "_" || ch === "^") {
				i++;
				if (s[i] === "{") {
					const close = this._matchingBrace(s, i);
					if (close < 0) break;
					i = close + 1;
				} else if (/[A-Za-z0-9]/.test(s[i] || "")) {
					while (i < s.length && /[A-Za-z0-9]/.test(s[i])) i++;
				}
				continue;
			}
			if (/\s/.test(ch)) {
				const n = s[i + 1] || "";
				if (n === "\\" || n === "_" || n === "^" || n === "(" || n === "[" || /[×·+\-*/=|)]/.test(n)) {
					i++;
					continue;
				}
				break;
			}
			if (/[×·+\-*/=|()[\]]/.test(ch)) {
				i++;
				continue;
			}
			if (ch === "\\" && /[a-zA-Z]/.test(s[i + 1] || "")) {
				i++;
				while (i < s.length && /[a-zA-Z]/.test(s[i])) i++;
				continue;
			}
			if (/[A-Za-z0-9Α-Ωα-ωφϕρφ]/.test(ch)) {
				let j = i;
				while (j < s.length && /[A-Za-z0-9Α-Ωα-ωφϕρφ]/.test(s[j])) j++;
				const n = s[j] || "";
				if (n === "_" || n === "^" || n === "\\" || /[×·+\-*/=|()[\]{}]/.test(n)) {
					i = j;
					continue;
				}
				break;
			}
			break;
		}
		return i;
	},

	_extendLatexBackward(s, i) {
		while (i > 0) {
			const ch = s[i - 1];
			if (/[\u4e00-\u9fff。；！？，：、【】《》（）]/.test(ch)) break;
			if (/[A-Za-z0-9Α-Ωα-ωφϕρφ×·+\-*/=|()[\]_^<>|\s.,]/.test(ch)) {
				i--;
				continue;
			}
			if (ch === "}") {
				let depth = 1;
				let j = i - 2;
				while (j >= 0 && depth > 0) {
					if (s[j] === "}") depth++;
					else if (s[j] === "{") depth--;
					j--;
				}
				if (depth === 0) {
					i = j + 1;
					continue;
				}
				break;
			}
			break;
		}
		while (i < s.length && /\s/.test(s[i])) i++;
		return i;
	},

	/** 把正文里无 $ 包裹的裸 LaTeX 抽成公式槽（\\rho_g、\\underbrace 等） */
	_parkBareLatex(text, parkMath) {
		const s = String(text || "");
		const re = /\\[a-zA-Z]+/g;
		const ranges = [];
		let m;
		while ((m = re.exec(s)) !== null) {
			const start = this._extendLatexBackward(s, m.index);
			const end = this._extendLatexForward(s, m.index + m[0].length);
			if (end > start) ranges.push([start, end]);
		}
		if (!ranges.length) return s;
		ranges.sort((a, b) => a[0] - b[0]);
		const merged = [];
		for (const r of ranges) {
			const last = merged[merged.length - 1];
			if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
			else merged.push(r.slice());
		}
		let out = "";
		let cursor = 0;
		for (const [a, b] of merged) {
			if (a < cursor) continue;
			out += s.slice(cursor, a);
			const frag = s.slice(a, b).trim();
			out += frag ? parkMath(frag, /\\(underbrace|overbrace|begin|frac)\b/.test(frag)) : s.slice(a, b);
			cursor = b;
		}
		out += s.slice(cursor);
		return out;
	},

	/**
	 * 用 KaTeX 渲染公式；失败时回退到转义原文
	 */
	_formatMath(tex, displayMode = false) {
		const raw = String(tex || "").trim();
		if (!raw) return "";
		const prepared = this._prepareTexForKatex(raw);
		try {
			const k = this._katex || this._ensureKatex(null);
			if (k && typeof k.renderToString === "function") {
				return k.renderToString(prepared, {
					throwOnError: false,
					displayMode: !!displayMode,
					strict: "ignore",
					trust: false
				});
			}
		} catch (e) {
			this.log(`KaTeX render failed: ${e.message || e}`);
		}
		return `<code class="dr-md-inline">${this._escapeHTML(raw)}</code>`;
	},

	_marked: null,

	/** 加载内嵌 marked（标准 Markdown → HTML） */
	_ensureMarked(doc) {
		if (this._marked && typeof this._marked.parse === "function") return this._marked;
		try {
			const win = doc && doc.defaultView;
			const bind = (mod) => {
				if (!mod) return null;
				if (typeof mod.parse === "function") return mod;
				if (mod.marked && typeof mod.marked.parse === "function") return mod.marked;
				if (typeof mod.marked === "function") {
					mod.marked.parse = mod.marked.parse || mod.marked;
					return mod.marked;
				}
				return null;
			};
			if (win && win.marked) {
				this._marked = bind(win.marked);
				if (this._marked) return this._marked;
			}
			if (typeof marked !== "undefined") {
				this._marked = bind(marked);
				if (this._marked) return this._marked;
			}
			const uri = this.rootURI + "vendor/marked/marked.umd.js";
			if (win) {
				Services.scriptloader.loadSubScript(uri, win);
				this._marked = bind(win.marked);
				if (this._marked) return this._marked;
			}
			const sandbox = {};
			Services.scriptloader.loadSubScript(uri, sandbox);
			this._marked = bind(sandbox.marked) || bind(sandbox);
			return this._marked;
		} catch (e) {
			this.log(`marked load failed: ${e.message || e}`);
			return null;
		}
	},

	/** 模型常把表格多行挤成一行（用 || 粘行），先拆开再交给 marked */
	_normalizeCollapsedTables(text) {
		const pipeCount = (s) => ((String(s).match(/\|/g) || []).length);
		return String(text || "").split("\n").map((line) => {
			if (!line.includes("||")) return line;
			if (pipeCount(line) >= 6 && /\|?\s*:?-{3,}\s*\|/.test(line)) {
				return line.replace(/\|\|/g, "|\n|");
			}
			if (pipeCount(line) >= 8) return line.replace(/\|\|/g, "|\n|");
			return line;
		}).join("\n");
	},

	/** 只在代码块/行内代码之外抽公式，避免把代码里的 $ \\ 当数学 */
	_mapOutsideCode(text, fn) {
		const parts = String(text || "").split(/(```[\s\S]*?```|`[^`\n]+`)/g);
		return parts.map((part) => {
			if (!part) return part;
			if (part.startsWith("```") || (part.startsWith("`") && part.endsWith("`"))) return part;
			return fn(part);
		}).join("");
	},

	/**
	 * Markdown → HTML：marked（GFM）+ KaTeX
	 * 原始 HTML 标签丢弃，防 XSS；模型挤成一行的表格先规范化
	 */
	_markdownToHTML(src) {
		if (!src) return "";
		const md = this._ensureMarked(null);
		let text = this._normalizeCollapsedTables(String(src));

		const mathSlots = [];
		const parkMath = (raw, displayMode = false) => {
			const i = mathSlots.length;
			mathSlots.push(this._formatMath(raw, displayMode));
			return `%%DRMATH${i}%%`;
		};

		text = this._mapOutsideCode(text, (chunk) => {
			let c = chunk
				.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => parkMath(m, true))
				.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => parkMath(m, true))
				.replace(/\\\((.+?)\\\)/g, (_, m) => parkMath(m, false))
				.replace(/\$([^\$\n]+?)\$/g, (_, m) => parkMath(m, false));
			return this._parkBareLatex(c, parkMath);
		});

		let html;
		if (md && typeof md.parse === "function") {
			try {
				if (!this._markedConfigured) {
					md.setOptions({
						gfm: true,
						breaks: false,
						pedantic: false,
						silent: true
					});
					md.use({
						tokenizer: {
							emStrong(src) {
								// In Chinese prose a closing colon or bracket often touches the next word.
								// Limit the exception to plain labels; Marked handles nested markup and escapes.
								const label = /^\*\*(?![\s*])([^*\x60\\<>\[\]_\r\n]*[：:，,。；;！？）)】》」』”’])\*\*(?=\p{Script=Han})/u.exec(src);
								if (!label) return false;
								return { type: "strong", raw: label[0], text: label[1], tokens: this.lexer.inlineTokens(label[1]) };
							}
						},
						renderer: {
							html() { return ""; },
							link({ href, title, tokens }) {
								const body = this.parser.parseInline(tokens);
								const safe = String(href || "").trim();
								if (!/^https?:\/\//i.test(safe)) return body;
								const titleAttr = title
									? ` title="${String(title).replace(/"/g, "&quot;")}"`
									: "";
								return `<a href="${safe.replace(/"/g, "&quot;")}" class="dr-md-link" rel="noopener"${titleAttr}>${body}</a>`;
							}
						}
					});
					this._markedConfigured = true;
				}
				html = md.parse(text, { async: false });
			} catch (e) {
				this.log(`marked parse failed: ${e.message || e}`);
				html = `<p>${this._escapeHTML(src)}</p>`;
			}
		} else {
			html = `<p>${this._escapeHTML(src).replace(/\n/g, "<br/>")}</p>`;
		}

		html = String(html || "").replace(/%%DRMATH(\d+)%%/g, (_, i) => mathSlots[Number(i)] || "");
		html = html.replace(/<table(\s[^>]*)?>/gi, (m, attrs) => {
			if (/class\s*=/.test(attrs || "")) {
				return `<div class="dr-md-table-wrap"><table${attrs}>`;
			}
			return `<div class="dr-md-table-wrap"><table class="dr-md-table"${attrs || ""}>`;
		}).replace(/<\/table>/gi, "</table></div>");
		return html;
	},

	_injectMarkdownStyles(doc) {
		if (!doc) return;
		const STYLE_ID = "deepread-md-style-v10";
		if (doc.getElementById(STYLE_ID)) return;
		try {
			doc.querySelectorAll("style[id^='deepread-md-style']").forEach(el => {
				if (el.id !== STYLE_ID) el.remove();
			});
		} catch (e) { /* ignore */ }

		let style = doc.getElementById(STYLE_ID);
		if (!style) {
			style = doc.createElement("style");
			style.id = STYLE_ID;
			(doc.head || doc.documentElement).appendChild(style);
		}
		// AI：蓝色点缀；用户气泡见 renderMessage（暖色）
		style.textContent = `
			#deepread-itempane-container,
			#deepread-chat-container {
				width: 100%;
				max-width: 100%;
				min-width: 0;
				overflow-x: hidden;
				box-sizing: border-box;
			}
			.deepread-msg-wrapper {
				width: 100%;
				max-width: 100%;
				min-width: 0;
				box-sizing: border-box;
				overflow-x: hidden;
			}
			.deepread-msg-wrapper.deepread-msg-assistant .deepread-msg-header {
				background: rgba(33, 150, 243, 0.05);
			}
			.deepread-msg-wrapper.deepread-msg-user .deepread-msg-header {
				background: rgba(245, 124, 0, 0.06);
			}
			.deepread-reply-status {
				display: flex;
				align-items: center;
				gap: 7px;
				padding: 6px 8px;
				font-size: 12px;
				line-height: 1.5;
				border-radius: 4px;
				color: #245f93;
				background: #f0f6fc;
			}
			.deepread-reply-status.deepread-chat-error {
				color: #a43a2a;
				background: #fff4f0;
			}
			.deepread-reply-status.deepread-loading-indicator-cls::before {
				content: "";
				width: 10px;
				height: 10px;
				flex: none;
				border: 2px solid #bed8f0;
				border-top-color: currentColor;
				border-radius: 50%;
			}
			@media (prefers-reduced-motion: no-preference) {
				.deepread-reply-status.deepread-loading-indicator-cls::before {
					animation: deepread-spin 1s linear infinite;
				}
			}
			@keyframes deepread-spin { to { transform: rotate(360deg); } }

			.deepread-msg-content {
				color: #222;
				font-size: 12px;
				line-height: 1.62;
				width: 100%;
				max-width: 100%;
				min-width: 0;
				box-sizing: border-box;
				overflow-wrap: anywhere;
				word-wrap: break-word;
				word-break: break-word;
				overflow-x: hidden;
			}
			.deepread-msg-content * {
				max-width: 100%;
				box-sizing: border-box;
				overflow-wrap: anywhere;
				word-break: break-word;
			}
			.deepread-msg-content pre,
			.deepread-msg-content .dr-md-table-wrap,
			.deepread-msg-content .katex-display {
				max-width: 100%;
				overflow-x: auto;
			}
			.deepread-msg-content > :first-child { margin-top: 0 !important; }
			.deepread-msg-content > :last-child { margin-bottom: 0 !important; }

			/* 一级/二级：问题级标题，蓝左边条 */
			.deepread-msg-content h1,
			.deepread-msg-content h2 {
				margin: 14px 0 8px;
				padding: 3px 0 3px 10px;
				border-left: 3px solid #1e88e5;
				font-weight: 700;
				line-height: 1.35;
				color: #1a1a1a;
			}
			.deepread-msg-content h1 { font-size: 15px; border-left-color: #1565c0; }
			.deepread-msg-content h2 { font-size: 14px; }

			/* 三级及以下：小节标题，不用左边条 */
			.deepread-msg-content h3 {
				margin: 10px 0 5px;
				padding: 0;
				border-left: none;
				font-size: 12.5px;
				font-weight: 600;
				line-height: 1.4;
				color: #1565c0;
			}
			.deepread-msg-content h4,
			.deepread-msg-content h5,
			.deepread-msg-content h6 {
				margin: 8px 0 4px;
				padding: 0;
				border-left: none;
				font-size: 12px;
				font-weight: 600;
				line-height: 1.4;
				color: #555;
			}

			.deepread-msg-content p { margin: 0 0 8px; }

			.deepread-msg-content ul,
			.deepread-msg-content ol {
				margin: 6px 0 10px;
				padding: 6px 10px 6px 1.6em;
				background: #f7f9fb;
				border: 1px solid #e8edf2;
				border-radius: 6px;
			}
			.deepread-msg-content ul ul,
			.deepread-msg-content ol ol,
			.deepread-msg-content ul ol,
			.deepread-msg-content ol ul {
				margin: 4px 0;
				padding: 2px 0 2px 1.2em;
				background: transparent;
				border: none;
			}
			.deepread-msg-content li {
				margin: 3px 0;
				padding-left: 2px;
				line-height: 1.55;
			}
			.deepread-msg-content li::marker {
				color: #333;
				font-weight: 600;
			}
			.deepread-msg-content ul {
				list-style-type: none;
				padding-left: 12px;
			}
			.deepread-msg-content ul > li {
				position: relative;
				padding-left: 12px;
			}
			.deepread-msg-content ul > li::before {
				content: "";
				position: absolute;
				left: 0;
				top: 0.55em;
				width: 5px;
				height: 5px;
				border-radius: 50%;
				background: #1e88e5;
			}
			.deepread-msg-content ul ul > li::before {
				background: transparent;
				border: 1.5px solid #1e88e5;
				box-sizing: border-box;
			}
			.deepread-msg-content ol {
				list-style-type: decimal;
				list-style-position: outside;
			}
			.deepread-msg-content ol > li::before { content: none; }
			.deepread-msg-content li > p { margin: 0; }

			.deepread-msg-content blockquote {
				margin: 8px 0;
				padding: 8px 10px;
				border-left: 3px solid #1e88e5;
				background: #f7f9fb;
				color: #444;
				border-radius: 0 6px 6px 0;
			}
			.deepread-msg-content blockquote p { margin: 0 0 4px; }
			.deepread-msg-content blockquote p:last-child { margin-bottom: 0; }

			.deepread-msg-content pre {
				margin: 8px 0;
				padding: 9px 11px;
				background: #f4f6f8;
				border: 1px solid #e2e8ef;
				border-radius: 6px;
				overflow-x: auto;
				font-size: 11px;
				line-height: 1.5;
				font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
				white-space: pre-wrap;
			}
			.deepread-msg-content code {
				padding: 1px 5px;
				background: #f0f2f5;
				border: 1px solid #e3e8ee;
				border-radius: 3px;
				font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
				font-size: 11px;
				color: #c62828;
			}
			.deepread-msg-content pre code {
				padding: 0;
				background: transparent;
				border: none;
				color: inherit;
			}

			.deepread-msg-content a,
			.deepread-msg-content .dr-md-link {
				color: #1565c0;
				text-decoration: none;
				border-bottom: 1px solid rgba(21, 101, 192, 0.25);
			}
			.deepread-msg-content a:hover,
			.deepread-msg-content .dr-md-link:hover {
				border-bottom-color: #1565c0;
			}

			.deepread-msg-content hr {
				border: none;
				border-top: 1px solid #e0e0e0;
				margin: 12px 0;
			}

			.deepread-msg-content .dr-md-table-wrap,
			.deepread-msg-content table {
				margin: 10px 0;
				max-width: 100%;
			}
			.deepread-msg-content .dr-md-table-wrap {
				overflow-x: auto;
				border: 1px solid #cfd8e3;
				border-radius: 8px;
				background: #fff;
				box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
			}
			.deepread-msg-content .dr-md-table-wrap table,
			.deepread-msg-content table.dr-md-table,
			.deepread-msg-content table {
				width: 100%;
				border-collapse: collapse;
				font-size: 11px;
				line-height: 1.45;
				margin: 0;
			}
			.deepread-msg-content table th,
			.deepread-msg-content table td {
				padding: 8px 10px;
				border-right: 1px solid #e8edf3;
				border-bottom: 1px solid #e8edf3;
				vertical-align: top;
				text-align: left;
				word-break: break-word;
			}
			.deepread-msg-content table th:last-child,
			.deepread-msg-content table td:last-child { border-right: none; }
			.deepread-msg-content table thead th {
				background: #edf3fa;
				font-weight: 700;
				color: #243447;
				border-bottom: 1px solid #d0dbe8;
				white-space: normal;
			}
			.deepread-msg-content table tbody tr:nth-child(even) td {
				background: #f8fafc;
			}
			.deepread-msg-content table tbody tr:hover td {
				background: #eef5ff;
			}
			.deepread-msg-content table tbody tr:last-child td {
				border-bottom: none;
			}
			.deepread-msg-content table td:first-child {
				font-weight: 600;
				color: #334155;
				background: #fafbfd;
				white-space: normal;
			}
			.deepread-msg-content table tbody tr:nth-child(even) td:first-child {
				background: #f3f6fa;
			}

			.deepread-msg-content strong { font-weight: 700; color: #111; }
			.deepread-msg-content em { font-style: italic; color: #333; }
			.deepread-msg-content del { color: #777; }
			.deepread-msg-content .katex { font-size: 1.05em; }
			.deepread-msg-content .katex-display {
				margin: 8px 0;
				padding: 6px 8px;
				overflow-x: auto;
				overflow-y: hidden;
				background: #fafbfc;
				border: 1px solid #eef1f4;
				border-radius: 6px;
			}
		`;
	},

	_getOrCreateHistory(item) {
		const key = this._getHistoryKey(item);
		let history = this.chatHistory.get(key);
		if (!history) {
			history = [];
			this.chatHistory.set(key, history);
		}
		return { key, history };
	},

	_clearResendButtons(chatDiv) {
		if (!chatDiv) return;
		chatDiv.querySelectorAll(".deepread-resend-btn").forEach(el => el.remove());
	},

	_itemChatTargets(itemID, source) {
		const targets = new Set();
		if (source?.getAttribute("data-top-item-id") === String(itemID)) targets.add(source);
		const windows = new Set(Zotero.getMainWindows());
		for (const reader of Zotero.Reader?._readers || []) {
			if (reader._window && !reader._window.closed) windows.add(reader._window);
		}
		const selector = itemID == null ? "#deepread-chat-container" : `#deepread-chat-container[data-top-item-id="${itemID}"]`;
		for (const win of windows) {
			const panes = win.document.querySelectorAll(selector);
			for (const pane of panes) targets.add(pane);
		}
		return targets;
	},

	_syncReadingChats(itemID) {
		for (const chat of this._itemChatTargets()) {
			if (chat.dataset.topItemId === String(itemID)) chat._syncReadingChat?.();
			else chat._syncBackground?.();
		}
	},

	_scrollToReply(chat) {
		if (!chat.isConnected) return;
		if (chat.clientHeight) {
			chat.scrollTop = chat.scrollHeight;
			return;
		}
		// Hidden reader tabs have no scroll range until Zotero shows them again.
		if (chat._waitingForLayout) return;
		const win = chat.ownerDocument.defaultView;
		const reveal = () => {
			if (chat.isConnected && !chat.clientHeight) return;
			observer.disconnect();
			win.clearTimeout(fallback);
			chat._waitingForLayout = false;
			if (chat.isConnected) chat.scrollTop = chat.scrollHeight;
		};
		const observer = new win.ResizeObserver(reveal);
		// Gecko can defer resize notifications in a background window.
		const fallback = win.setTimeout(reveal, 250);
		chat._waitingForLayout = true;
		observer.observe(chat);
	},

	_replyErrorText(error) {
		const zh = this._locale === "zh";
		const message = String(error?.message || error);
		if (/\b(401|403)\b|invalid api key/i.test(message)) return zh ? "请检查密钥和模型权限" : "Check your key and model access";
		if (/\b429\b|rate limit/i.test(message)) return zh ? "请求受限，请稍后重试" : "Request limit reached. Try again later";
		if (/network|timed? ?out|fetch failed/i.test(message)) return zh ? "连接失败，请检查网络" : "Check your network connection";
		return zh ? "未收到回复" : "No reply received";
	},

	_renderReplyStatus(chat, itemID) {
		const state = this._sendingItems.get(itemID);
		const last = this.chatHistory.get(String(itemID))?.at(-1);
		const error = this._replyErrors.get(last);
		const doc = chat.ownerDocument;
		const win = doc.defaultView;
		const previous = chat.querySelector(".deepread-reply-status");
		if (previous?._stopClock) previous._stopClock();
		previous?.remove();
		if (!state && !error) return;
		const row = doc.createElement("div");
		row.className = "deepread-reply-status " + (state ? "deepread-loading-indicator-cls" : "deepread-chat-error");
		const label = doc.createElement("span");
		label.setAttribute("role", "status");
		row.appendChild(label);
		const zh = this._locale === "zh";
		if (state) {
			label.textContent = state.phase;
			const clock = doc.createElement("span");
			clock.style.cssText = "font-variant-numeric:tabular-nums;color:#64748b;margin-left:auto";
			clock.setAttribute("aria-hidden", "true");
			row.appendChild(clock);
			const tick = () => {
				const seconds = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
				clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
			};
			tick();
			const timer = win.setInterval(() => {
				if (!row.isConnected || this._sendingItems.get(itemID) !== state) row._stopClock();
				else tick();
			}, 1000);
			row._stopClock = () => win.clearInterval(timer);
		} else {
			label.textContent = error;
			const retry = doc.createElement("button");
			retry.className = "zotero-button";
			retry.textContent = zh ? "重试" : "Retry";
			retry.style.cssText = "margin-left:auto;white-space:nowrap;font-size:11px";
			retry.addEventListener("click", () => chat._resend(last));
			row.appendChild(retry);
		}
		chat.appendChild(row);
		this._scrollToReply(chat);
	},

	_appendMessageToUI(msg, msgIndex, topItemID) {
		try {
			for (const chat of this._itemChatTargets(topItemID)) {
				this._clearResendButtons(chat);
				chat.appendChild(this.renderMessage(msg, chat.ownerDocument, msgIndex, { showResend: msg.role === "user" }));
				this._scrollToReply(chat);
			}
		} catch (e) {
			this.log(`Failed to append message to UI: ${e.message}`);
		}
	},

	_showLoading(topItemID) {
		try {
			for (const chatDiv of this._itemChatTargets(topItemID)) {
				const doc = chatDiv.ownerDocument;
				// 检查该容器内是否已经有加载指示器
				if (chatDiv.querySelector(".deepread-loading-indicator-cls")) continue;
				
				const loadingDiv = doc.createElement("div");
				loadingDiv.className = "deepread-loading-indicator-cls";
				loadingDiv.style.cssText = `
					margin-bottom: 10px; padding: 8px; border-radius: 4px;
					background: #fff; border-left: 3px solid #ff9800;
					font-size: 12px; color: #666; display: flex; align-items: center; gap: 8px;
				`;
				const textSpan = doc.createElement("span");
				textSpan.textContent = this.getString("hint-loading");
				loadingDiv.appendChild(textSpan);
				chatDiv.appendChild(loadingDiv);
				chatDiv.scrollTop = chatDiv.scrollHeight;
			}
		} catch (e) {
			this.log(`Failed to show loading: ${e.message}`);
		}
	},

	_hideLoading(topItemID) {
		try {
			for (const chat of this._itemChatTargets(topItemID)) {
				chat.querySelectorAll(".deepread-loading-indicator-cls").forEach(el => el.remove());
			}
		} catch (e) {
			this.log(`Failed to hide loading: ${e.message}`);
		}
	},

	_buildItemContextText(item) {
		let parts = [];
		const title = item.getField && item.getField("title");
		if (title) {
			parts.push((this._locale === "zh" ? "标题：" : "Title: ") + title);
		}
		const abstract = item.getField && item.getField("abstractNote");
		if (abstract) {
			parts.push((this._locale === "zh" ? "摘要：" : "Abstract: ") + abstract);
		}
		return parts.join("\n\n") || (this._locale === "zh" ? "该条目目前没有标题或摘要。" : "This item has no title or abstract.");
	},

	/**
	 * 根据文件路径后缀推断 MIME 类型。
	 * 支持 PDF、Word（.doc/.docx）。
	 */
	_getMimeType(filePath) {
		const ext = (filePath || "").split(".").pop().toLowerCase();
		switch (ext) {
			case "pdf": return "application/pdf";
			case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
			case "doc": return "application/msword";
			default: return "application/octet-stream";
		}
	},

	/**
	 * 判断一个附件条目是否为受支持的格式（PDF / Word）。
	 */
	_isSupportedAttachment(att) {
		if (!att) return false;
		// PDF 有专用 API
		if (att.isPDFAttachment && att.isPDFAttachment()) return true;
		// Word：通过 contentType 或文件名后缀判断
		try {
			const ct = att.attachmentContentType || "";
			if (
				ct === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
				ct === "application/msword"
			) {
				// 进一步检查路径后缀
				const path = att.attachmentPath || att.getFilePath && att.getFilePath() || "";
				const ext = path.split(".").pop().toLowerCase();
				if (["docx", "doc"].includes(ext)) return true;
			}
			// 没有 contentType 时仅靠路径后缀
			if (!ct) {
				const path = att.attachmentPath || att.getFilePath && att.getFilePath() || "";
				const ext = path.split(".").pop().toLowerCase();
				if (["docx", "doc"].includes(ext)) return true;
			}
		} catch (e) { }
		return false;
	},

	async _readAttachmentFile(filePath, pdfData) {
		try {
			const mimeType = this._getMimeType(filePath);
			let binary = "";
			if (typeof IOUtils !== "undefined") {
				let buffer = await IOUtils.read(filePath);
				for (let i = 0; i < buffer.length; i += 32768) {
					binary += String.fromCharCode.apply(null, buffer.subarray(i, i + 32768));
				}
			} else if (typeof OS !== "undefined" && OS.File) {
				let buffer = await OS.File.read(filePath);
				for (let i = 0; i < buffer.length; i += 32768) {
					binary += String.fromCharCode.apply(null, buffer.subarray(i, i + 32768));
				}
			}

			if (binary) {
				const base64Str = btoa(binary);
				if (!pdfData.files) pdfData.files = [];
				pdfData.files.push({ base64: base64Str, mimeType });
				// 保持向下兼容，第一个文件仍写入裸字段
				if (!pdfData.base64) {
					pdfData.base64 = base64Str;
					pdfData.mimeType = mimeType;
				}
			}
		} catch (e) {
			this.log(this.getString("read-pdf-fail") + e.message);
		}
		return pdfData;
	},

	async _getPdfData(item, specificItemIDs) {
		const pdfData = { text: this._buildItemContextText(this._getTopLevelItem(item)), files: [] };
		// An explicit empty selection means metadata only. Only callers without a selection use all attachments.
		const ids = specificItemIDs ?? (item.isRegularItem?.() ? item.getAttachments() : [item.id]);
		for (const id of new Set(ids)) {
			try {
				const att = id === item.id ? item : Zotero.Items.get(id);
				if (!att || att.deleted || !this._isSupportedAttachment(att)) continue;
				const path = await att.getFilePathAsync();
				if (path) await this._readAttachmentFile(path, pdfData);
			} catch (e) { this.log(this.getString("get-pdf-fail") + e.message); }
		}
		return pdfData;
	},

	PROVIDER_MODELS: {
		gemini: [
			{ value: "gemini-3.1-flash-lite-preview", label: "gemini-3.1-flash-lite" },
			{ value: "gemini-2.5-flash-lite", label: "gemini-2.5-flash-lite" },
			{ value: "gemini-3-flash-preview", label: "gemini-3-flash" },
			{ value: "gemini-2.5-flash", label: "gemini-2.5-flash" }
		],
		openai: [
			{ value: "gpt-6.1-sol", tier: "model-everyday" },
			{ value: "gpt-6.1-terra", tier: "model-balanced" },
			{ value: "gpt-6-luna", tier: "model-budget" }
		],
		deepseek: [
			{ value: "deepseek-flash", label: "deepseek-flash (V4.1-Flash)" }
		]
	},

	_modelIDs(provider, text) {
		const defaults = this.PROVIDER_MODELS[provider].map(m => m.value);
		const value = text ?? this._pref(`extensions.deepread.${provider}.models`, "");
		const ids = Array.from(new Set(String(value).split(/[\r\n,，]+/).map(id => id.trim()).filter(Boolean)));
		return ids.length ? ids : defaults;
	},

	async updateModelList(provider, field) {
		const ids = this._modelIDs(provider, field.value);
		field.value = ids.join("\n");
		this._setPref(`extensions.deepread.${provider}.models`, field.value);
		const key = this._modelPrefKey(provider);
		if (!ids.includes(this._pref(key, ""))) this._setPref(key, ids[0]);
		await this.syncProviderConfig();
		await this._syncModelPickers();
	},

	_zoteroMcpEndpoint() {
		const port = this._pref("extensions.zotero.zotero-mcp-plugin.mcp.server.port", 23120);
		if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
		return port === 80 ? "http://127.0.0.1/mcp" : `http://127.0.0.1:${port}/mcp`;
	},

	_pref(key, fallback) {
		try {
			const v = Zotero.Prefs.get(key, true);
			return (v === undefined || v === null || v === "") ? fallback : v;
		} catch (e) {
			return fallback;
		}
	},

	_setPref(key, value) {
		try {
			Zotero.Prefs.set(key, value, true);
			// 再读回确认；个别环境下第三参行为不一致时回退再写一次
			const got = Zotero.Prefs.get(key, true);
			if (got !== value) {
				Zotero.Prefs.set(key, value);
			}
		} catch (e) {
			try {
				Zotero.Prefs.set(key, value);
			} catch (e2) {
				this.log(`Failed to set pref ${key}: ${e2.message || e.message}`);
			}
		}
	},

	_migrateLegacyPrefs() {
		try {
			const legacyKey = Zotero.Prefs.get("extensions.deepread.apiKey", true);
			const geminiKey = Zotero.Prefs.get("extensions.deepread.gemini.apiKey", true);
			if (legacyKey && !geminiKey) {
				this._setPref("extensions.deepread.gemini.apiKey", legacyKey);
			}
			const legacyModel = Zotero.Prefs.get("extensions.deepread.model", true);
			const geminiModel = Zotero.Prefs.get("extensions.deepread.gemini.model", true);
			if (legacyModel && !geminiModel) {
				this._setPref("extensions.deepread.gemini.model", legacyModel);
			}
			if (!Zotero.Prefs.get("extensions.deepread.provider", true)) {
				this._setPref("extensions.deepread.provider", "gemini");
			}
			if (!Zotero.Prefs.get("extensions.deepread.openai.baseUrl", true)) {
				this._setPref("extensions.deepread.openai.baseUrl", "https://api.openai.com/v1");
			}
			if (!Zotero.Prefs.get("extensions.deepread.openai.model", true)) {
				this._setPref("extensions.deepread.openai.model", "gpt-6.1-sol");
			}
			if (!Zotero.Prefs.get("extensions.deepread.deepseek.baseUrl", true)) {
				this._setPref("extensions.deepread.deepseek.baseUrl", "https://api.deepseek.com");
			}
			if (!Zotero.Prefs.get("extensions.deepread.deepseek.model", true)) {
				this._setPref("extensions.deepread.deepseek.model", "deepseek-flash");
			}
			if (!Zotero.Prefs.get("extensions.deepread.deepseek.parsePurpose", true)) {
				this._setPref("extensions.deepread.deepseek.parsePurpose", "rich_layout_recognition");
			}
			if (!Zotero.Prefs.get("extensions.deepread.gemini.model", true)) {
				this._setPref("extensions.deepread.gemini.model", "gemini-3.1-flash-lite-preview");
			}
			if (Zotero.Prefs.get("extensions.deepread.sidebar.enabled", true) === undefined
				|| Zotero.Prefs.get("extensions.deepread.sidebar.enabled", true) === null
				|| Zotero.Prefs.get("extensions.deepread.sidebar.enabled", true) === "") {
				this._setPref("extensions.deepread.sidebar.enabled", true);
			}

			if (this._pref("extensions.deepread.reading.syncNote", null) === null) {
				this._setPref("extensions.deepread.reading.syncNote", false);
			}
			for (const provider of Object.keys(this.PROVIDER_MODELS)) {
				const key = `extensions.deepread.${provider}.models`;
				if (Zotero.Prefs.get(key, true) == null) {
					const ids = this.PROVIDER_MODELS[provider].map(m => m.value);
					const current = this._pref(this._modelPrefKey(provider), "");
					if (current && !ids.includes(current)) ids.push(current);
					this._setPref(key, ids.join("\n"));
				}
			}

			// 仅 Gemini 保留可调 temperature；旧共用值迁过去
			const emptyPref = (v) => v === undefined || v === null || v === "";
			const legacyTemp = Zotero.Prefs.get("extensions.deepread.temperature", true);
			const geminiTempKey = "extensions.deepread.gemini.temperature";
			if (emptyPref(Zotero.Prefs.get(geminiTempKey, true))) {
				this._setPref(geminiTempKey, String(emptyPref(legacyTemp) ? 0.3 : legacyTemp));
			}
		} catch (e) {
			this.log(`migrateLegacyPrefs: ${e.message}`);
		}
	},

	_ensureProviderScripts() {
		if (typeof BaseAIProvider === "undefined") {
			Services.scriptloader.loadSubScript(this.rootURI + "providers/BaseAIProvider.js");
		}
		if (typeof GeminiProvider === "undefined") {
			Services.scriptloader.loadSubScript(this.rootURI + "providers/GeminiProvider.js");
		}
		if (typeof OpenAIProvider === "undefined") {
			Services.scriptloader.loadSubScript(this.rootURI + "providers/OpenAIProvider.js");
		}
		if (typeof DeepSeekProvider === "undefined") {
			Services.scriptloader.loadSubScript(this.rootURI + "providers/DeepSeekProvider.js");
		}
	},

	async initializeProvider() {
		try {
			this._migrateLegacyPrefs();
			const config = await this.loadConfig();
			if (!config.apiKey) {
				this.provider = null;
				this.log(`No API key for provider=${config.provider}`);
				return;
			}

			this._ensureProviderScripts();
			const common = {
				apiKey: config.apiKey,
				model: config.model,
				temperature: config.temperature,
				maxTokens: config.maxTokens,
				baseUrl: config.baseUrl,
				parsePurpose: config.parsePurpose
			};

			if (config.provider === "openai") {
				if (typeof OpenAIProvider === "undefined") throw new Error("Failed to load OpenAIProvider");
				this.provider = new OpenAIProvider(common);
			} else if (config.provider === "deepseek") {
				if (typeof DeepSeekProvider === "undefined") throw new Error("Failed to load DeepSeekProvider");
				this.provider = new DeepSeekProvider(common);
			} else {
				if (typeof GeminiProvider === "undefined") throw new Error("Failed to load GeminiProvider");
				this.provider = new GeminiProvider(common);
			}
			if (this.provider) this.provider.config._providerName = config.provider;
			this.log(`${config.provider} provider initialized (model=${config.model})`);
		} catch (error) {
			this.provider = null;
			this.log(`Failed to initialize provider: ${error.message}`);
		}
	},

	_parseTemp(v, fallback = 0.3) {
		let t = (typeof v === "number") ? v : parseFloat(v);
		if (Number.isNaN(t)) t = fallback;
		return Math.max(0, Math.min(1, t));
	},

	_parseTokens(v, fallback = 4096) {
		let n = (typeof v === "number") ? v : parseInt(v, 10);
		if (Number.isNaN(n)) n = fallback;
		return Math.max(1, Math.min(8192, n));
	},

	async loadConfig() {
		try {
			this._migrateLegacyPrefs();
			const provider = String(this._pref("extensions.deepread.provider", "gemini") || "gemini").toLowerCase();

			let apiKey = "";
			let model = "";
			let baseUrl = "";
			let parsePurpose = "rich_layout_recognition";
			let temperature = 0.3;
			let maxTokens = 4096;

			if (provider === "openai") {
				apiKey = this._pref("extensions.deepread.openai.apiKey", "") || "";
				model = this._pref("extensions.deepread.openai.model", "gpt-6.1-sol") || "gpt-6.1-sol";
				baseUrl = this._pref("extensions.deepread.openai.baseUrl", "https://api.openai.com/v1") || "https://api.openai.com/v1";
				temperature = this._parseTemp(this._pref("extensions.deepread.openai.temperature", 0.3), 0.3);
				maxTokens = this._parseTokens(this._pref("extensions.deepread.openai.maxTokens", 4096), 4096);
			} else if (provider === "deepseek") {
				apiKey = this._pref("extensions.deepread.deepseek.apiKey", "") || "";
				model = this._pref("extensions.deepread.deepseek.model", "deepseek-flash") || "deepseek-flash";
				baseUrl = this._pref("extensions.deepread.deepseek.baseUrl", "https://api.deepseek.com") || "https://api.deepseek.com";
				parsePurpose = this._pref("extensions.deepread.deepseek.parsePurpose", "rich_layout_recognition")
					|| "rich_layout_recognition";
				temperature = this._parseTemp(this._pref("extensions.deepread.deepseek.temperature", 0.3), 0.3);
				maxTokens = this._parseTokens(this._pref("extensions.deepread.deepseek.maxTokens", 4096), 4096);
			} else {
				apiKey = this._pref("extensions.deepread.gemini.apiKey", "")
					|| this._pref("extensions.deepread.apiKey", "")
					|| "";
				model = this._pref("extensions.deepread.gemini.model", "")
					|| this._pref("extensions.deepread.model", "gemini-3.1-flash-lite-preview")
					|| "gemini-3.1-flash-lite-preview";
				temperature = this._parseTemp(
					this._pref("extensions.deepread.gemini.temperature",
						this._pref("extensions.deepread.temperature", 0.3)),
					0.3
				);
				maxTokens = this._parseTokens(
					this._pref("extensions.deepread.gemini.maxTokens",
						this._pref("extensions.deepread.maxTokens", 8192)),
					8192
				);
			}

			const available = this._modelIDs(this.PROVIDER_MODELS[provider] ? provider : "gemini");
			if (!available.includes(model)) model = available[0];

			const config = {
				provider: (provider === "openai" || provider === "deepseek") ? provider : "gemini",
				apiKey,
				model,
				baseUrl,
				parsePurpose,
				temperature,
				maxTokens
			};

			this.log(`loadConfig: provider=${config.provider}, hasKey=${!!config.apiKey}, model=${config.model}, temp=${config.temperature}, tokens=${config.maxTokens}`);
			return config;
		} catch (error) {
			this.log(`Failed to load config: ${error.message}`);
			return {
				provider: "gemini",
				apiKey: "",
				model: "gemini-3.1-flash-lite-preview",
				baseUrl: "",
				parsePurpose: "rich_layout_recognition",
				temperature: 0.3,
				maxTokens: 8192
			};
		}
	},

	async syncProviderConfig() {
		const config = await this.loadConfig();
		const needRebuild = !this.provider || this.provider.config._providerName !== config.provider;

		if (needRebuild) {
			await this.initializeProvider();
			return;
		}

		this.provider.config.apiKey = config.apiKey;
		this.provider.config.model = config.model;
		this.provider.config.temperature = config.temperature;
		this.provider.config.maxTokens = config.maxTokens;
		this.provider.config.baseUrl = config.baseUrl;
		this.provider.config.parsePurpose = config.parsePurpose;
		if (typeof this.provider.baseURL !== "undefined" && config.baseUrl) {
			this.provider.baseURL = String(config.baseUrl).replace(/\/$/, "");
		}
	},

	_modelPrefKey(provider) {
		if (provider === "openai") return "extensions.deepread.openai.model";
		if (provider === "deepseek") return "extensions.deepread.deepseek.model";
		return "extensions.deepread.gemini.model";
	},

	_providerGroupLabel(provider) {
		if (provider === "openai") return "OpenAI";
		if (provider === "deepseek") return "DeepSeek";
		return "Gemini";
	},

	_findModelLabel(provider, model) {
		const list = this.PROVIDER_MODELS[provider] || [];
		const hit = list.find(m => m.value === model);
		if (hit?.tier) return model + " (" + this.getString(hit.tier) + ")";
		return hit ? hit.label : (model || "");
	},

	_closePickerMenus(doc, except) {
		if (!doc) return;
		doc.querySelectorAll(".deepread-picker-menu").forEach(menu => {
			if (except && menu === except) return;
			menu.style.display = "none";
			menu.previousElementSibling?.setAttribute("aria-expanded", "false");
		});
	},

	/** @deprecated 兼容旧调用 */
	_closeModelPickerMenus(doc, except) {
		this._closePickerMenus(doc, except);
	},

	_bindPickerValue(picker) {
		Object.defineProperty(picker, "value", {
			configurable: true,
			enumerable: true,
			get() { return picker.getAttribute("data-value") || ""; },
			set(v) { picker.setAttribute("data-value", v == null ? "" : String(v)); }
		});
		picker.getValue = () => picker.value;
	},

	_stylePickerOption(opt, selected) {
		opt.style.cssText = `
			padding: 5px 10px 5px 14px;
			font-size: 11px;
			line-height: 1.35;
			cursor: pointer;
			color: #222;
			background: ${selected ? "#e8f0fe" : "transparent"};
			font-weight: ${selected ? "600" : "400"};
		`;
		opt.onmouseenter = () => {
			opt.style.background = selected ? "#d2e3fc" : "#f0f4f8";
		};
		opt.onmouseleave = () => {
			opt.style.background = selected ? "#e8f0fe" : "transparent";
		};
	},

	/** 自定义模型下拉：分组标题与选项缩进统一，避开原生 optgroup 在 Windows 上错位 */
	_fillModelPicker(picker, selectedProvider, selectedModel) {
		if (!picker) return;
		const doc = picker.ownerDocument;
		const cur = `${selectedProvider || "gemini"}|${selectedModel || ""}`;
		picker.setAttribute("data-value", cur);

		const btn = picker.querySelector(".deepread-picker-btn") || picker.querySelector(".deepread-model-picker-btn");
		const menu = picker.querySelector(".deepread-picker-menu") || picker.querySelector(".deepread-model-picker-menu");
		if (!btn || !menu) return;

		menu.innerHTML = "";
		let matched = false;

		Object.keys(this.PROVIDER_MODELS).forEach(provider => {
			const head = doc.createElement("div");
			head.className = "deepread-model-group-label";
			head.textContent = this._providerGroupLabel(provider);
			head.style.cssText = `
				padding: 5px 10px 3px;
				font-size: 10px;
				font-weight: 700;
				color: #666;
				background: #f3f4f6;
				letter-spacing: 0.02em;
				user-select: none;
			`;
			menu.appendChild(head);

			this._modelIDs(provider).forEach(model => {
				const label = this._findModelLabel(provider, model);
				const val = `${provider}|${model}`;
				const opt = doc.createElement("div");
				opt.className = "deepread-model-option";
				opt.setAttribute("data-value", val);
				opt.textContent = label;
				const selected = val === cur;
				if (selected) matched = true;
				this._stylePickerOption(opt, selected);
				opt.addEventListener("click", async (e) => {
					e.stopPropagation();
					this._closePickerMenus(doc);
					if (val === picker.getAttribute("data-value")) return;
					picker.setAttribute("data-value", val);
					btn.textContent = label;
					try {
						await this._applyChatModelSelection(val);
						await this._syncModelPickers();
					} catch (err) {
						this.log(`model switch failed: ${err.message}`);
						this.showAlert("DeepRead", err.message || String(err));
					}
				});
				menu.appendChild(opt);
			});
		});

		if (!matched && selectedProvider && selectedModel) {
			const val = `${selectedProvider}|${selectedModel}`;
			const opt = doc.createElement("div");
			opt.className = "deepread-model-option";
			opt.setAttribute("data-value", val);
			opt.textContent = selectedModel;
			opt.style.cssText = `
				padding: 5px 10px 5px 18px;
				font-size: 11px;
				cursor: pointer;
				background: #e8f0fe;
				font-weight: 600;
			`;
			menu.appendChild(opt);
			btn.textContent = selectedModel;
		} else {
			btn.textContent = this._findModelLabel(selectedProvider || "gemini", selectedModel) || selectedModel || "Model";
		}
	},

	_createPickerShell(doc, { id, className, title, menuUp = true }) {
		const picker = doc.createElement("div");
		picker.id = id || "";
		picker.className = className || "";
		picker.style.cssText = `
			flex: 1;
			min-width: 0;
			position: relative;
		`;

		const btn = doc.createElement("button");
		btn.type = "button";
		btn.className = "deepread-picker-btn";
		btn.setAttribute("aria-expanded", "false");
		btn.title = title || "";
		btn.style.cssText = `
			width: 100%;
			box-sizing: border-box;
			font-size: 11px;
			padding: 4px 22px 4px 6px;
			border: 1px solid rgba(0,0,0,0.15);
			border-radius: 4px;
			background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23666'/%3E%3C/svg%3E") no-repeat right 7px center;
			cursor: pointer;
			text-align: left;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
			color: #222;
		`;

		const menu = doc.createElement("div");
		menu.className = "deepread-picker-menu";
		menu.style.cssText = `
			display: none;
			position: absolute;
			left: 0;
			right: 0;
			${menuUp ? "bottom: calc(100% + 4px);" : "top: calc(100% + 4px);"}
			max-height: 240px;
			overflow-y: auto;
			background: #fff;
			border: 1px solid rgba(0,0,0,0.18);
			border-radius: 6px;
			box-shadow: 0 6px 18px rgba(0,0,0,0.12);
			z-index: 1000;
			padding: 4px 0;
		`;

		btn.addEventListener("mousedown", (e) => e.stopPropagation());
		btn.addEventListener("click", (e) => {
			e.stopPropagation();
			const open = menu.style.display !== "none" && menu.style.display !== "";
			this._closePickerMenus(doc, open ? null : menu);
			menu.style.display = open ? "none" : "block";
			btn.setAttribute("aria-expanded", String(!open));
		});
		menu.addEventListener("mousedown", (e) => e.stopPropagation());
		menu.addEventListener("click", (e) => e.stopPropagation());

		if (!doc.documentElement.hasAttribute("data-deepread-picker-doc")) {
			doc.documentElement.setAttribute("data-deepread-picker-doc", "1");
			doc.addEventListener("click", e => {
				if (!e.target.closest?.(".deepread-picker-btn, .deepread-picker-menu")) this._closePickerMenus(doc);
			}, true);
		}

		picker.appendChild(btn);
		picker.appendChild(menu);
		this._bindPickerValue(picker);
		return picker;
	},

	_createModelPicker(doc) {
		return this._createPickerShell(doc, {
			className: "deepread-model-picker deepread-chat-model-select-cls",
			title: this._locale === "zh" ? "选择服务商与模型" : "Choose provider & model",
			menuUp: true
		});
	},

	_createPresetPicker(doc) {
		return this._createPickerShell(doc, {
			id: "deepread-preset-select",
			className: "deepread-preset-picker",
			title: this._locale === "zh" ? "选择提示词预设" : "Choose prompt preset",
			menuUp: false
		});
	},

	_pinnedPresets(presets) {
		return presets.filter(p => Number.isFinite(p.pinOrder) && p.pinOrder > 0).sort((a, b) => a.pinOrder - b.pinOrder);
	},

	_togglePresetPin(preset, sidebar) {
		const position = sidebar ? -1 : this.cachedPresets.indexOf(preset);
		const update = async () => {
			const { presets, defaultId } = await this.Store.readPresets(sidebar);
			// Item presets can have identical names and prompts. Prefer the selected row.
			const matches = p => p && p.name === preset.name && p.prompt === preset.prompt && (p.pinOrder || 0) === (preset.pinOrder || 0);
			const index = preset.id ? presets.findIndex(p => p.id === preset.id)
				: matches(presets[position]) ? position : presets.findIndex(matches);
			if (index < 0 || (presets[index].pinOrder > 0) !== (preset.pinOrder > 0)) return;
			const p = presets[index];
			p.pinOrder = p.pinOrder > 0 ? 0 : 1 + presets.reduce((max, row) =>
				Number.isFinite(row.pinOrder) ? Math.max(max, row.pinOrder) : max, 0);
			if (sidebar) await this.SidebarChat.savePrompts(presets, defaultId);
			else await this.savePromptPresets(presets);
		};
		const pending = (this._presetPinWrite || Promise.resolve()).then(update);
		this._presetPinWrite = pending.catch(() => {});
		return pending;
	},

	_presetIcon(doc, path, size = 17) {
		const ns = "http://www.w3.org/2000/svg";
		const svg = doc.createElementNS(ns, "svg"), shape = doc.createElementNS(ns, "path");
		for (const [key, value] of Object.entries({ width: size, height: size, viewBox: "0 0 24 24", fill: "none",
			stroke: "currentColor", "stroke-width": 1.8, "stroke-linejoin": "round", "stroke-linecap": "round", "aria-hidden": true })) {
			svg.setAttribute(key, value);
		}
		svg.style.pointerEvents = "none";
		shape.setAttribute("d", path);
		svg.appendChild(shape);
		return svg;
	},

	_noteStyleState() {
		const css = Zotero.Prefs.get("note.css") ?? "";
		if (typeof css !== "string") throw new Error("Invalid Zotero note.css preference");
		const saved = Zotero.Prefs.get("extensions.deepread.noteStyle", true);
		const marker = "\n/* DeepRead:note-style */\n";
		const managed = typeof saved === "string" && saved.startsWith(marker) &&
			saved.endsWith("/* /DeepRead:note-style */") && css.includes(saved);
		// Recognize a verbatim stylesheet pasted from the old Copy CSS button.
		const manual = this._noteCSS && [this._noteCSS, this._noteCSS.replace(/\n/g, "\r\n")]
			.find(sheet => css.includes(sheet));
		return { css, marker, managed, saved, block: managed ? saved : manual };
	},

	async _setNoteStyle(action) {
		if (!this._noteCSS) {
			const url = this.rootURI + "extras/deepread-note.css";
			const sheet = Zotero.File.getResourceAsync ? await Zotero.File.getResourceAsync(url) : await Zotero.File.getContentsFromURLAsync(url);
			if (!sheet?.trim()) throw new Error("Empty DeepRead stylesheet");
			this._noteCSS = sheet.trim().replace(/\r\n?/g, "\n");
		}
		// Read after loading the resource so changes made in another window survive.
		const { css, marker, managed, saved, block } = this._noteStyleState();
		if (action === "refresh" && !managed) return;
		if (!managed && css.includes(marker.trim())) {
			throw new Error(this._locale === "zh" ? "样式已手动修改，已保留原样。" : "Manually edited styles were kept.");
		}
		if ((action === "apply" && block) || (action === "remove" && !block)) return;
		const next = action === "remove" ? "" : marker + this._noteCSS + "\n/* /DeepRead:note-style */";
		const updated = block ? css.replace(block, () => next) : css + next;
		if (css === updated) return;
		// Save only our own block. Never replace or restore a snapshot of the user's CSS.
		const key = "extensions.deepread.noteStyle";
		try {
			Zotero.Prefs.set(key, next, true);
			if (Zotero.Prefs.get(key, true) !== next) throw new Error("Unable to save DeepRead style");
			Zotero.Prefs.set("note.css", updated);
			if (Zotero.Prefs.get("extensions.zotero.note.css", true) !== updated) throw new Error("Zotero did not save note.css");
		} catch (error) {
			// A read-back failure can happen after a successful write. Roll back
			// only values still matching this operation, never a subsequent edit.
			if (Zotero.Prefs.get("note.css") === updated) Zotero.Prefs.set("note.css", css);
			if (Zotero.Prefs.get(key, true) === next) Zotero.Prefs.set(key, saved || "", true);
			throw error;
		}
	},

	_paintNoteStyle(button, action) {
		if (!button) return;
		const zh = this._locale === "zh";
		const hint = button._noteStyleHint.firstElementChild;
		let active = false, edited = false;
		try {
			const state = this._noteStyleState();
			active = !!state.block;
			edited = !state.managed && state.css.includes(state.marker.trim());
		} catch { /* report preference errors on click */ }
		button.setAttribute("aria-pressed", String(active));
		button.textContent = active ? (zh ? "移除笔记样式" : "Remove note style") : (zh ? "应用笔记样式" : "Apply note style");
		button.title = active ? (zh ? "仅移除 DeepRead 样式，保留其他样式" : "Remove only the DeepRead style")
			: (zh ? "应用于本机所有 Zotero 笔记，保留自定义样式" : "Style all Zotero notes on this device and keep custom CSS");
		if (edited) {
			hint.textContent = zh ? "检测到手动修改，已保留你的笔记样式。" : "Your manual edits to the DeepRead style have been preserved.";
		} else if (action === "error") {
			hint.textContent = zh ? "未能保存样式，请重试。" : "Could not save the style. Try again.";
		} else if (active) {
			hint.textContent = zh ? "已应用到本机所有笔记，正文未改。" : "Applied to all notes on this device. Content is unchanged.";
		} else if (action === "remove") {
			hint.textContent = zh ? "已移除 DeepRead 排版，其他自定义样式已保留。" : "DeepRead styling removed. Your other custom styles are intact.";
		} else {
			hint.textContent = zh ? "调整本机所有笔记的字号、标题和间距，不改正文。" : "Adjusts text size, headings and spacing in all notes on this device. Content stays unchanged.";
		}
	},

	_noteStyleHintID: 0,
	_bindNoteStyle(button) {
		const create = tag => button.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", tag);
		const floating = button.classList.contains("btn-link");
		const group = create("span"), toggle = create("button");
		group.style.cssText = "display:inline-flex;align-items:center;align-self:flex-start;gap:2px;max-width:100%;flex:none";
		toggle.type = "button";
		toggle.dataset.act = "note-style-details";
		toggle.style.cssText = "display:inline-grid;place-items:center;flex:none;width:22px;height:22px;padding:0;margin:0;border:0;border-radius:4px;appearance:none;background:transparent;color:#5744e6;cursor:pointer";
		const arrow = this._presetIcon(button.ownerDocument, "M5 9l7 7 7-7", 15);
		toggle.appendChild(arrow);
		const hint = create("small");
		hint.id = "deepread-note-style-hint-" + ++this._noteStyleHintID;
		hint.style.cssText = "font:12px/1.45 system-ui;opacity:.76;overflow-wrap:anywhere;min-width:0;" +
			(floating ? "flex:none;margin-top:-5px" : "order:1;flex:0 0 100%");
		const status = create("span"), path = create("span"), key = create("code");
		status.setAttribute("role", "status");
		path.style.cssText = "display:block;margin-top:3px;font-size:11px";
		path.textContent = this._locale === "zh" ? "Zotero 设置 → 高级 → 设置编辑器" : "Zotero Settings → Advanced → Config Editor";
		key.style.cssText = "display:block;font-size:11px;user-select:all;cursor:text";
		key.textContent = "extensions.zotero.note.css";
		hint.append(status, path, key);
		button.before(group);
		group.append(button, toggle);
		group.after(hint);
		button._noteStyleHint = hint;
		button.setAttribute("aria-describedby", hint.id);
		toggle.setAttribute("aria-controls", hint.id);
		const expand = open => {
			hint.hidden = !open;
			toggle.setAttribute("aria-expanded", String(open));
			toggle.title = this._locale === "zh" ? (open ? "收起笔记样式说明" : "展开笔记样式说明")
				: (open ? "Hide note style details" : "Show note style details");
			toggle.setAttribute("aria-label", toggle.title);
			arrow.style.transform = open ? "rotate(180deg)" : "";
		};
		expand(false);
		toggle.onclick = () => expand(hint.hidden);
		this._paintNoteStyle(button);
		button.onclick = async () => {
			if (button.disabled) return;
			button.disabled = true;
			const action = button.getAttribute("aria-pressed") === "true" ? "remove" : "apply";
			try {
				await this._setNoteStyle(action);
				const docs = new Set([button.ownerDocument, this.SidebarChat?._doc?.()]);
				for (const win of Zotero.getMainWindows?.() || []) docs.add(win.document);
				for (const doc of docs) {
					for (const btn of doc?.querySelectorAll('[data-act="note-style"]') || []) this._paintNoteStyle(btn, action);
				}
			} catch (error) {
				this._paintNoteStyle(button, "error");
				expand(true);
				button.title = error.message;
				this.log("Note style: " + error.message);
			} finally { button.disabled = false; }
		};
	},

	_presetLinks(doc) {
		const zh = this._locale === "zh";
		const row = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
		row.className = "deepread-preset-links";
		row.style.cssText = "display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;border-top:1px solid #ddd;padding:6px 0";
		const link = (id, text, title, run) => {
			const btn = doc.createElementNS("http://www.w3.org/1999/xhtml", "button");
			btn.type = "button";
			btn.dataset.act = id;
			btn.title = title;
			btn.setAttribute("aria-label", title);
			btn.style.cssText = "display:inline-flex;align-items:center;justify-content:center;min-width:0;min-height:25px;cursor:pointer;appearance:none;border:0;padding:0;margin:0;background:transparent;color:#5744e6;font:12px system-ui";
			btn.textContent = text;
			btn.onclick = run;
			row.appendChild(btn);
			return btn;
		};
		const settings = link("open-prefs", "", zh ? "打开 DeepRead 设置（API Key、MCP）" : "Open DeepRead settings (API keys, MCP)", () => this.openPreferencePane());
		settings.appendChild(this._presetIcon(doc, "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0", 19));
		const style = link("note-style", "", "", null);
		style.removeAttribute("aria-label");
		this._bindNoteStyle(style);
		link("star-project", "GitHub ↗", this.getString("star-project"), () => this.openProjectPage());
		return row;
	},

	_createPresetEditor(doc, sidebar) {
		const t = (zh, en) => this._locale === "zh" ? zh : en;
		const create = tag => doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
		const root = create("div"), style = create("style"), bar = create("div"), heading = create("strong");
		root.className = "deepread-preset-editor";
		style.textContent = `
			.deepread-preset-editor { display:flex;flex-direction:column;gap:7px;min-width:0;flex:none;font:12px/1.45 system-ui,sans-serif }
			.deepread-preset-editor .dr-actions { display:flex;align-items:center;gap:3px }
			.deepread-preset-editor strong { flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px }
			.deepread-preset-editor .dr-actions button {
				display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;
				flex:none;width:29px;height:29px;min-width:0;min-height:0;margin:0;padding:0;appearance:none;
				border:0;border-radius:5px;background:transparent;color:inherit;cursor:pointer
			}
			.deepread-preset-editor .dr-actions button:enabled:hover { color:#5744e6;background:#efedff }
			.deepread-preset-editor .dr-actions button:focus-visible { outline:2px solid #7966ea;outline-offset:0 }
			.deepread-preset-editor .dr-actions button:disabled { opacity:.36;cursor:default }
			.deepread-preset-editor .dr-actions [data-act="preset-save"]:enabled { background:#5744e6;color:white }
			.deepread-preset-editor .dr-actions [aria-pressed="true"]:disabled { color:#c47a08;opacity:1 }
			.deepread-preset-editor .dr-actions [data-act="preset-del"] { margin-inline-start:6px;color:#b42318 }
			.deepread-preset-editor .dr-actions [data-act="preset-del"]:enabled:hover { color:#a61b13;background:#ffefed }
			.deepread-preset-editor :is(select,input,textarea) {
				box-sizing:border-box;width:100%;min-width:0;margin:0;padding:6px 8px;
				font:inherit;color:inherit;background:transparent;border:1px solid #cfcfd6;border-radius:5px
			}
			.deepread-preset-editor select { height:120px;padding:3px }
			.deepread-preset-editor option { padding:3px 5px;border-radius:3px;overflow:hidden;text-overflow:ellipsis }
			.deepread-preset-editor textarea { min-height:106px;max-height:400px;resize:vertical }
			.deepread-preset-editor [role=status]:empty { display:none }
			.deepread-preset-editor [role=status] { font-size:11px;overflow-wrap:anywhere }
			.deepread-preset-links button:hover { text-decoration:underline }
			.deepread-preset-links button:is(:hover,:focus-visible) svg { background:#efedff;border-radius:3px }
			button[data-act="note-style-details"]:is(:hover,:focus-visible) { background:#efedff !important }
		`;
		bar.className = "dr-actions";
		heading.textContent = sidebar ? t("浮窗预设", "Chat presets") : t("阅读预设", "Reading presets");
		bar.appendChild(heading);
		const label = (button, title) => {
			button.title = title;
			button.setAttribute("aria-label", title);
		};
		const action = (id, path) => {
			const button = create("button");
			button.type = "button";
			button.dataset.act = "preset-" + id;
			button.appendChild(this._presetIcon(doc, path));
			bar.appendChild(button);
			return button;
		};
		const add = action("add", "M12 4v16M4 12h16");
		const save = action("save", "M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v6h7V3M7 21v-8h10v8");
		const star = action("default", "M12 2.5l3 6.2 6.9 1-5 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-5-4.8 6.9-1Z");
		const del = action("del", "M3 6h18M9 6V3h6v3M5 6l1.5 15h11L19 6M10 10v7M14 10v7");
		const list = create("select"), name = create("input"), body = create("textarea"), status = create("div");
		list.dataset.role = "preset-list";
		list.size = 5;
		list.setAttribute("aria-label", heading.textContent);
		if (!sidebar) list.id = "deepread-manage-list";
		name.dataset.role = "preset-name";
		body.dataset.role = "preset-body";
		name.placeholder = this.getString("preset-name-placeholder");
		body.placeholder = t("预设内容", "Preset prompt");
		for (const field of [name, body]) field.setAttribute("aria-label", field.placeholder);
		status.setAttribute("role", "status");
		root.append(style, bar, list, name, body, status);
		const chat = this.SidebarChat;
		const presets = () => sidebar ? chat._presets : this.cachedPresets;
		const isDefault = (p, i) => sidebar ? p.id === chat._defaultPresetId : i === 0;
		let current, timer;
		const changed = () => name.value !== (current?.name || "") || body.value !== (current?.prompt || "");
		const sync = () => {
			const active = !!current && isDefault(current, list.selectedIndex);
			const builtin = sidebar && current?.id === "builtin-organize";
			const valid = !!(name.value.trim() && body.value.trim());
			const dirty = changed();
			add.disabled = !current || (dirty && !valid);
			save.disabled = !valid || !dirty;
			star.disabled = !current || active || dirty;
			del.disabled = !current || builtin || presets().length <= 1;
			star.setAttribute("aria-pressed", String(active));
			star.firstChild.setAttribute("fill", active ? "currentColor" : "none");
			label(add, current && dirty ? t("另存为新预设", "Save as new preset") : this.getString("btn-add-preset"));
			label(save, current ? this.getString("btn-save-changes") : t("保存新预设", "Save new preset"));
			label(star, active ? t("当前默认预设", "Current default") : dirty && current ? t("保存后可设为默认", "Save before setting as default") : this.getString("btn-set-default"));
			label(del, builtin ? t("内置预设不可删除", "Built-in preset cannot be deleted") :
				del.disabled && current ? this.getString("alert-min-presets") : t("删除预设", "Delete preset"));
		};
		const read = () => {
			current = presets()[list.selectedIndex];
			name.value = current?.name || "";
			body.value = current?.prompt || "";
			status.textContent = "";
			sync();
		};
		root.refresh = (index = list.selectedIndex) => {
			const rows = presets();
			list.replaceChildren();
			rows.forEach((p, i) => {
				const opt = create("option");
				opt.value = String(i);
				opt.textContent = (isDefault(p, i) ? "★ " : "") + p.name +
					(sidebar && p.id === "builtin-organize" ? t("（内置）", " (built-in)") : "");
				opt.title = opt.textContent;
				list.appendChild(opt);
			});
			list.selectedIndex = rows[index] ? index : rows.findIndex(isDefault);
			read();
		};
		list.onchange = read;
		name.oninput = body.oninput = () => { status.textContent = ""; sync(); };
		const commit = async button => {
			if (root.hasAttribute("aria-busy") || button.disabled) return;
			if (button === add && !changed()) {
				list.selectedIndex = -1;
				read();
				name.focus();
				return;
			}
			let index = list.selectedIndex;
			root.setAttribute("aria-busy", "true");
			list.disabled = name.disabled = body.disabled = true;
			for (const btn of [add, save, star, del]) btn.disabled = true;
			doc.defaultView.clearTimeout(timer);
			status.textContent = "";
			try {
				if (button === del && !await this._confirmPresetDelete(doc, current.name)) return;
				await this._presetPinWrite;
				let { presets: rows, defaultId } = await this.Store.readPresets(sidebar);
				const p = rows[index];
				if (current && (p?.id !== current.id || p?.name !== current.name || p?.prompt !== current.prompt)) {
					throw Error(t("预设已变更，请重新选择", "Preset changed. Select it again."));
				}
				if (button === del) {
					if (rows.length <= 1) throw Error(this.getString("alert-min-presets"));
					rows.splice(index, 1);
					index = Math.min(index, rows.length - 1);
				} else if (button === star) {
					if (sidebar) defaultId = p.id;
					else { rows.unshift(...rows.splice(index, 1)); index = 0; }
				} else {
					const fields = { name: name.value.trim(), prompt: body.value.trim() };
					if (!current || button === add) {
						if (sidebar) fields.id = chat._newId();
						index = rows.push(fields) - 1;
					} else rows[index] = { ...p, ...fields };
				}
				if (sidebar) {
					await chat.savePrompts(rows, defaultId);
					const picker = doc.querySelector('[data-role="preset"]');
					chat._paintPresetPicker(picker, button === star ? chat._defaultPresetId : picker.value);
				} else {
					await this.savePromptPresets(rows);
					this._paintItemPresetPickers(doc, button === star || button === del);
					for (const other of doc.querySelectorAll(".deepread-preset-editor")) {
						if (other !== root) other.refreshIfClean();
					}
				}
				root.refresh(index);
				status.style.color = "#187555";
				status.textContent = button === del ? t("已删除", "Deleted") : t("已保存", "Saved");
				timer = doc.defaultView.setTimeout(() => { status.textContent = ""; }, 1800);
			} catch (e) {
				status.style.color = "#b42318";
				status.textContent = e.message || String(e);
			} finally {
				root.removeAttribute("aria-busy");
				list.disabled = name.disabled = body.disabled = false;
				sync();
			}
		};
		for (const button of [add, save, star, del]) button.onclick = () => commit(button);
		root.refreshIfClean = () => { if (!changed() && !root.hasAttribute("aria-busy")) root.refresh(); };
		root.refresh();
		return root;
	},

	_confirmPresetDelete(doc, name) {
		return new Promise(resolve => {
			const zh = this._locale === "zh";
			const create = tag => doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
			const dialog = create("dialog"), text = create("div"), buttons = create("div");
			dialog.className = "deepread-delete-preset";
			dialog.style.cssText = "width:min(285px,88vw);padding:16px;border:1px solid #ddd;border-radius:8px;font:13px/1.6 system-ui;overflow-wrap:anywhere;background:white;color:#222";
			text.textContent = zh ? `删除预设「${name}」？此操作无法撤销。` : `Delete “${name}”? This cannot be undone.`;
			dialog.setAttribute("aria-label", text.textContent);
			buttons.style.cssText = "display:flex;gap:8px;justify-content:flex-end;margin-top:14px";
			const finish = remove => {
				dialog.close();
				dialog.remove();
				resolve(remove);
			};
			for (const remove of [false, true]) {
				const btn = create("button");
				btn.type = "button";
				btn.textContent = remove ? (zh ? "删除" : "Delete") : (zh ? "取消" : "Cancel");
				btn.style.cssText = "border:0;border-radius:5px;padding:5px 12px;cursor:pointer;" + (remove ? "background:#b42318;color:white" : "background:#eee;color:#333");
				btn.onclick = () => finish(remove);
				buttons.appendChild(btn);
			}
			dialog.append(text, buttons);
			dialog.oncancel = e => { e.preventDefault(); finish(false); };
			(doc.body || doc.documentElement).appendChild(dialog);
			dialog.showModal();
		});
	},

	_presetPinButton(doc, preset, onClick, compact = false) {
		const pinned = preset.pinOrder > 0;
		const pin = doc.createElementNS("http://www.w3.org/1999/xhtml", "button");
		pin.type = "button";
		pin.dataset.presetPin = "true";
		pin.title = this._locale === "zh" ? (pinned ? "取消固定" : "固定为快捷指令") : (pinned ? "Unpin" : "Pin");
		pin.setAttribute("aria-label", pin.title + " · " + preset.name);
		pin.setAttribute("aria-pressed", String(pinned));
		pin.style.cssText = `
			display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;
			width:${compact ? 21 : 24}px;height:${compact ? "auto" : "23px"};min-width:0;min-height:0;
			border:0;border-radius:4px;margin:0;padding:0;appearance:none;cursor:pointer;
			background:transparent;color:${pinned ? "#5945d5" : "#737780"};`;
		const svg = this._presetIcon(doc, "M7 3h10v2l-1.5 1v5l3.5 3v1H5v-1l3.5-3V6L7 5Z M12 15v7", compact ? 13 : 15);
		svg.firstChild.setAttribute("transform", "rotate(35 12 12)");
		if (pinned) svg.setAttribute("fill", "currentColor");
		pin.appendChild(svg);
		pin.onmouseenter = () => { pin.style.background = "#e4dfff"; };
		pin.onmouseleave = () => { pin.style.background = "transparent"; };
		pin.addEventListener("click", async event => {
			event.stopPropagation();
			if (pin.hasAttribute("aria-busy")) return;
			pin.setAttribute("aria-busy", "true");
			try { await onClick(); }
			catch (e) {
				pin.style.color = "#b42318";
				pin.title = (this._locale === "zh" ? "保存失败，点击重试" : "Save failed. Click to retry") + " · " + e.message;
			} finally { pin.removeAttribute("aria-busy"); }
		});
		return pin;
	},

	_addPresetPinControl(row, preset, sidebar, refresh) {
		const doc = row.ownerDocument;
		const text = doc.createElement("span");
		text.textContent = row.textContent;
		text.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
		row.replaceChildren(text);
		row.style.display = "flex";
		row.style.alignItems = "center";
		row.style.gap = "8px";
		row.style.padding = "2px 5px 2px 14px";
		const pin = this._presetPinButton(doc, preset, async () => {
			await this._togglePresetPin(preset, sidebar);
			const menu = row.parentElement;
			if (!menu) return refresh();
			const scroll = menu.scrollTop;
			const index = Array.from(menu.children).indexOf(row);
			const focused = doc.activeElement === pin;
			if (focused) menu.previousElementSibling.focus({ preventScroll: true });
			refresh();
			menu.scrollTop = scroll;
			if (focused) menu.children[index]?.querySelector("[data-preset-pin]")?.focus({ preventScroll: true });
		});
		row.appendChild(pin);
	},

	_renderPinnedPresets(host, presets, send, unpin) {
		const doc = host.ownerDocument;
		host.replaceChildren();
		host.style.cssText = "display:flex;flex-wrap:wrap;gap:5px;min-width:0;max-height:80px;overflow-y:auto";
		const pinned = this._pinnedPresets(presets);
		if (!pinned.length) host.style.display = "none";
		for (const preset of pinned) {
			const tag = doc.createElement("span");
			tag.style.cssText = "display:inline-flex;max-width:100%;border:1px solid #d7d7e9;border-radius:4px;background:#f5f5fb";
			const button = doc.createElement("button");
			button.type = "button";
			button.dataset.pinnedSend = "true";
			button.disabled = !!host._sending;
			button.textContent = preset.name;
			button.title = (this._locale === "zh" ? "立即发送：" : "Send now: ") + preset.name;
			button.style.cssText = "border:0;background:transparent;color:#4c4c85;padding:4px 7px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer";
			button.addEventListener("click", async () => {
				if (host._sending) return;
				host._sending = true;
				for (const b of host.querySelectorAll('[data-pinned-send]')) b.disabled = true;
				try { await send(preset); }
				catch (e) { button.title = e.message; }
				finally { host._sending = false; for (const b of host.querySelectorAll('[data-pinned-send]')) b.disabled = false; }
			});
			const remove = this._presetPinButton(doc, preset, () => unpin(preset), true);
			tag.append(button, remove);
			host.appendChild(tag);
		}
	},

	_fillPresetPicker(picker, presets, selectedIndex) {
		if (!picker) return;
		const doc = picker.ownerDocument;
		const list = presets || [];
		const btn = picker.querySelector(".deepread-picker-btn") || picker.querySelector(".deepread-model-picker-btn");
		const menu = picker.querySelector(".deepread-picker-menu") || picker.querySelector(".deepread-model-picker-menu");
		if (!btn || !menu) return;

		let cur = String(selectedIndex == null ? (picker.value || "0") : selectedIndex);
		if (!list.length) {
			picker.value = "";
			btn.textContent = this._locale === "zh" ? "暂无预设" : "No presets";
			menu.innerHTML = "";
			picker._refreshPins?.();
			return;
		}
		if (!list[parseInt(cur, 10)]) cur = "0";
		picker.value = cur;
		menu.innerHTML = "";

		const head = doc.createElement("div");
		head.textContent = this._locale === "zh" ? "提示词预设" : "Presets";
		head.style.cssText = `
			padding: 5px 10px 3px;
			font-size: 10px;
			font-weight: 700;
			color: #666;
			background: #f3f4f6;
			letter-spacing: 0.02em;
			user-select: none;
		`;
		menu.appendChild(head);

		list.forEach((p, i) => {
			const val = String(i);
			const mark = (i === 0) ? this.getString("default-mark") : "";
			const full = (p.name || "") + mark;
			const displayName = full.length > 36 ? full.substring(0, 36) + "..." : full;
			const opt = doc.createElement("div");
			opt.className = "deepread-preset-option";
			opt.setAttribute("data-value", val);
			opt.textContent = displayName;
			opt.title = full;
			const selected = val === cur;
			this._stylePickerOption(opt, selected);
			this._addPresetPinControl(opt, p, false, () => this._paintItemPresetPickers(doc));
			opt.tabIndex = 0;
			opt.addEventListener("keydown", e => { if (e.target === opt && ["Enter", " "].includes(e.key)) { e.preventDefault(); opt.click(); } });
			opt.addEventListener("click", (e) => {
				e.stopPropagation();
				this._closePickerMenus(doc);
				if (val === picker.value) return;
				picker.value = val;
				btn.textContent = displayName;
				btn.title = full;
				this._fillPresetPicker(picker, list, i);
				if (typeof picker._onChange === "function") {
					try { picker._onChange(val); } catch (err) { /* ignore */ }
				}
			});
			menu.appendChild(opt);
		});

		const curPreset = list[parseInt(cur, 10)];
		const curMark = (parseInt(cur, 10) === 0) ? this.getString("default-mark") : "";
		const curFull = ((curPreset && curPreset.name) || "") + curMark;
		btn.textContent = curFull.length > 36 ? curFull.substring(0, 36) + "..." : (curFull || (this._locale === "zh" ? "选择预设" : "Choose preset"));
		btn.title = curFull;
		picker._refreshPins?.();
	},

	async _applyChatModelSelection(value) {
		const parts = String(value || "").split("|");
		const provider = parts[0] || "gemini";
		const model = parts.slice(1).join("|");
		if (!model) return;

		this._setPref("extensions.deepread.provider", provider);
		this._setPref(this._modelPrefKey(provider), model);
		await this.initializeProvider();
	},

	async _syncModelPickers() {
		const docs = [];
		const wins = (Zotero.getMainWindows && Zotero.getMainWindows()) || [];
		wins.forEach(win => {
			if (!win || !win.document) return;
			docs.push(win.document);
			try {
				const host = win.document.getElementById("deepread-sidebar-host");
				const frame = host && host.querySelector("[data-role='organize-frame']");
				if (frame && frame.contentDocument) docs.push(frame.contentDocument);
			} catch (e) { /* ignore */ }
		});
		for (let i = 0; i < docs.length; i++) {
			try { await this._refreshConfigStatus(docs[i]); } catch (e) { /* ignore */ }
		}
		try {
			if (this.SidebarChat && typeof this.SidebarChat._paintModel === "function") {
				const side = this.SidebarChat._doc && this.SidebarChat._doc();
				if (side) this.SidebarChat._paintModel(side);
			}
		} catch (e) { /* ignore */ }
	},

	openProjectPage() {
		Zotero.launchURL("https://github.com/shalom-lab/deepread");
	},

	openPreferencePane() {
		try {
			const paneID = this.preferencePaneID ||
				Zotero.PreferencePanes?.pluginPanes?.find(pane => pane.pluginID === this.id)?.id;
			if (!paneID) throw new Error("DeepRead preference pane not registered");
			if (typeof Zotero.Utilities?.Internal?.openPreferences === "function") {
				return Zotero.Utilities.Internal.openPreferences(paneID);
			}
			return Zotero.getMainWindow().ZoteroPane.openPreferences(paneID);
		} catch (error) {
			this.log("Opening DeepRead settings failed: " + error.message);
			this.showAlert("DeepRead", this._locale === "zh"
				? "请打开：编辑 → 设置 → DeepRead"
				: "Open Edit → Settings → DeepRead");
		}
	},

	registerItemPane() {
		this.log("registerItemPane called");
		try {
			if (this.registeredSectionID) {
				this.log("registerItemPane skipped (already registered)");
				return;
			}
			this.log("registerItemPane called");
			if (typeof Zotero.ItemPaneManager === "undefined" || typeof Zotero.ItemPaneManager.registerSection !== "function") {
				this.log("ItemPaneManager.registerSection not available");
				return;
			}
			this.registeredSectionID = Zotero.ItemPaneManager.registerSection({
				paneID: "deepread-ai",
				pluginID: "deepread@zotero.org",
				header: {
					l10nID: "deepread-item-pane-header",
					icon: this.rootURI + "images/pane16.png"
				},
				sidenav: {
					l10nID: "deepread-item-pane-header",
					icon: this.rootURI + "images/pane32.png"
				},
				onRender: ({ body, item, editable, tabType }) => {
					this.renderItemPane(body, item, tabType);
				}
			});
			this.log("ItemPane registered using ItemPaneManager.registerSection");
		} catch (error) {
			this.log(`Failed to register ItemPane: ${error.message}\n${error.stack}`);
		}
	},

	unregisterItemPane() {
		try {
			if (this.registeredSectionID != null && typeof Zotero.ItemPaneManager !== "undefined" && typeof Zotero.ItemPaneManager.unregisterSection === "function") {
				Zotero.ItemPaneManager.unregisterSection(this.registeredSectionID);
				this.registeredSectionID = null;
				this.log("ItemPane section unregistered");
			}
		} catch (error) {
			this.log(`Failed to unregister ItemPane: ${error.message}`);
		}
	},

	// ----------- Preset helpers -----------

	async loadPromptPresets() {
		const { presets } = await this.Store.readPresets(false);
		this.cachedPresets = presets;
		return presets;
	},

	async savePromptPresets(presets) {
		await this.Store.savePresets(presets, false);
		this.cachedPresets = presets;
		return true;
	},

	// ----------- Item Pane Rendering -----------

	/**
	 * 尝试获取当前正在阅读的 PDF 附件条目。
	 * 利用 Zotero.Reader.getByTabID + Zotero_Tabs.selectedID 实现。
	 * @param {Document} doc
	 * @returns {{ readerItem: ZoteroItem|null, readerTitle: string }}
	 */
	_getActiveReaderItem(doc, tabID) {
		try {
			const win = doc ? doc.defaultView : (Zotero.getMainWindow ? Zotero.getMainWindow() : null);
			if (!win) return { readerItem: null, readerTitle: "" };
			
			let reader = null;
			// 1. 优先尝试从窗口直接获取 Reader (针对独立窗口模式)
			if (typeof Zotero.Reader !== "undefined" && Zotero.Reader.getByWindow) {
				reader = Zotero.Reader.getByWindow(win);
			}
			
			// 2. 尝试从 Zotero_Tabs 获取 (针对主窗口标签页模式)
			if (!reader && win.Zotero_Tabs && win.Zotero_Tabs.selectedID) {
				reader = Zotero.Reader.getByTabID(tabID || win.Zotero_Tabs.selectedID);
			}

			if (!reader) return { readerItem: null, readerTitle: "" };
			
			const readerItem = Zotero.Items.get(reader.itemID);
			if (!readerItem) return { readerItem: null, readerTitle: "" };
			
			// 优先取附件自身标题，再取父条目标题
			let readerTitle = "";
			try {
				readerTitle = readerItem.getField && readerItem.getField("title");
				if (!readerTitle && readerItem.parentItemID) {
					const parent = Zotero.Items.get(readerItem.parentItemID);
					if (parent) readerTitle = parent.getField("title");
				}
			} catch (e) { }
			return { readerItem, readerTitle: readerTitle || "" };
		} catch (e) {
			this.log("_getActiveReaderItem failed: " + e.message);
			return { readerItem: null, readerTitle: "" };
		}
	},

	async renderItemPane(pane, item, tabType) {
		const render = pane._deepreadRender = {};
		try {
			pane.innerHTML = "";
			const doc = pane.ownerDocument;

			// 侧栏缩窄时：body 必须先钉死宽度，否则子元素按内容撑开再被外层裁切
			try {
				pane.style.cssText = `
					display: flex;
					flex-direction: column;
					width: 100%;
					max-width: 100%;
					min-width: 0;
					height: 100%;
					box-sizing: border-box;
					overflow-x: hidden;
					overflow-y: hidden;
				`;
			} catch (e) { /* ignore */ }

			// ── 优先使用正在阅读的 PDF ──
			// Zotero may render a hidden tab while another PDF is selected.
			const tabID = pane.closest("item-details")?.tabID;
			const readerItem = tabType !== "library" && this._getActiveReaderItem(doc, tabID).readerItem;
			let effectiveItem = item;
			let isFromReader = false;
			if (readerItem && (!item || this._getHistoryKey(readerItem) === this._getHistoryKey(item))) {
				effectiveItem = readerItem;
				isFromReader = true;
			}
			
			// 统一使用顶层条目
			const topLevelItem = this._getTopLevelItem(effectiveItem);
			if (!topLevelItem) throw new Error("No active item");

			const container = doc.createElement("div");
			container.id = "deepread-itempane-container";
			container.style.cssText = `
				padding: 12px 14px;
				height: 100%;
				width: 100%;
				max-width: 100%;
				display: flex;
				flex-direction: column;
				box-sizing: border-box;
				min-width: 0;
				overflow-x: hidden;
				gap: 8px;
				background: linear-gradient(180deg, #fafafa 0%, #ffffff 40%);
				user-select: text;
				-moz-user-select: text;
				-webkit-user-select: text;
			`;

			// 标题区域
			const titleDiv = doc.createElement("div");
			const _t = (k, p) => this.getString(k, p);
			// 显示来源标记
			const readerBadge = isFromReader
				? `<span style="display:inline-block;background:#e8f5e9;color:#2e7d32;font-size:10px;padding:1px 5px;border-radius:3px;border:1px solid #c8e6c9;margin-left:5px;vertical-align:middle;">
					${this._locale === 'zh' ? '📖 阅读器' : '📖 Reader'}</span>`
				: "";
			titleDiv.innerHTML = `
				<h3 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600; color: #c0392b; display:flex; align-items:center;">
					${_t("title-heading")}${readerBadge}
				</h3>
				<p style="margin: 0; font-size: 11px; color: #777; line-height: 1.4;">
					${_t("current-item")}<span style="font-weight: 500; color: #444;">${(() => {
						try { return this._escapeHTML(topLevelItem.getField("title") || _t("untitled")); } catch (e) { return this._escapeHTML(_t("untitled")); }
					})()}</span>
				</p>
			`;
			container.appendChild(titleDiv);

			// ── 选项卡区域 ─────────────────────────────────────
			const tabHeaderRow = doc.createElement("div");
			tabHeaderRow.style.cssText = `display: flex; gap: 10px; border-bottom: 2px solid #eaeaea; margin-bottom: 8px;`;

			const createTabBtn = (text, onClick, isActive = false) => {
				const btn = doc.createElement("button");
				btn.textContent = text;
				btn.style.cssText = `
					background: none; border: none; padding: 4px 8px; font-size: 13px; font-weight: 600; cursor: pointer;
					color: ${isActive ? '#c0392b' : '#777'}; border-bottom: 2px solid ${isActive ? '#c0392b' : 'transparent'}; margin-bottom: -2px;
				`;
				btn.addEventListener("click", () => {
					tabHeaderRow.querySelectorAll("button").forEach(c => {
						c.style.color = '#777';
						c.style.borderBottomColor = 'transparent';
					});
					btn.style.color = '#c0392b';
					btn.style.borderBottomColor = '#c0392b';
					onClick();
				});
				return btn;
			};

			const chatTabContent = doc.createElement("div");
			chatTabContent.style.cssText = `display: flex; flex-direction: column; flex: 1; min-height: 0; min-width: 0; width: 100%; max-width: 100%; overflow-x: hidden;`;

			const presetTabContent = doc.createElement("div");
			presetTabContent.style.cssText = `display:none;flex-direction:column;flex:1;min-height:0;min-width:0;gap:8px;overflow:auto;`;

			const tabChatBtn = createTabBtn(_t("tab-chat"), () => {
				chatTabContent.style.display = "flex";
				presetTabContent.style.display = "none";
			}, true);

			const tabPresetBtn = createTabBtn(_t("tab-presets"), () => {
				chatTabContent.style.display = "none";
				presetTabContent.style.display = "flex";
				this._paintNoteStyle(presetTabContent.querySelector('[data-act="note-style"]'));
				editor.refreshIfClean();
				this._refreshConfigStatus(doc); // 刷新当前模型状态展示
			});

			tabHeaderRow.appendChild(tabChatBtn);
			tabHeaderRow.appendChild(tabPresetBtn);
			const background = doc.createElement("span");
			background.className = "deepread-background-chats";
			background.style.cssText = "margin-left:auto;align-self:center;font-size:11px;color:#245f93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
			background.setAttribute("role", "status");
			tabHeaderRow.appendChild(background);
			container.appendChild(tabHeaderRow);

			// ==================== 预设管理 Tab (presetTabContent) ====================
			await this.loadPromptPresets();
			if (pane._deepreadRender !== render) return;

			const editor = this._createPresetEditor(doc, false);
			presetTabContent.appendChild(editor);
			const details = doc.createElement("details");
			const summary = doc.createElement("summary");
			summary.textContent = this._locale === "zh" ? "当前模型配置" : "Model settings";
			summary.style.cssText = "cursor:pointer;font-size:12px;padding:4px 0";
			const configStatusDiv = doc.createElement("div");
			configStatusDiv.className = "deepread-config-status-cls";
			configStatusDiv.style.cssText = "font:12px/1.5 system-ui;overflow-wrap:anywhere";
			details.append(summary, configStatusDiv);
			presetTabContent.append(details, this._presetLinks(doc));
			container.appendChild(presetTabContent);

			// ==================== 对话阅读 Tab (chatTabContent) ====================

			// ── 附件多选区域 ──
			const attachmentSelectorDiv = doc.createElement("div");
			attachmentSelectorDiv.style.cssText = `margin-bottom: 8px; font-size: 11px; color: #444;`;
			
			const attachments = [];
			if (topLevelItem.isRegularItem && topLevelItem.isRegularItem()) {
				const ids = topLevelItem.getAttachments ? topLevelItem.getAttachments() : [];
				for (const id of ids) {
					const att = Zotero.Items.get(id);
					if (this._isSupportedAttachment(att)) {
						attachments.push(att);
					}
				}
			} else if (this._isSupportedAttachment(topLevelItem)) {
				attachments.push(topLevelItem);
			}

			if (attachments.length > 0) {
				attachmentSelectorDiv.style.cssText = `
					margin-bottom: 8px;
					font-size: 11px;
					color: #444;
					border: 1px solid #e8edf2;
					border-radius: 6px;
					background: #fafbfc;
					overflow: hidden;
				`;

				// 默认选中策略：
				// 1. 阅读器 -> 只选当前 PDF
				// 2. 库里选中父条目 -> 全选
				// 3. 库里选中具体附件 -> 只选该附件
				const isParentSelected = !isFromReader && item && item.isRegularItem && item.isRegularItem();

				const foldState = { open: attachments.length <= 2 };
				const toggleBtn = doc.createElement("button");
				toggleBtn.type = "button";
				toggleBtn.style.cssText = `
					appearance: none; -moz-appearance: none; border: none; background: transparent;
					cursor: pointer; padding: 0; margin: 0 2px 0 0; font-size: 10px; color: #666;
					width: 14px; text-align: center; flex-shrink: 0;
				`;

				const summaryEl = doc.createElement("span");
				summaryEl.style.cssText = `color: #1565c0; font-weight: 600; font-size: 10px; margin-left: 4px;`;

				const attListHeader = doc.createElement("div");
				attListHeader.style.cssText = `
					font-weight: 600; display: flex; align-items: center; gap: 4px;
					padding: 5px 8px; cursor: pointer; user-select: none;
					background: #f3f6f9; border-bottom: 1px solid transparent;
				`;

				const masterCb = doc.createElement("input");
				masterCb.type = "checkbox";
				masterCb.checked = isParentSelected;
				masterCb.style.cssText = `margin: 0; cursor: pointer; flex-shrink: 0;`;
				masterCb.title = _t("select-all");

				const titleSpan = doc.createElement("span");
				titleSpan.style.cssText = `display: flex; align-items: center; gap: 4px; min-width: 0; flex: 1;`;
				titleSpan.innerHTML = `<span style="color:#1565c0;">\uD83D\uDCCE</span> ${_t("att-section")}`;
				titleSpan.appendChild(summaryEl);

				const attBody = doc.createElement("div");
				attBody.style.cssText = `padding: 4px 8px 6px;`;

				const attItemsDiv = doc.createElement("div");
				attItemsDiv.style.cssText = `display: flex; flex-direction: column; gap: 2px; padding-left: 4px;`;

				const tipEl = doc.createElement("div");
				tipEl.textContent = _t("att-token-hint");
				tipEl.style.cssText = `
					font-size: 10px; color: #888; line-height: 1.35; margin-top: 4px;
					padding: 4px 6px; background: #fff; border-radius: 4px; border: 1px dashed #e0e0e0;
				`;

				const refreshAttSummary = () => {
					const boxes = attItemsDiv.querySelectorAll(".deepread-att-cb");
					const n = Array.from(boxes).filter(c => c.checked).length;
					const total = boxes.length;
					summaryEl.textContent = _t("att-selected").replace("{n}", String(n)).replace("{total}", String(total));
					masterCb.checked = total > 0 && n === total;
					masterCb.indeterminate = n > 0 && n < total;
					toggleBtn.textContent = foldState.open ? "\u25BC" : "\u25B6";
					toggleBtn.title = foldState.open ? _t("att-collapse") : _t("att-expand");
					attBody.style.display = foldState.open ? "block" : "none";
					attListHeader.style.borderBottomColor = foldState.open ? "#e8edf2" : "transparent";
				};

				attachments.forEach(att => {
					const attLabel = doc.createElement("label");
					attLabel.style.cssText = `display: flex; align-items: center; gap: 5px; cursor: pointer; padding: 2px 0; min-width: 0;`;
					const cb = doc.createElement("input");
					cb.type = "checkbox";
					cb.className = "deepread-att-cb";
					cb.value = String(att.id);
					cb.checked = isParentSelected || (att.id === effectiveItem.id);
					cb.addEventListener("change", refreshAttSummary);

					attLabel.appendChild(cb);
					const nameSpan = doc.createElement("span");
					const { fullTitle, displayTitle } = (() => {
						let rawTitle = att.getField("title") || _t("untitled");
						let extStr = "";
						try {
							const path = att.attachmentPath || (att.getFilePath && att.getFilePath()) || "";
							const ext = path.split(".").pop().toUpperCase();
							if (ext && ext.length <= 4) extStr = ` [${ext}]`;
						} catch(e) {}

						if (extStr && rawTitle.toUpperCase().endsWith(extStr.toUpperCase())) {
							rawTitle = rawTitle.slice(0, -extStr.length).trim();
						} else if (rawTitle.match(/\s*\[[a-zA-Z0-9]+\]$/)) {
							const match = rawTitle.match(/\s*\[([a-zA-Z0-9]+)\]$/);
							if (match) {
								if (!extStr) extStr = ` [${match[1].toUpperCase()}]`;
								rawTitle = rawTitle.slice(0, match.index).trim();
							}
						}

						const fTitle = rawTitle + extStr;
						const shortTitle = rawTitle.length > 30 ? rawTitle.substring(0, 30) + "..." : rawTitle;
						return { fullTitle: fTitle, displayTitle: shortTitle + extStr };
					})();
					nameSpan.textContent = displayTitle;
					nameSpan.title = fullTitle;
					nameSpan.style.cssText = `
						overflow: hidden;
						text-overflow: ellipsis;
						white-space: nowrap;
						font-size: 11px;
						line-height: 1.5;
						flex: 1;
						min-width: 0;
					`;
					attLabel.appendChild(nameSpan);

					if (isFromReader && att.id === effectiveItem.id) {
						const curTag = doc.createElement("span");
						curTag.textContent = this._locale === 'zh' ? " [当前]" : " [Active]";
						curTag.style.cssText = `color: #2e7d32; font-size: 9px; font-weight: bold; flex-shrink: 0;`;
						attLabel.appendChild(curTag);
					}

					attItemsDiv.appendChild(attLabel);
				});

				masterCb.addEventListener("click", (e) => e.stopPropagation());
				masterCb.addEventListener("change", () => {
					attItemsDiv.querySelectorAll(".deepread-att-cb").forEach(c => { c.checked = masterCb.checked; });
					refreshAttSummary();
				});

				const toggleFold = (e) => {
					if (e && e.target === masterCb) return;
					foldState.open = !foldState.open;
					refreshAttSummary();
				};
				toggleBtn.addEventListener("click", (e) => {
					e.stopPropagation();
					toggleFold();
				});
				attListHeader.addEventListener("click", toggleFold);

				attListHeader.appendChild(toggleBtn);
				attListHeader.appendChild(masterCb);
				attListHeader.appendChild(titleSpan);
				attBody.appendChild(attItemsDiv);
				attBody.appendChild(tipEl);
				attachmentSelectorDiv.appendChild(attListHeader);
				attachmentSelectorDiv.appendChild(attBody);
				refreshAttSummary();
			} else {
				const noAttHint = doc.createElement("div");
				noAttHint.style.cssText = `font-size: 10px; color: #e65100; background: #fff3e0; padding: 3px 8px; border-radius: 4px; border: 1px solid #ffe0b2;`;
				noAttHint.textContent = _t("hint-no-pdf");
				attachmentSelectorDiv.appendChild(noAttHint);
			}
			chatTabContent.appendChild(attachmentSelectorDiv);

			// ── 预设下拉区域 ──
			const presetRow = doc.createElement("div");
			presetRow.style.cssText = `display: flex; gap: 6px; align-items: center; margin-bottom: 6px;`;

			const presetSelect = this._createPresetPicker(doc);
			this._fillPresetPicker(presetSelect, this.cachedPresets || [], 0);

			const fillBtn = doc.createElement("button");
			fillBtn.id = "deepread-fill-btn";
			fillBtn.textContent = _t("btn-fill-input");
			fillBtn.className = "zotero-button";
			fillBtn.title = this._locale === "zh" ? "追加写入下方输入框" : "Append preset into the input box";
			fillBtn.style.cssText = `padding: 4px 8px; font-size: 11px; cursor: pointer; white-space: nowrap;`;

			const runBtn = doc.createElement("button");
			runBtn.id = "deepread-run-btn";
			runBtn.textContent = _t("btn-run");
			runBtn.className = "zotero-button";
			runBtn.title = this._locale === "zh" ? "立即发送预设" : "Send preset now";
			runBtn.style.cssText = fillBtn.style.cssText;

			const pinnedRow = doc.createElement("div");
			pinnedRow.className = "deepread-pinned-presets";
			const sending = () => this._sendingItems.has(topLevelItem.id);
			const updatePresetBtnState = () => {
				const disabled = sending() || !this.cachedPresets?.[presetSelect.value];
				fillBtn.disabled = runBtn.disabled = disabled;
				for (const tag of pinnedRow.querySelectorAll("[data-pinned-send]")) tag.disabled = sending();
			};
			presetSelect._onChange = updatePresetBtnState;

			// All three entry points capture the same attachment selection and share a lock.
			const sendChat = async (preset, retry) => {
				const draft = input.value;
				const message = (retry?.content ?? preset?.prompt ?? draft).trim();
				if (!message || sending() || chatTabContent.querySelector(".deepread-loading-indicator-cls")) return;
				const state = {
					startedAt: Date.now(),
					title: topLevelItem.getField("title") || _t("untitled"),
					phase: this._locale === "zh" ? "正在准备发送…" : "Preparing to send…"
				};
				this._sendingItems.set(topLevelItem.id, state);
				try {
					this._syncReadingChats(topLevelItem.id);
					const ids = Array.from(chatTabContent.querySelectorAll(".deepread-att-cb:checked"), cb => Number(cb.value));
					await this.handleSendMessage(topLevelItem, message, ids, {
						retry,
						onAccepted: msg => {
							state.question = msg;
							if (!preset && !retry && input.value === draft) input.value = "";
						}
					});
				} catch (error) {
					if (state.question) {
						this._replyErrors.set(state.question, this._replyErrorText(error));
					} else {
						this.showAlert(_t("alert-title"), _t("send-fail", { error: error.message || String(error) }));
					}
				} finally {
					this._sendingItems.delete(topLevelItem.id);
					this._syncReadingChats(topLevelItem.id);
				}
			};

			fillBtn.addEventListener("click", () => {
				const idx = parseInt(presetSelect.value, 10);
				const preset = this.cachedPresets && this.cachedPresets[idx];
				if (!preset) return;
				const inputEl = chatTabContent.querySelector("#deepread-chat-input");
				if (!inputEl) return;
				const chunk = preset.prompt || "";
				const cur = inputEl.value || "";
				if (cur.trim()) {
					inputEl.value = cur.replace(/\s*$/, "") + "\n" + chunk;
				} else {
					inputEl.value = chunk;
				}
				inputEl.focus();
				try {
					inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
				} catch (e) { /* ignore */ }
			});

			runBtn.addEventListener("click", () => {
				const preset = this.cachedPresets?.[presetSelect.value];
				if (preset) sendChat(preset);
			});
			presetRow.append(presetSelect, fillBtn, runBtn);
			presetSelect._refreshPins = () => {
				this._renderPinnedPresets(pinnedRow, this.cachedPresets || [], sendChat, async preset => {
					await this._togglePresetPin(preset, false);
					this._paintItemPresetPickers(doc);
				});
				updatePresetBtnState();
			};
			presetSelect._refreshPins();

			// ── 历史管理工具栏 ────────────────────────────────
			const toolbarDiv = doc.createElement("div");
			toolbarDiv.style.cssText = `display: flex; gap: 6px; align-items: center; flex-wrap: wrap; min-width: 0; max-width: 100%;`;
			// 用于让按钮直接引用 chatDiv，避免阅读器模式下 doc.getElementById 找到错误节点
			let chatDivRef = null;
			const foldState = { allFolded: false };
			const foldLabelBtns = [];

			const syncFoldLabels = () => {
				const label = foldState.allFolded ? _t("btn-unfold-all") : _t("btn-fold-all");
				foldLabelBtns.forEach(b => {
					if (b._foldText) b._foldText.textContent = label;
					else b.textContent = label;
				});
			};

			const runSaveNote = async (btn) => {
				try {
					if (btn) btn.disabled = true;
					await this.handleSaveAsNote(effectiveItem, chatDivRef);
				} catch (e) {
					this.showAlert("Error", e.message || String(e));
				} finally {
					if (btn) btn.disabled = false;
					if (typeof refreshBulkFloat === "function") refreshBulkFloat();
				}
			};

			const runDeleteSelected = () => {
				const win = doc.defaultView || Zotero.getMainWindow();
				const target = chatDivRef || doc.getElementById("deepread-chat-container");
				if (!target) return;
				const checkedWrappers = target.querySelectorAll(".deepread-msg-wrapper .deepread-msg-cb:checked");
				if (checkedWrappers.length === 0) {
					this.showAlert(_t("alert-title"), _t("alert-check-del"));
					return;
				}
				if (win.confirm(_t("confirm-delete-selected"))) {
					this.handleDeleteSelected(effectiveItem, target);
					if (selectAllCb) selectAllCb.checked = false;
					if (typeof refreshBulkFloat === "function") refreshBulkFloat();
				}
			};

			const runToggleFold = () => {
				const target = chatDivRef || doc.getElementById("deepread-chat-container");
				if (!target) return;
				foldState.allFolded = !foldState.allFolded;
				target.querySelectorAll(".deepread-msg-wrapper").forEach(wrapper => {
					this._toggleMessageCollapse(wrapper, foldState.allFolded);
				});
				syncFoldLabels();
			};

			// 全选复选框
			const selectAllLabel = doc.createElement("label");
			selectAllLabel.style.cssText = `display: flex; align-items: center; gap: 3px; font-size: 11px; color: #555; cursor: pointer;`;
			const selectAllCb = doc.createElement("input");
			selectAllCb.type = "checkbox";
			selectAllCb.id = "deepread-select-all";
			selectAllCb.addEventListener("change", () => {
				const target = chatDivRef || doc.getElementById("deepread-chat-container");
				if (!target) return;
				target.querySelectorAll(".deepread-msg-cb").forEach(cb => { cb.checked = selectAllCb.checked; });
				if (typeof refreshBulkFloat === "function") refreshBulkFloat();
			});
			selectAllLabel.appendChild(selectAllCb);
			selectAllLabel.appendChild(doc.createTextNode(_t("select-all")));
			toolbarDiv.appendChild(selectAllLabel);

			const makeToolBtn = (label, style) => {
				const b = doc.createElement("button");
				b.textContent = label;
				b.className = "zotero-button";
				b.style.cssText = `padding: 3px 8px; font-size: 11px; cursor: pointer; ${style || ""}`;
				return b;
			};

			const saveNoteBtn = makeToolBtn(_t("btn-save-note"), "color: #1565c0;");
			saveNoteBtn.addEventListener("click", () => runSaveNote(saveNoteBtn));
			toolbarDiv.appendChild(saveNoteBtn);

			const deleteSelBtn = makeToolBtn(_t("btn-delete-selected"), "color: #b71c1c;");
			deleteSelBtn.addEventListener("click", runDeleteSelected);
			toolbarDiv.appendChild(deleteSelBtn);

			const toggleFoldBtn = makeToolBtn(_t("btn-fold-all"), "color: #555;");
			foldLabelBtns.push(toggleFoldBtn);
			toggleFoldBtn.addEventListener("click", runToggleFold);
			toolbarDiv.appendChild(toggleFoldBtn);

			chatTabContent.appendChild(toolbarDiv);

			// ── 聊天区域 ─────────────────────────────────────
			const chatDiv = doc.createElement("div");
			chatDivRef = chatDiv;
			this._currentChatDiv = chatDiv; // 供 _appendMessageToUI 等方法跨文档使用
			chatDiv.id = "deepread-chat-container";
			chatDiv.setAttribute("data-top-item-id", String(topLevelItem.id)); // 增加 ID 标识以支持多窗口同步
			chatDiv._resend = msg => sendChat(null, msg);
			chatDiv.style.cssText = `
				flex: 1;
				min-height: 100px;
				width: 100%;
				max-width: 100%;
				min-width: 0;
				overflow-x: hidden;
				overflow-y: auto;
				border: 1px solid rgba(0,0,0,0.08);
				border-radius: 6px;
				padding: 8px 10px;
				background: #ffffff;
				box-shadow: 0 1px 2px rgba(0,0,0,0.04);
				margin-bottom: 4px;
				user-select: text;
				-moz-user-select: text;
				-webkit-user-select: text;
				position: relative;
				box-sizing: border-box;
			`;

			// 多选悬浮条：绝对定位在右侧聊天区内（不要 fixed 到整窗）
			let refreshBulkFloat = () => {};
			const bulkFloat = this._createBulkActionFloat(doc, {
				onSaveNote: () => runSaveNote(null),
				onDelete: runDeleteSelected,
				onToggleFold: runToggleFold,
				foldLabelBtns,
				getBoundsEl: () => chatDivRef
			});
			chatDiv.appendChild(bulkFloat.root);

			refreshBulkFloat = () => {
				const target = chatDivRef;
				const n = target
					? target.querySelectorAll(".deepread-msg-wrapper .deepread-msg-cb:checked").length
					: 0;
				bulkFloat.setVisible(n >= 2);
				bulkFloat.setCount(n);
				syncFoldLabels();
			};
			chatDiv._deepreadRefreshBulk = refreshBulkFloat;

			const onCbEvent = (e) => {
				const t = e.target;
				if (!t || !t.classList || !t.classList.contains("deepread-msg-cb")) return;
				doc.defaultView.setTimeout(refreshBulkFloat, 0);
			};
			chatDiv.addEventListener("change", onCbEvent, true);
			chatDiv.addEventListener("click", onCbEvent, true);

			// ── 历史记录加载与补丁迁移 (v0.7.0+) ────────────────────────
			const historyKey = this._getHistoryKey(topLevelItem);
			let history = this.chatHistory.get(historyKey) || [];

			/**
			 * [补丁] 历史数据兼容性迁移逻辑
			 * 原因：旧版本插件可能曾将对话记录挂载在附件 ID（如 PDF ID）而非父条目 ID 下。
			 * 逻辑：如果当前通过附件打开，检查该附件 ID 是否存有旧记录。如果有，则合并到父条目主记录中。
			 * 移除时机：当你确认所有旧记录都已在使用过程中自动完成“归拢”后，可删除此段 if 块。
			 */
			if (effectiveItem && effectiveItem.id !== topLevelItem.id) {
				const legacyKey = String(effectiveItem.id);
				const legacyHistory = this.chatHistory.get(legacyKey);
				if (legacyHistory && legacyHistory.length > 0) {
					this.log(`Migrating legacy history from attachment ${legacyKey} to parent ${historyKey}`);
					// 合并记录（这里简单做追溯合并）
					// Keep the array held by an in-flight reply.
					history.unshift(...legacyHistory);
					this.chatHistory.set(historyKey, history);
					this.chatHistory.delete(legacyKey); // 清理旧 Key
					this.saveChatHistory(); // 同时保存新旧条目键的变更
				}
			}

			const syncIssue = await this._restoreReadingNote(topLevelItem);
			if (pane._deepreadRender !== render) return;
			history = this.chatHistory.get(historyKey) || [];
			if (syncIssue) {
				const notice = doc.createElement("div");
				notice.setAttribute("role", "status");
				notice.style.cssText = "font-size:12px;color:#995000;padding:4px 0";
				notice.textContent = syncIssue;
				chatTabContent.appendChild(notice);
			}
			history.forEach((msg, idx) => {
				const showResend = msg.role === "user" && idx === history.length - 1;
				const msgDiv = this.renderMessage(msg, doc, idx, { showResend });
				chatDiv.appendChild(msgDiv);
			});
			// ──────────────────────────────────────────────────

			chatTabContent.appendChild(chatDiv);

			// 输入区域
			const inputDiv = doc.createElement("div");
			inputDiv.style.cssText = `
				display: flex;
				flex-direction: column;
				gap: 6px;
			`;

			const input = doc.createElement("textarea");
			input.id = "deepread-chat-input";
			input.placeholder = _t("input-placeholder");
			input.title = this._locale === "zh"
				? "Enter 发送 · Ctrl+Enter 换行 · Ctrl+S 将勾选消息存为笔记"
				: "Enter to send · Ctrl+Enter for a new line · Ctrl+S save checked as note";
			input.style.cssText = `
				width: 100%;
				min-height: 60px;
				max-height: 120px;
				padding: 6px 8px;
				border: 1px solid rgba(0,0,0,0.12);
				border-radius: 4px;
				font-size: 12px;
				resize: vertical;
				box-sizing: border-box;
			`;

			const bottomRow = doc.createElement("div");
			bottomRow.style.cssText = `
				display: flex;
				align-items: center;
				gap: 8px;
			`;

			const modelSelect = this._createModelPicker(doc);

			const sendBtn = doc.createElement("button");
			sendBtn.textContent = _t("btn-send");
			sendBtn.className = "zotero-button";
			sendBtn.style.cssText = `
				padding: 6px 18px;
				font-size: 12px;
				cursor: pointer;
				white-space: nowrap;
				flex-shrink: 0;
			`;
			chatDiv._syncBackground = () => {
				const others = Array.from(this._sendingItems, ([id, state]) => id === topLevelItem.id ? null : state.title).filter(Boolean);
				background.hidden = !others.length;
				background.textContent = !others.length ? "" : this._locale === "zh"
					? `${others.length} 篇正在后台处理` : `${others.length} in background`;
				background.title = others.join("\n");
			};
			chatDiv._syncReadingChat = () => {
				sendBtn.disabled = deleteSelBtn.disabled = sending();
				sendBtn.textContent = _t(sending() ? "btn-running" : "btn-send");
				updatePresetBtnState();
				for (const button of chatDiv.querySelectorAll(".deepread-msg-action-delete, .deepread-resend-btn")) {
					button.disabled = sending();
				}
				chatDiv._syncBackground();
				this._renderReplyStatus(chatDiv, topLevelItem.id);
			};
			chatDiv._syncReadingChat();
			sendBtn.addEventListener("click", () => sendChat());

			// Enter 发送；Ctrl/Cmd+Enter 或 Shift+Enter 换行
			input.addEventListener("keydown", (e) => {
				if (e.key !== "Enter" || e.isComposing || e.keyCode === 229 || e.altKey) return;
				if (e.ctrlKey || e.metaKey) {
					e.preventDefault();
					const start = input.selectionStart == null ? input.value.length : input.selectionStart;
					const end = input.selectionEnd == null ? start : input.selectionEnd;
					const v = input.value || "";
					input.value = v.slice(0, start) + "\n" + v.slice(end);
					input.selectionStart = input.selectionEnd = start + 1;
					return;
				}
				if (e.shiftKey) return;
				e.preventDefault();
				sendChat();
			});

			bottomRow.appendChild(modelSelect);
			bottomRow.appendChild(sendBtn);

			inputDiv.appendChild(presetRow);
			inputDiv.appendChild(pinnedRow);
			inputDiv.appendChild(input);
			inputDiv.appendChild(bottomRow);
			chatTabContent.appendChild(inputDiv);

			// Ctrl/Cmd+S：有勾选消息时存为笔记（阻止浏览器默认保存页）
			const onPaneKeydown = (e) => {
				const key = String(e.key || "").toLowerCase();
				if (!(e.ctrlKey || e.metaKey) || key !== "s") return;
				const target = chatDivRef || doc.getElementById("deepread-chat-container");
				if (!target) return;
				const checked = target.querySelectorAll(".deepread-msg-wrapper .deepread-msg-cb:checked");
				if (!checked.length) return;
				e.preventDefault();
				e.stopPropagation();
				runSaveNote(saveNoteBtn);
			};
			container.addEventListener("keydown", onPaneKeydown, true);
			input.addEventListener("keydown", onPaneKeydown);

			container.appendChild(chatTabContent);

			// =========================================================================

			pane.appendChild(container);
			if (history.length || sending()) this._scrollToReply(chatDiv);
			this._refreshConfigStatus(doc);
		} catch (error) {
			if (pane._deepreadRender !== render) return;
			this.log(`Failed to render ItemPane: ${error.message}`);
			const notice = pane.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", "div");
			notice.style.cssText = "padding:10px;color:red";
			notice.textContent = this.getString("render-error") + ": " + error.message;
			pane.replaceChildren(notice);
		}
	},

	/** 多选悬浮条：绝对定位在右侧聊天区内，拖动也只夹在该区域内 */
	_createBulkActionFloat(doc, { onSaveNote, onDelete, onToggleFold, foldLabelBtns, getBoundsEl }) {
		const _t = (k) => this.getString(k);
		const isZh = this._locale === "zh";
		const root = doc.createElement("div");
		root.className = "deepread-bulk-float";
		root.style.cssText = `
			display: none;
			position: absolute;
			left: 50%;
			top: 72px;
			transform: translateX(-50%);
			z-index: 40;
			flex-direction: column;
			gap: 4px;
			padding: 8px 8px 10px;
			min-width: 112px;
			background: #fff;
			border: 1px solid rgba(0,0,0,0.14);
			border-radius: 10px;
			box-shadow: 0 10px 28px rgba(0,0,0,0.16);
			user-select: none;
			box-sizing: border-box;
			pointer-events: auto;
		`;

		const handle = doc.createElement("div");
		handle.style.cssText = `
			cursor: grab;
			text-align: center;
			font-size: 10px;
			color: #999;
			padding: 2px 0 4px;
			border-bottom: 1px solid #eee;
			margin-bottom: 2px;
			letter-spacing: 1px;
		`;
		handle.textContent = "⋮⋮ " + (this._locale === "zh" ? "拖动" : "Drag");
		root.appendChild(handle);

		const countEl = doc.createElement("div");
		countEl.style.cssText = `text-align: center; font-size: 10px; color: #666; margin-bottom: 2px;`;
		root.appendChild(countEl);

		const makeItem = (icon, label, color, onClick) => {
			const btn = doc.createElement("button");
			btn.type = "button";
			btn.style.cssText = `
				display: flex;
				align-items: center;
				gap: 8px;
				width: 100%;
				box-sizing: border-box;
				padding: 7px 10px;
				border: none;
				border-radius: 6px;
				background: transparent;
				cursor: pointer;
				font-size: 12px;
				color: ${color || "#333"};
				text-align: left;
			`;
			const iconSpan = doc.createElement("span");
			iconSpan.textContent = icon;
			iconSpan.style.cssText = `width: 18px; text-align: center; font-size: 14px;`;
			const textSpan = doc.createElement("span");
			textSpan.textContent = label;
			textSpan.style.cssText = `flex: 1;`;
			btn.appendChild(iconSpan);
			btn.appendChild(textSpan);
			btn.addEventListener("mouseenter", () => { btn.style.background = "#f3f5f7"; });
			btn.addEventListener("mouseleave", () => { btn.style.background = "transparent"; });
			btn.addEventListener("click", (e) => {
				e.stopPropagation();
				onClick();
			});
			return btn;
		};

		root.appendChild(makeItem("\ud83d\udcd1", _t("btn-save-note"), "#1565c0", onSaveNote));
		root.appendChild(makeItem("\ud83d\uddd1", _t("btn-delete-selected"), "#b71c1c", onDelete));

		const foldBtn = makeItem("\u21c4", _t("btn-fold-all"), "#555", onToggleFold);
		foldBtn._foldText = foldBtn.querySelector("span:last-child");
		if (foldLabelBtns) foldLabelBtns.push(foldBtn);
		root.appendChild(foldBtn);

		let dragging = false;
		let startX = 0, startY = 0, origLeft = 0, origTop = 0;
		let userMoved = false;
		let scrollBound = false;

		const getChat = () => (typeof getBoundsEl === "function" && getBoundsEl())
			|| root.parentElement
			|| root.closest("#deepread-chat-container");

		/** left/top 相对聊天容器；竖直方向夹在当前可视滚动区内 */
		const placeAt = (left, top) => {
			const chat = getChat();
			if (!chat) return { left, top };
			const margin = 8;
			const w = root.offsetWidth || 112;
			const h = root.offsetHeight || 160;
			const maxL = Math.max(margin, chat.clientWidth - w - margin);
			const minT = chat.scrollTop + margin;
			const maxT = chat.scrollTop + Math.max(margin, chat.clientHeight - h - margin);
			left = Math.max(margin, Math.min(maxL, left));
			top = Math.max(minT, Math.min(maxT, top));
			root.style.left = left + "px";
			root.style.top = top + "px";
			root.style.transform = "none";
			return { left, top };
		};

		const placeDefault = () => {
			const chat = getChat();
			if (!chat) return;
			const w = root.offsetWidth || 112;
			const left = Math.max(8, (chat.clientWidth - w) / 2);
			const top = chat.scrollTop + 72;
			placeAt(left, top);
		};

		const reclamp = () => {
			if (root.style.display === "none") return;
			placeAt(parseFloat(root.style.left) || 0, parseFloat(root.style.top) || 0);
		};

		const bindScroll = () => {
			if (scrollBound) return;
			const chat = getChat();
			if (!chat) return;
			chat.addEventListener("scroll", reclamp, { passive: true });
			scrollBound = true;
		};

		const onMove = (e) => {
			if (!dragging) return;
			placeAt(origLeft + (e.clientX - startX), origTop + (e.clientY - startY));
		};
		const onUp = () => {
			dragging = false;
			handle.style.cursor = "grab";
			doc.removeEventListener("mousemove", onMove, true);
			doc.removeEventListener("mouseup", onUp, true);
		};
		handle.addEventListener("mousedown", (e) => {
			e.preventDefault();
			e.stopPropagation();
			dragging = true;
			userMoved = true;
			handle.style.cursor = "grabbing";
			startX = e.clientX;
			startY = e.clientY;
			origLeft = parseFloat(root.style.left) || root.offsetLeft || 0;
			origTop = parseFloat(root.style.top) || root.offsetTop || 0;
			// 若仍是 translateX 居中，先换成绝对像素
			placeAt(origLeft, origTop);
			origLeft = parseFloat(root.style.left) || 0;
			origTop = parseFloat(root.style.top) || 0;
			doc.addEventListener("mousemove", onMove, true);
			doc.addEventListener("mouseup", onUp, true);
		});

		return {
			root,
			setVisible(show) {
				root.style.display = show ? "flex" : "none";
				if (show) {
					bindScroll();
					if (!userMoved) placeDefault();
					else reclamp();
				}
			},
			setCount(n) {
				countEl.textContent = isZh ? `已选 ${n} 条` : `${n} selected`;
			}
		};
	},

	_makeMsgActionBtn(doc, { title, icon, className, danger }) {
		const btn = doc.createElement("button");
		btn.type = "button";
		if (className) btn.className = className;
		btn.title = title || "";
		btn.setAttribute("aria-label", title || "");
		btn.textContent = icon;
		btn.style.cssText = `
			appearance: none;
			-moz-appearance: none;
			border: none;
			background: transparent;
			padding: 1px 3px;
			margin: 0;
			cursor: pointer;
			font-size: 12px;
			line-height: 1;
			opacity: 0.55;
			border-radius: 3px;
			color: ${danger ? "#c62828" : "#444"};
		`;
		btn.addEventListener("mouseenter", () => {
			btn.style.opacity = "1";
			btn.style.background = danger ? "rgba(198,40,40,0.08)" : "rgba(0,0,0,0.06)";
		});
		btn.addEventListener("mouseleave", () => {
			btn.style.opacity = "0.55";
			btn.style.background = "transparent";
		});
		return btn;
	},

	_getMsgTopItem(wrapper) {
		try {
			const chatContainer = wrapper && wrapper.closest("#deepread-chat-container");
			const itemID = chatContainer && chatContainer.getAttribute("data-top-item-id");
			const item = itemID ? Zotero.Items.get(parseInt(itemID, 10)) : null;
			return item ? this._getTopLevelItem(item) : null;
		} catch (e) {
			return null;
		}
	},

	_renderMessageBody(msg, doc) {
		const contentDiv = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
		contentDiv.className = "deepread-msg-content";
		let plainText = msg.role !== "assistant";
		if (msg.role === "assistant") {
			try {
				this._injectKatexAssets(doc);
				this._ensureMarked(doc);
				// Marked emits HTML, including void elements and named entities.
				// Parse in an HTML template even when the destination is Zotero's XHTML pane.
				const template = doc.implementation.createHTMLDocument("").createElement("template");
				template.innerHTML = this._markdownToHTML(msg.content);
				contentDiv.appendChild(doc.importNode(template.content, true));
			} catch (error) {
				plainText = true;
				this.log("Markdown display failed: " + error.message);
			}
		}
		if (plainText) contentDiv.textContent = msg.content;
		contentDiv.style.cssText = `
			padding: 8px 10px 10px;
			font-size: 12px;
			line-height: 1.55;
			white-space: ${plainText ? "pre-wrap" : "normal"};
			word-wrap: break-word;
			overflow-wrap: anywhere;
			word-break: break-word;
			border-top: 1px solid rgba(0,0,0,0.03);
			width: 100%;
			max-width: 100%;
			min-width: 0;
			box-sizing: border-box;
			overflow-x: hidden;
			overflow-y: visible;
			user-select: text;
			-moz-user-select: text;
			-webkit-user-select: text;
			color: #222;
		`;
		if (msg.role === "assistant") {
			contentDiv.addEventListener("click", (e) => {
				const a = e.target && e.target.closest ? e.target.closest("a.dr-md-link") : null;
				if (!a) return;
				e.preventDefault();
				e.stopPropagation();
				const href = a.getAttribute("href");
				if (href && typeof Zotero !== "undefined" && Zotero.launchURL) {
					Zotero.launchURL(href);
				}
			});
		}
		return contentDiv;
	},

	_createMessageCard(doc, role) {
		this._injectMarkdownStyles(doc);
		const msgDiv = doc.createElement("div");
		msgDiv.className = "deepread-msg-wrapper" + (role === "assistant" ? " deepread-msg-assistant" : " deepread-msg-user");
		// AI：白底 + 蓝点缀；用户：暖橙底，双方都不再画通栏左边条
		msgDiv.style.cssText = `
			flex-shrink: 0;
			padding: 0;
			border-radius: 4px;
			background: ${role === "user" ? "#fff8f1" : "#fff"};
			border: 1px solid ${role === "user" ? "#ffe0b2" : "#e3eaf2"};
			position: relative;
			width: 100%;
			max-width: 100%;
			min-width: 0;
			box-sizing: border-box;
			overflow-x: hidden;
			overflow-y: visible;
			transition: all 0.2s ease;
			user-select: text;
			-moz-user-select: text;
			-webkit-user-select: text;
		`;

		// 头部：左角色 / 右操作条（折叠·重发·笔记·预设·复制·删除）
		const header = doc.createElement("div");
		header.className = "deepread-msg-header";
		header.style.cssText = `
			padding: 5px 8px;
			cursor: pointer;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 6px;
			user-select: none;
		`;

		return { card: msgDiv, header };
	},

	renderMessage(msg, doc, msgIndex, options = {}) {
		if (!doc) {
			const win = typeof Zotero !== "undefined" && Zotero.getMainWindow ? Zotero.getMainWindow() : null;
			doc = win ? win.document : null;
		}
		if (!doc) throw new Error("Document object not found");
		const _t = (k) => this.getString(k);

		const { card: msgDiv, header } = this._createMessageCard(doc, msg.role);
		msgDiv.style.marginBottom = "8px";
		if (msgIndex !== undefined) msgDiv.setAttribute("data-index", String(msgIndex));

		const leftPart = doc.createElement("div");
		leftPart.style.cssText = `display: flex; align-items: center; gap: 6px; min-width: 0;`;

		const toggleIcon = doc.createElement("span");
		toggleIcon.className = "deepread-toggle-icon";
		toggleIcon.textContent = "\u25BC";
		toggleIcon.style.cssText = `font-size: 10px; color: #999; transition: transform 0.2s; flex-shrink: 0;`;

		const roleSpan = doc.createElement("span");
		roleSpan.textContent = msg.role === "user" ? this.getString("role-user") : "AI";
		roleSpan.style.cssText = `font-weight: bold; font-size: 11px; color: #666; flex-shrink: 0;`;

		leftPart.appendChild(toggleIcon);
		leftPart.appendChild(roleSpan);

		if (msg.role === "assistant" && msg.model) {
			const modelSpan = doc.createElement("span");
			modelSpan.textContent = `(${msg.model})`;
			modelSpan.style.cssText = `font-size: 10px; color: #aaa; font-weight: normal; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`;
			leftPart.appendChild(modelSpan);
		}

		header.appendChild(leftPart);

		const actionContainer = doc.createElement("div");
		actionContainer.className = "deepread-msg-actions";
		actionContainer.style.cssText = `
			display: flex;
			align-items: center;
			gap: 2px;
			flex-shrink: 0;
		`;

		const stop = (e) => { e.stopPropagation(); };

		const toggleBtn = this._makeMsgActionBtn(doc, {
			title: _t("menu-toggle"),
			icon: "\u21c4",
			className: "deepread-msg-action-toggle"
		});
		toggleBtn.addEventListener("click", (e) => {
			stop(e);
			this._toggleMessageCollapse(msgDiv);
		});
		actionContainer.appendChild(toggleBtn);

		if (options.showResend && msg.role === "user") {
			const resendBtn = this._makeMsgActionBtn(doc, {
				title: this._locale === "zh" ? "重新发送" : "Resend",
				icon: "🔄",
				className: "deepread-resend-btn"
			});
			resendBtn.addEventListener("click", e => {
				stop(e);
				msgDiv.closest("#deepread-chat-container")?._resend?.(msg);
			});
			actionContainer.appendChild(resendBtn);
		}

		const noteBtn = this._makeMsgActionBtn(doc, {
			title: _t("menu-save-note"),
			icon: "\ud83d\udcd1",
			className: "deepread-msg-action-note"
		});
		noteBtn.addEventListener("click", (e) => {
			stop(e);
			const item = this._getMsgTopItem(msgDiv);
			if (item) this.handleSaveAsNote(item, msgDiv.parentNode, [msgIndex]).catch(error => this.storageError(error));
		});
		actionContainer.appendChild(noteBtn);

		const presetBtn = this._makeMsgActionBtn(doc, {
			title: _t("menu-save-preset"),
			icon: "\u2728",
			className: "deepread-msg-action-preset"
		});
		presetBtn.addEventListener("click", e => {
			stop(e);
			this._saveMessagePreset(doc, msg.content, false);
		});
		actionContainer.appendChild(presetBtn);

		const copyBtn = this._makeMsgActionBtn(doc, {
			title: this._locale === "zh" ? "复制" : "Copy",
			icon: "\uD83D\uDCCB",
			className: "deepread-msg-action-copy"
		});
		copyBtn.addEventListener("click", (e) => {
			stop(e);
			this._copyToClipboard(msg.content, doc);
		});
		actionContainer.appendChild(copyBtn);

		const delBtn = this._makeMsgActionBtn(doc, {
			title: _t("menu-delete"),
			icon: "\ud83d\uddd1",
			className: "deepread-msg-action-delete",
			danger: true
		});
		delBtn.addEventListener("click", (e) => {
			stop(e);
			const win = doc.defaultView || Zotero.getMainWindow();
			if (win.confirm(_t("confirm-delete-selected"))) {
				const item = this._getMsgTopItem(msgDiv);
				if (item) this.handleDeleteSelected(item, msgDiv.parentNode, new Set([msgIndex]));
			}
		});
		actionContainer.appendChild(delBtn);

		const cb = doc.createElement("input");
		cb.type = "checkbox";
		cb.className = "deepread-msg-cb";
		cb.title = this._locale === "zh" ? "选择" : "Select";
		cb.style.cssText = `margin: 0 0 0 2px; cursor: pointer;`;
		cb.addEventListener("click", stop);
		cb.addEventListener("change", () => {
			const chat = msgDiv.closest("#deepread-chat-container");
			if (chat && typeof chat._deepreadRefreshBulk === "function") {
				chat._deepreadRefreshBulk();
			}
		});
		actionContainer.appendChild(cb);

		header.appendChild(actionContainer);
		msgDiv.appendChild(header);

		msgDiv.appendChild(this._renderMessageBody(msg, doc));

		const doToggle = () => this._toggleMessageCollapse(msgDiv);
		header.addEventListener("click", doToggle);
		// 右键菜单保留作备用，与顶栏按钮同一套能力
		msgDiv.addEventListener("contextmenu", (e) => {
			e.preventDefault();
			this._showContextMenu(e, msgDiv, msg);
		});

		return msgDiv;
	},

	_showContextMenu(e, wrapper, msg) {
		const doc = wrapper.ownerDocument;
		const _t = (k) => this.getString(k);

		// 先移除可能存在的旧菜单
		const oldMenu = doc.getElementById("deepread-context-menu");
		if (oldMenu) oldMenu.remove();

		const menu = doc.createElement("div");
		menu.id = "deepread-context-menu";
		menu.style.cssText = `
			position: fixed;
			z-index: 10000;
			background: #fff;
			border: 1px solid #ccc;
			box-shadow: 2px 2px 10px rgba(0,0,0,0.2);
			padding: 4px 0;
			min-width: 100px;
			border-radius: 4px;
			font-size: 12px;
			left: ${e.clientX}px;
			top: ${e.clientY}px;
		`;

		const addItem = (label, icon, onClick) => {
			const item = doc.createElement("div");
			item.style.cssText = `padding: 6px 12px; cursor: pointer; display: flex; align-items: center; gap: 8px;`;
			const glyph = doc.createElement("span");
			glyph.style.cssText = "width:18px;text-align:center;font-size:14px;color:#555";
			glyph.textContent = icon;
			item.append(glyph, label);
			item.addEventListener("mouseover", () => { item.style.background = "#f0f0f0"; });
			item.addEventListener("mouseout", () => { item.style.background = "transparent"; });
			item.addEventListener("click", (evt) => {
				evt.stopPropagation();
				hideMenu();
				onClick();
			});
			menu.appendChild(item);
		};

		addItem(_t("menu-toggle"), "\u21c4", () => this._toggleMessageCollapse(wrapper));

		const chat = wrapper.closest("#deepread-chat-container");
		const history = this.chatHistory.get(chat?.dataset.topItemId);
		if (msg.role === "user" && history?.at(-1) === msg && !chat.querySelector(".deepread-loading-indicator-cls")) {
			addItem(this._locale === "zh" ? "重新发送" : "Resend", "🔄", () => chat._resend?.(msg));
		}

		for (const action of ["note", "preset", "delete"]) {
			const button = wrapper.querySelector(".deepread-msg-action-" + action);
			if (button) addItem(button.title, button.textContent, () => {
				if (wrapper.isConnected) button.click();
			});
		}

		(doc.body || doc.documentElement).appendChild(menu);

		const hideMenu = () => {
			menu.remove();
			doc.removeEventListener("click", hideMenu);
		};
		// 延迟绑定，防止当前点击立即触发隐藏
		setTimeout(() => doc.addEventListener("click", hideMenu), 10);
	},

	_paintItemPresetPickers(doc, useDefault = false) {
		// Library and reader panes can coexist in one document.
		for (const picker of doc.querySelectorAll("#deepread-preset-select")) {
			this._fillPresetPicker(picker, this.cachedPresets, useDefault ? 0 : picker.value);
		}
	},

	async _refreshPresetUI(doc) {
		await this.loadPromptPresets();
		this._paintItemPresetPickers(doc);
		for (const editor of doc.querySelectorAll(".deepread-preset-editor")) editor.refreshIfClean();
	},

	_toggleMessageCollapse(wrapper, forceState) {
		const content = wrapper.querySelector(".deepread-msg-content");
		const icon = wrapper.querySelector(".deepread-toggle-icon");
		if (!content || !icon) return;

		const isCurrentlyCollapsed = content.style.display === "none";
		const shouldCollapse = (forceState !== undefined) ? forceState : !isCurrentlyCollapsed;

		if (shouldCollapse) {
			content.style.display = "none";
			icon.style.transform = "rotate(-90deg)";
			wrapper.style.opacity = "0.8";
		} else {
			content.style.display = "block";
			icon.style.transform = "rotate(0deg)";
			wrapper.style.opacity = "1";
		}
	},

	_writeClipboard(text, doc) {
		try {
			const helper = Components.classes["@mozilla.org/widget/clipboardhelper;1"]
				.getService(Components.interfaces.nsIClipboardHelper);
			helper.copyString(text);
		} catch {
			const input = doc.createElementNS("http://www.w3.org/1999/xhtml", "textarea");
			input.style.cssText = "position:fixed;opacity:0";
			input.value = text;
			doc.body.appendChild(input);
			try {
				input.focus();
				input.select();
				if (!doc.execCommand("copy")) throw new Error(this._locale === "zh" ? "无法写入剪贴板" : "Clipboard unavailable");
			} finally {
				input.remove();
			}
		}
	},

	_copyToClipboard(text, doc) {
		try {
			this._writeClipboard(text, doc);
			this.showAlert(this.getString("alert-title"), this.getString("alert-copy-ok"));
		} catch (error) {
			this.showAlert(this.getString("alert-title"), error.message);
		}
	},

	async handleGenerateSummary(item) {
		const topItem = this._getTopLevelItem(item);
		await this.syncProviderConfig();
		if (!this.provider || !this.provider.config.apiKey) {
			this.showAlert(this.getString("alert-title"), this.getString("alert-no-apikey"));
			return;
		}
		try {
			this._showLoading(topItem.id);
			const pdfData = await this._getPdfData(item);
			const result = await this.provider.generateSummary(pdfData, { language: this._locale, length: "medium" });
			const selectedModel = Zotero.Prefs.get("extensions.deepread.model");
			const { key, history } = this._getOrCreateHistory(topItem);
			const msg = { role: "assistant", content: `${this.getString("summary-heading")}\n${result.content}`, model: selectedModel };
			history.push(msg);
			this.chatHistory.set(key, history);
			this.saveChatHistory(key);
			this._hideLoading(topItem.id);
			this._appendMessageToUI(msg, history.length - 1, topItem.id);
			this.log("Generate summary completed");
		} catch (error) {
			this._hideLoading(topItem.id);
			this.log(`Generate summary failed: ${error.message}`);
			this.showAlert(this.getString("alert-title"), this.getString("summary-fail", { error: error.message }));
		}
	},

	async handleExtractNumbers(item) {
		const topItem = this._getTopLevelItem(item);
		await this.syncProviderConfig();
		if (!this.provider || !this.provider.config.apiKey) {
			this.showAlert(this.getString("alert-title"), this.getString("alert-no-apikey"));
			return;
		}
		try {
			this._showLoading(topItem.id);
			const pdfData = await this._getPdfData(item);
			const result = await this.provider.extractNumbers(pdfData, {});
			const pretty = typeof result === "string" ? result : JSON.stringify(result, null, 2);
			const { key, history } = this._getOrCreateHistory(topItem);
			const msg = { role: "assistant", content: `${this.getString("table-heading")}\n${pretty}` };
			history.push(msg);
			this.chatHistory.set(key, history);
			this.saveChatHistory(key);
			this._hideLoading(topItem.id);
			this._appendMessageToUI(msg, history.length - 1, topItem.id);
			this.log("Extract numbers completed");
		} catch (error) {
			this._hideLoading(topItem.id);
			this.log(`Extract numbers failed: ${error.message}`);
			this.showAlert(this.getString("alert-title"), this.getString("extract-fail", { error: error.message }));
		}
	},

	async handleSendMessage(item, message, specificItemIDs, { retry, onAccepted } = {}) {
		const topItem = this._getTopLevelItem(item);
		await this.syncProviderConfig();
		const provider = this.provider;
		if (!provider?.config.apiKey) {
			this.showAlert(this.getString("alert-title"), this.getString("alert-no-apikey"));
			return;
		}
		const activeModel = provider.config.model;
		const { key, history } = this._getOrCreateHistory(topItem);
		if (retry) {
			if (history.at(-1) !== retry || retry.role !== "user") return;
			this._replyErrors.delete(retry);
		} else {
			const userMsg = { role: "user", content: message };
			history.push(userMsg);
			this.saveChatHistory(key);
			this._appendMessageToUI(userMsg, history.length - 1, topItem.id);
		}
		onAccepted?.(history.at(-1));
		const state = this._sendingItems.get(topItem.id);
		const setPhase = (zh, en) => {
			if (!state) return;
			state.phase = this._locale === "zh" ? zh : en;
			this._syncReadingChats(topItem.id);
		};
		if (specificItemIDs?.length) setPhase("正在读取附件…", "Reading attachments…");
		else setPhase("正在准备文献信息…", "Preparing paper details…");
		const pdfData = await this._getPdfData(topItem, specificItemIDs);
		setPhase("正在等待回复…", "Waiting for reply…");
		const result = await provider.chat(history, { model: activeModel }, pdfData);
		if (!result?.content?.trim()) throw new Error("Empty model response");
		const assistantMsg = { role: "assistant", content: result.content, model: activeModel };
		history.push(assistantMsg);
		this.saveChatHistory(key);
		this._appendMessageToUI(assistantMsg, history.length - 1, topItem.id);
	},

	// ──────────────────────────────────────────────
	// 存为 Zotero 笔记
	// ──────────────────────────────────────────────
	_buildDeepReadNoteHTML({ noteTitle, messages, sync = false }) {
		// Keep original turns only on managed notes, outside the visible/copyable text.
		if (!this._marked && globalThis.Zotero?.getMainWindow) this._ensureMarked(Zotero.getMainWindow()?.document);
		const turns = sync ? messages.map(({ role, content, model }) =>
			[role, this._xmlText(content).replace(/\r\n?/g, "\n"), model || ""]) : null;
		const data = turns ? ' data-deepread-turns="' + this._escapeHTML(JSON.stringify(turns)) + '"' : "";
		const body = messages.map(({ role, content }, i) => {
			if (role !== "user") return this._markdownToHTML(content);
			const prompt = content.trim().replace(/\r\n?/g, "\n");
			if (messages[i + 1]?.role === "assistant" &&
				Object.values(this._strings).some(dict => dict["default-preset-prompt"] === prompt)) return "";
			return "<blockquote>" + this._markdownToHTML(content) + "</blockquote>";
		}).join("");
		return '<div data-schema-version="9"><h1>' + this._escapeHTML(noteTitle) +
			'</h1><div' + data + '>' + body + '</div></div>';
	},

	// Only the auto-sync note is an import source. Manually exported excerpts may
	// have identical titles, Markdown and parent items.
	async _readingNote(parent) {
		const notes = parent.getNotes().map(id => Zotero.Items.get(id)).filter(n =>
			n && !n.deleted && n.libraryID === parent.libraryID && (n.parentItemID ?? n.parentID) === parent.id &&
			n.hasTag("DeepRead/AutoSync"));
		if (notes.length > 1) throw new Error("Multiple DeepRead/AutoSync notes");
		const note = notes[0];
		if (note) {
			await note.loadDataType?.("note");
			if (note.deleted || (note.parentItemID ?? note.parentID) !== parent.id || !note.hasTag("DeepRead/AutoSync")) {
				throw new Error("Auto-sync note changed while loading");
			}
		}
		return note;
	},

	_readingNoteMessages(html) {
		const data = html.match(/<div\s+data-deepread-turns=["']([^"']*)["']/i);
		if (data) {
			const rows = JSON.parse(this._unescapeHTML(data[1]));
			if (!Array.isArray(rows) || !rows.every(row => Array.isArray(row) && row.length === 3 &&
				["user", "assistant"].includes(row[0]) && typeof row[1] === "string" && row[1].trim() &&
				typeof row[2] === "string")) return null;
			return rows.map(([role, content, model]) => role === "assistant" && model
				? { role, content, model } : { role, content });
		}
		// Legacy notes stored the transcript in a visible Markdown appendix.
		const source = html.match(/<pre\b([^>]*\bdata-deepread-md\s*=\s*["']1["'][^>]*)>([\s\S]*?)<\/pre>/i);
		if (!source) return null;
		const md = this._unescapeHTML(source[2].replace(/<br\s*\/?>/gi, "\n")).replace(/\r\n?/g, "\n");
		const index = source[1].match(/\bdata-deepread-turns=["']([^"']*)["']/i);
		const turns = index && JSON.parse(this._unescapeHTML(index[1]));
		if (index && !Array.isArray(turns)) return null;
		// Older notes use localized Markdown speaker headings. New notes also
		// record lengths, so a quoted transcript inside an answer stays intact.
		const separator = "\n\n---\n\n";
		const messages = [];
		let pos = 0;
		while (pos < md.length) {
			const heading = /^\*\*(您|你|You|AI)\*\*\n\n/.exec(md.slice(pos));
			if (!heading) return null;
			pos += heading[0].length;
			const role = heading[1] === "AI" ? "assistant" : "user";
			const turn = turns?.[messages.length];
			let end;
			if (turns) {
				if (!Number.isSafeInteger(turn?.[0]) || turn[0] <= 0) return null;
				end = pos + turn[0];
			} else {
				const next = md.slice(pos).search(/\n\n---\n\n(?=\*\*(?:您|你|You|AI)\*\*\n\n)/);
				end = next < 0 ? md.length : pos + next;
			}
			if (end > md.length || (end !== md.length && !md.startsWith(separator, end))) return null;
			const content = md.slice(pos, end);
			if (!content.trim()) return null;
			const msg = { role, content };
			if (role === "assistant" && typeof turn?.[1] === "string" && turn[1]) msg.model = turn[1];
			messages.push(msg);
			pos = end + separator.length;
		}
		return turns && turns.length !== messages.length ? null : messages;
	},

	_readingPrefix(first, second) {
		return first.length <= second.length && first.every((msg, i) =>
			msg.role === second[i].role && msg.content.replace(/\r\n?/g, "\n") === second[i].content.replace(/\r\n?/g, "\n"));
	},

	async _restoreReadingNote(parent) {
		const key = String(parent.id);
		const busy = () => this._sendingItems.has(parent.id) || this._readingNoteWrites.has(key);
		if (!parent.isRegularItem?.() || parent.deleted || busy()) return;
		try {
			const note = await this._readingNote(parent);
			if (!note || busy() || parent.deleted) return;
			const html = note.getNote();
			const local = this.chatHistory.get(key);
			if (local && this._readingNoteBases.get(note) === html) return;
			const incoming = this._readingNoteMessages(html);
			if (!incoming) throw new Error("Unrecognized DeepRead note");
			// A persisted empty history is a deliberate clear, unlike a new device.
			if (local && !this._readingPrefix(local, incoming)) {
				return this._locale === "zh" ? "本机对话与同步笔记有不同内容，已分别保留。" :
					"Local chat and synced note differ. Both have been kept.";
			}
			if (local && !local.length && incoming.length) return;
			if (incoming.length > (local?.length || 0)) {
				const history = (local || []).concat(incoming.slice(local?.length || 0));
				this.chatHistory.set(key, history);
				// Import is local only. saveChatHistory would write the note back to Zotero.
				try {
					await this.Store.saveHistory(this.chatHistory, key);
				} catch (e) {
					if (this.chatHistory.get(key) === history && history.length === incoming.length) {
						if (local) this.chatHistory.set(key, local);
						else this.chatHistory.delete(key);
					}
					throw e;
				}
			}
			this._readingNoteBases.set(note, html);
		} catch (e) {
			this.log("Reading note import failed: " + e.message);
			return this._locale === "zh" ? "无法恢复同步笔记，请检查该条目下的 DeepRead 笔记。" :
				"Could not restore the synced conversation. Check the item's DeepRead notes.";
		}
	},

	setReadingNoteSync(enabled) {
		this._setPref("extensions.deepread.reading.syncNote", !!enabled);
		const key = this._currentChatDiv?.getAttribute("data-top-item-id");
		if (enabled && key && this.chatHistory.get(key)?.length) return this._queueReadingNote(key);
	},

	_queueReadingNote(key) {
		const pending = this._readingNoteWrites;
		const previous = pending.get(key) || Promise.resolve();
		const next = previous.then(() => this._syncReadingNote(key))
			.catch(error => this.log("Reading note sync failed: " + error.message))
			.finally(() => { if (pending.get(key) === next) pending.delete(key); });
		pending.set(key, next);
		return next;
	},

	_readingNoteTitle(item) {
		const authors = item.getCreatorsJSON().filter(c => c.creatorType === "author");
		const first = authors[0];
		const name = (first?.lastName || first?.name || first?.firstName || "").trim();
		const byline = name && authors.length > 1 ? name + " et al." : name;
		const journal = item.getField("journalAbbreviation") || item.getField("publicationTitle");
		const year = String(item.getField("year") || item.getField("date")).match(/\d{4}/)?.[0];
		return [byline, journal, year, "DeepRead"].filter(Boolean).join("_");
	},

	async _syncReadingNote(key) {
		if (!this._pref("extensions.deepread.reading.syncNote", false)) return;
		const parent = Zotero.Items.get(Number(key));
		if (!parent?.isRegularItem() || parent.deleted || !Zotero.Libraries.get(parent.libraryID)?.editable) return;
		let note = await this._readingNote(parent);
		if (!this._pref("extensions.deepread.reading.syncNote", false) || parent.deleted || !Zotero.Libraries.get(parent.libraryID)?.editable) return;
		const history = this.chatHistory.get(key);
		if (!history || (!history.length && !note)) return;
		if (note) {
			const html = note.getNote();
			const base = this._readingNoteBases.get(note);
			if (html !== base) {
				// A shorter note may be a deliberate deletion on another device.
				// Only tolerate formatting/title changes to the last known conversation.
				const current = this._readingNoteMessages(html);
				const expected = base === undefined ? history : this._readingNoteMessages(base);
				if (!current || !expected || current.length !== expected.length || !this._readingPrefix(current, expected)) return;
			}
		}
		if (!note) {
			note = new Zotero.Item("note");
			note.libraryID = parent.libraryID;
			note.parentID = parent.id;
			note.addTag("DeepRead/AutoSync", 1);
		}
		const html = this._buildDeepReadNoteHTML({
			noteTitle: this._readingNoteTitle(parent), messages: history, sync: true
		});
		note.setNote(html);
		await note.saveTx();
		this._readingNoteBases.set(note, note.getNote());
	},

	async handleSaveAsNote(item, chatDiv, singleIndices) {
		const topItem = this._getTopLevelItem(item);
		const doc = chatDiv ? chatDiv.ownerDocument : (this._currentChatDiv ? this._currentChatDiv.ownerDocument : null);

		const checked = [];
		if (singleIndices) {
			checked.push(...singleIndices);
		} else if (chatDiv) {
			chatDiv.querySelectorAll(".deepread-msg-wrapper").forEach(wrapper => {
				const cb = wrapper.querySelector(".deepread-msg-cb");
				if (cb && cb.checked) {
					const idx = parseInt(wrapper.getAttribute("data-index"), 10);
					checked.push(idx);
				}
			});
		}

		if (checked.length === 0) {
			this.showAlert(this.getString("alert-title"), this.getString("alert-check-note"));
			return;
		}

		const history = this.chatHistory.get(this._getHistoryKey(topItem)) || [];
		const messages = checked.sort((a, b) => a - b).map(idx => history[idx]).filter(Boolean);

		const now = new Date();
		const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
		const noteTitle = this._locale === 'zh' ? `AI 阅读笔记 - ${dateStr}` : `AI Reading Note - ${dateStr}`;
		const noteContent = this._buildDeepReadNoteHTML({ noteTitle, messages });

		try {
			const note = new Zotero.Item("note");
			note.libraryID = topItem.libraryID;
			note.parentID = topItem.id;
			note.setNote(noteContent);
			await note.saveTx();
			const target = chatDiv || this._currentChatDiv;
			if (target) {
				target.querySelectorAll(".deepread-msg-cb").forEach(cb => { cb.checked = false; });
				if (typeof target._deepreadRefreshBulk === "function") target._deepreadRefreshBulk();
			}
			const selectAll = target?.parentNode?.querySelector?.("#deepread-select-all");
			if (selectAll) selectAll.checked = false;
		} catch (error) {
			this.log(`Save as note failed: ${error.message}`);
			throw error;
		}
	},

	// ──────────────────────────────────────────────
	// 存为预设 (Prompt)
	// ──────────────────────────────────────────────
	_saveMessagePreset(doc, content, sidebar) {
		const prompt = String(content || "").trim();
		if (!prompt || !doc || doc.querySelector("dialog.deepread-save-preset")) return;
		const create = tag => doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
		const dialog = create("dialog");
		dialog.className = "deepread-save-preset";
		dialog.style.cssText = "width:min(300px,85vw);box-sizing:border-box;border:1px solid #ccc;border-radius:6px;padding:15px;background:white;color:#222;font:13px system-ui";
		const form = create("form"), label = create("label"), input = create("input");
		const status = create("div"), actions = create("div"), cancel = create("button"), save = create("button");
		label.textContent = this.getString("btn-save-preset");
		dialog.setAttribute("aria-label", label.textContent);
		input.value = this.getString("alert-preset-name-default");
		input.style.cssText = "width:100%;box-sizing:border-box;margin:10px 0;padding:6px;border:1px solid #bbb;border-radius:4px";
		label.appendChild(input);
		status.setAttribute("role", "alert");
		status.style.color = "#b42318";
		actions.style.cssText = "display:flex;justify-content:flex-end;gap:6px";
		cancel.type = "button";
		cancel.textContent = this._locale === "zh" ? "取消" : "Cancel";
		save.type = "submit";
		save.textContent = this._locale === "zh" ? "保存" : "Save";
		cancel.style.cssText = save.style.cssText = "border:0;padding:5px 12px;border-radius:4px;cursor:pointer";
		save.style.background = "#5744e6";
		save.style.color = "white";
		actions.append(cancel, save);
		form.append(label, status, actions);
		dialog.appendChild(form);
		cancel.onclick = () => dialog.close();
		dialog.onclose = () => dialog.remove();
		dialog.oncancel = e => { if (cancel.disabled) e.preventDefault(); };
		input.oninput = () => { save.disabled = !input.value.trim(); };
		form.onsubmit = async event => {
			event.preventDefault();
			const name = input.value.trim();
			if (!name || save.disabled) return;
			input.disabled = save.disabled = cancel.disabled = true;
			try {
				await this._presetPinWrite;
				const { presets, defaultId } = await this.Store.readPresets(sidebar);
				if (sidebar) {
					presets.push({ id: this.SidebarChat._newId(), name, prompt });
					await this.SidebarChat.savePrompts(presets, defaultId);
				} else {
					presets.push({ name, prompt });
					await this.savePromptPresets(presets);
				}
			} catch (error) {
				status.textContent = error.message || String(error);
				input.disabled = save.disabled = cancel.disabled = false;
				return;
			}
			dialog.close();
			if (sidebar) await this.SidebarChat._fillPresets(doc);
			else await this._refreshPresetUI(doc);
		};
		(doc.body || doc.documentElement).appendChild(dialog);
		dialog.showModal();
		input.select();
	},

	/** 清空消息节点但保留多选悬浮条宿主 */
	_clearChatMessageNodes(chatDiv) {
		if (!chatDiv) return;
		chatDiv.querySelectorAll(".deepread-msg-wrapper").forEach(el => el.remove());
		chatDiv.querySelectorAll(".deepread-loading-indicator-cls, .deepread-chat-error, .deepread-cleared-hint").forEach(el => el.remove());
	},

	// ──────────────────────────────────────────────
	// 删除选中消息
	// ──────────────────────────────────────────────
	handleDeleteSelected(item, chatDiv, singleIndices) {
		const topItem = this._getTopLevelItem(item);
		if (!chatDiv || !topItem || this._sendingItems.has(topItem.id)) return;

		const toDelete = singleIndices || new Set();
		if (!singleIndices) {
			chatDiv.querySelectorAll(".deepread-msg-wrapper").forEach(wrapper => {
				const cb = wrapper.querySelector(".deepread-msg-cb");
				if (cb && cb.checked) {
					toDelete.add(parseInt(wrapper.getAttribute("data-index"), 10));
				}
			});
		}

		if (toDelete.size === 0) {
			this.showAlert(this.getString("alert-title"), this.getString("alert-check-del"));
			return;
		}

		const key = this._getHistoryKey(item);
		const history = this.chatHistory.get(key) || [];
		const newHistory = history.filter((_, i) => !toDelete.has(i));
		this.chatHistory.set(key, newHistory);
		this.saveChatHistory(key);

		for (const target of this._itemChatTargets(topItem.id, chatDiv)) {
			this._clearChatMessageNodes(target);
			newHistory.forEach((msg, idx) => {
				const showResend = msg.role === "user" && idx === newHistory.length - 1;
				target.appendChild(this.renderMessage(msg, target.ownerDocument, idx, { showResend }));
			});
			target._deepreadRefreshBulk?.();
			this._renderReplyStatus(target, topItem.id);
		}
	},

	// ──────────────────────────────────────────────
	// 清空全部记录
	// ──────────────────────────────────────────────
	handleClearHistory(item, chatDiv) {
		if (this._sendingItems.has(this._getTopLevelItem(item)?.id)) return;
		const doc = chatDiv ? chatDiv.ownerDocument : null;
		const win = (doc && doc.defaultView) || Zotero.getMainWindow();
		if (!win.confirm(this.getString("confirm-clear"))) return;

		const key = this._getHistoryKey(item);
		this.chatHistory.set(key, []);
		this.saveChatHistory(key);
		if (chatDiv) {
			this._clearChatMessageNodes(chatDiv);
			const hint = (doc || chatDiv.ownerDocument).createElement("div");
			hint.className = "deepread-cleared-hint";
			hint.style.cssText = "text-align: center; color: #aaa; margin-top: 10px; font-size: 11px;";
			hint.textContent = this.getString("cleared");
			chatDiv.appendChild(hint);
			if (typeof chatDiv._deepreadRefreshBulk === "function") chatDiv._deepreadRefreshBulk();
		}
		this.showAlert(this.getString("alert-title"), this.getString("alert-cleared"));
	},


	async main() {
		try {
			if (Zotero.Prefs.get("note.css")?.includes("/* DeepRead")) await this._setNoteStyle("refresh");
		} catch (e) { this.log("Note style refresh: " + e.message); }
		await this.initializeProvider();
		try {
			if (this.Sidebar && typeof this.Sidebar.syncAll === "function") {
				this.Sidebar.ensureObserver();
				this.Sidebar.syncAll();
			}
		} catch (e) {
			this.log("sidebar sync on main: " + (e.message || e));
		}
	},

	storageError(error) {
		this.log("DeepRead storage: " + (error.message || error));
		this.showAlert("DeepRead", (this._locale === "zh" ? "数据保存失败：" : "Could not save changes: ") + (error.message || error));
	},

	saveChatHistory(key) {
		const saved = this.Store.saveHistory(this.chatHistory, key);
		return saved.then(() => {
			if (key !== undefined && this._pref("extensions.deepread.reading.syncNote", false)) {
				return this._queueReadingNote(key);
			}
		}).catch(e => this.storageError(e));
	},

	addToWindow(window) {
		try {
			this._installOrganizeMenus(window);
		} catch (e) {
			this.log("addToWindow organize menu: " + (e.message || e));
		}
		try {
			this._installMultiSelectPane(window);
		} catch (e) {
			this.log("addToWindow multi-select pane: " + (e.message || e));
		}
		try {
			if (this.Sidebar && typeof this.Sidebar.install === "function") {
				if (this.Sidebar.isEnabled && !this.Sidebar.isEnabled()) {
					this.Sidebar.hide(window, true);
				} else {
					this.Sidebar.install(window);
				}
			}
		} catch (e) {
			this.log("addToWindow sidebar: " + (e.message || e));
		}
	},

	_installOrganizeMenus(window) {
		if (!window || !window.document) return;
		this._removeAttachmentMenu(window);
		const doc = window.document;
		const label = "DeepRead";
		const icon = (this.rootURI || "") + "images/icon16.png";
		for (const id of ["deepread-tools-organize", "deepread-tools-organize-dialog", "deepread-tools-sidebar"]) {
			doc.getElementById(id)?.remove();
		}
		const parent = doc.getElementById("zotero-itemmenu");
		if (!parent) return;
		const id = "deepread-menuitem-organize";
		doc.getElementById(id)?.remove();
		const create = tag => doc.createXULElement ? doc.createXULElement(tag) : doc.createElement(tag);
		const el = create("menu");
		el.id = id;
		el.setAttribute("label", label);
		el.setAttribute("image", icon);
		el.setAttribute("class", "menu-iconic");
		el.style.listStyleImage = 'url("' + icon + '")';
		const popup = create("menupopup");
		const copy = create("menuitem");
		copy.id = "deepread-menuitem-copy-file";
		copy.setAttribute("label", this._locale === "zh" ? "复制文件" : "Copy Files");
		copy.disabled = true;
		popup.appendChild(copy);
		el.appendChild(popup);
		parent.appendChild(el);
		const state = { parent, el, generation: 0, items: [], busy: false };
		state.refresh = async event => {
			if (event.target !== parent) return;
			const generation = ++state.generation;
			state.items = [];
			copy.disabled = true;
			el.hidden = false;
			copy.setAttribute("label", this._locale === "zh" ? "复制文件" : "Copy Files");
			copy.setAttribute("tooltiptext", this._locale === "zh" ? "所选内容中没有可复制的笔记或本地文件" : "No notes or local files in the selection");
			const selected = this._selectedItems(this._getPane(window));
			if (!selected?.length || state.busy) return;
			state.items = selected.slice();
			try {
				const files = await this._collectAttachmentClipboardFiles(state.items);
				if (generation !== state.generation) return;
				if (!files.length) return;
				copy.setAttribute("label", this._locale === "zh" ? `复制 ${files.length} 个文件` : `Copy ${files.length} File(s)`);
				if (files.length > 1 && !Zotero.isWin) {
					copy.setAttribute("tooltiptext", this._locale === "zh" ? "批量复制目前支持 Windows" : "Copying multiple files currently requires Windows");
					return;
				}
				copy.disabled = false;
				copy.setAttribute("tooltiptext", this._locale === "zh"
					? "复制本地附件，选中的笔记会保存为 Markdown 文件"
					: "Copy local attachments and export selected notes as Markdown files");
			} catch (e) {
				this.log("attachment clipboard availability: " + (e.message || e));
			}
		};
		copy.addEventListener("command", async () => {
			if (copy.disabled || state.busy || !state.items.length) return;
			const items = [...state.items];
			state.busy = true;
			copy.disabled = true;
			parent.hidePopup();
			let count;
			try {
				count = await this._copyAttachmentFiles(items);
			} catch (e) {
				this.showAlert("DeepRead", (e && e.message) || String(e));
				return;
			} finally {
				state.busy = false;
			}
			try {
				const notice = new Zotero.ProgressWindow({ window });
				notice.changeHeadline(this._locale === "zh" ? `已复制 ${count} 个文件` : `${count} file(s) copied`);
				notice.show();
				notice.startCloseTimer(1800);
			} catch (e) { this.log("attachment clipboard notice: " + (e.message || e)); }
		}, true);
		parent.addEventListener("popupshowing", state.refresh);
		if (!this._attachmentMenus) this._attachmentMenus = new WeakMap();
		this._attachmentMenus.set(window, state);
	},

	_removeAttachmentMenu(window) {
		const state = this._attachmentMenus?.get(window);
		if (!state) return;
		++state.generation;
		state.parent.removeEventListener("popupshowing", state.refresh);
		state.el.remove();
		this._attachmentMenus.delete(window);
	},

	async _attachmentClipboardFile(item) {
		if (!item || item.deleted || !item.isFileAttachment?.()) return null;
		const path = await item.getFilePathAsync();
		if (!path) return null;
		const file = Zotero.File.pathToFile(path);
		return file.exists() && file.isFile() ? file : null;
	},

	async _collectAttachmentClipboardFiles(items) {
		const attachments = new Map();
		for (const item of items) {
			if (!item || item.deleted) continue;
			try {
				if (item.isFileAttachment?.() || item.isNote?.()) attachments.set(item.id, item);
				else if (item.isRegularItem?.()) for (const id of item.getAttachments()) {
					if (!attachments.has(id)) attachments.set(id, null);
				}
			} catch (e) { this.log("attachment clipboard selection: " + (e.message || e)); }
		}
		// Bound parallel disk access and isolate each child, including lookup failures.
		const files = new Map();
		const entries = [...attachments];
		const batchSize = 16;
		for (let i = 0; i < entries.length; i += batchSize) {
			const results = await Promise.allSettled(entries.slice(i, i + batchSize).map(async ([id, item]) => {
				if (!item?.isNote?.()) return this._attachmentClipboardFile(item || await Zotero.Items.getAsync(id));
				await item.loadDataType("note");
				if (item.deleted || !item.getNote().replace(/<[^>]*>|&nbsp;/gi, "").trim()) return null;
				return { note: item };
			}));
			for (const result of results) {
				if (result.status === "rejected") {
					this.log("attachment clipboard skipped file: " + result.reason);
					continue;
				}
				const file = result.value;
				if (!file) continue;
				const key = file.note || (Zotero.isWin ? file.path.toLowerCase() : file.path);
				if (!files.has(key)) files.set(key, file);
			}
		}
		return [...files.values()];
	},

	async _noteClipboardFile(note) {
		// Use Zotero's own Markdown exporter, including edits to the visible note.
		// Strip the legacy duplicate appendix and its instructions from the export only.
		const html = note.getNote();
		let source = note;
		if (html.includes('data-deepread="md"')) {
			source = new Zotero.Item("note");
			source.libraryID = note.libraryID;
			source.setNote(html
				.replace(/<hr\s*\/?>\s*<details\b[^>]*data-deepread="md"[^>]*>[\s\S]*?<\/details>/i, "")
				.replace(/<p><em>[^<]*Markdown[^<]*<\/em><\/p>\s*<hr\s*\/?>/i, ""));
		}
		await Zotero.Translators.init();
		const exportNote = new Zotero.Translate.Export();
		exportNote.setItems([source]);
		exportNote.setTranslator(Zotero.Translators.TRANSLATOR_ID_NOTE_MARKDOWN);
		exportNote.setDisplayOptions({ includeAppLinks: false });
		await exportNote.translate();
		const text = exportNote.string?.trim();
		if (!text || note.deleted) return null;
		const file = Zotero.getTempDirectory();
		let name = Zotero.File.getValidFileName(note.getNoteTitle() || "Note").replace(/\.md$/i, "");
		if (!name || /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(name)) name = "Note " + name;
		file.append(Zotero.File.truncateFileName(name + ".md", 120));
		file.createUnique(Components.interfaces.nsIFile.NORMAL_FILE_TYPE, 0o600);
		await IOUtils.writeUTF8(file.path, text + "\n");
		return file;
	},

	async _copyAttachmentFiles(items) {
		// Resolve again at command time. Opening the menu never writes a temporary file.
		const files = [];
		let exportFailed = false;
		for (const entry of await this._collectAttachmentClipboardFiles(items)) {
			if (!entry.note) files.push(entry);
			else {
				try {
					const file = await this._noteClipboardFile(entry.note);
					if (file) files.push(file);
				} catch (e) {
					exportFailed = true;
					this.log("note clipboard export: " + e.message);
				}
			}
		}
		if (!files.length && exportFailed) throw new Error(this._locale === "zh"
			? "笔记导出失败，请检查 Zotero 的 Markdown 导出器。" : "Could not export the note. Check Zotero’s Markdown translator.");
		if (!files.length) throw new Error(this._locale === "zh"
			? "所选内容中没有可复制的笔记或本地文件。"
			: "No notes or local files are available in the selection.");
		if (Zotero.isWin || files.length > 1) {
			await this._copyWindowsAttachmentFiles(files);
			return files.length;
		}
		const { classes: Cc, interfaces: Ci } = Components;
		const transferable = Cc["@mozilla.org/widget/transferable;1"].createInstance(Ci.nsITransferable);
		transferable.init(null);
		const flavor = "application/x-moz-file";
		transferable.addDataFlavor(flavor);
		transferable.setTransferData(flavor, files[0]);
		const clipboard = Cc["@mozilla.org/widget/clipboard;1"].getService(Ci.nsIClipboard);
		clipboard.setData(transferable, null, Ci.nsIClipboard.kGlobalClipboard);
		return 1;
	},

	async _copyWindowsAttachmentFiles(files) {
		if (!Zotero.isWin) throw new Error(this._locale === "zh"
			? "批量复制目前支持 Windows。" : "Copying multiple files currently requires Windows.");
		// Write one native CF_HDROP block for the whole batch. Windows owns the
		// allocated block after SetClipboardData succeeds; no helper process is needed.
		const { ctypes } = ChromeUtils.importESModule("resource://gre/modules/ctypes.sys.mjs");
		const user = ctypes.open("user32.dll");
		let kernel, owner, memory, opened = false, transferred = false;
		let close, free;
		const fail = () => new Error(this._locale === "zh"
			? "无法复制文件，剪贴板可能正被占用，请稍后重试。"
			: "Could not copy files. The clipboard may be busy; please try again.");
		try {
			kernel = ctypes.open("kernel32.dll");
			const abi = ctypes.winapi_abi, ptr = ctypes.voidptr_t, uint = ctypes.uint32_t, int = ctypes.int32_t;
			const open = user.declare("OpenClipboard", abi, int, ptr);
			close = user.declare("CloseClipboard", abi, int);
			const empty = user.declare("EmptyClipboard", abi, int);
			const set = user.declare("SetClipboardData", abi, ptr, uint, ptr);
			const alloc = kernel.declare("GlobalAlloc", abi, ptr, uint, ctypes.size_t);
			const lock = kernel.declare("GlobalLock", abi, ptr, ptr);
			const unlock = kernel.declare("GlobalUnlock", abi, int, ptr);
			free = kernel.declare("GlobalFree", abi, ptr, ptr);
			const names = files.map(file => file.path).join("\0") + "\0\0";
			const units = 10 + names.length; // 20-byte DROPFILES header, followed by UTF-16 paths
			memory = alloc(0x42, units * 2); // GMEM_MOVEABLE | GMEM_ZEROINIT
			if (memory.isNull()) throw fail();
			const address = lock(memory);
			if (address.isNull()) throw fail();
			try {
				const buffer = ctypes.cast(address, ctypes.uint16_t.array(units).ptr).contents;
				buffer[0] = 20; // pFiles
				buffer[8] = 1; // fWide
				for (let i = 0; i < names.length; i++) buffer[10 + i] = names.charCodeAt(i);
			} finally { unlock(memory); }
			const handle = Zotero.getMainWindow().docShell.treeOwner
				.QueryInterface(Components.interfaces.nsIInterfaceRequestor)
				.getInterface(Components.interfaces.nsIBaseWindow).nativeHandle;
			owner = ptr(ctypes.UInt64(handle));
			if (owner.isNull()) throw fail();
			for (let attempt = 0; attempt < 10; attempt++) {
				if (open(owner)) { opened = true; break; }
				await Zotero.Promise.delay(50);
			}
			if (!opened || !empty()) throw fail();
			if (set(15, memory).isNull()) throw fail(); // CF_HDROP
			transferred = true;
		} finally {
			if (opened) close();
			if (memory && !memory.isNull() && !transferred) free(memory);
			kernel?.close();
			user.close();
		}
	},

	/**
	 * Zotero 多选时会隐藏所有自定义 ItemPane section（只留 info）。
	 * 这里在「已选择 N 个条目」空白区注入 DeepRead 整理入口。
	 */
	_installMultiSelectPane(window) {
		if (!window || !window.document) return;
		if (!this._multiSelectByWin) this._multiSelectByWin = new WeakMap();
		if (this._multiSelectByWin.has(window)) {
			this._refreshMultiSelectPane(window);
			return;
		}

		const state = {
			observers: [],
			onSelect: null,
			selectSource: null,
			_raf: 0,
			timer: 0
		};

		const refresh = () => {
			try { this._refreshMultiSelectPane(window); } catch (e) {
				this.log("_refreshMultiSelectPane: " + (e.message || e));
			}
		};

		const doc = window.document;
		const roots = [
			doc.getElementById("zotero-item-pane"),
			doc.querySelector("item-pane"),
			doc.getElementById("zotero-item-pane-content"),
			doc.getElementById("zotero-item-message"),
			doc.getElementById("batch-edit-prompt")
		].filter(Boolean);

		for (const root of roots) {
			const mo = new window.MutationObserver(() => {
				if (state._raf) return;
				state._raf = window.requestAnimationFrame(() => {
					state._raf = 0;
					refresh();
				});
			});
			mo.observe(root, {
				attributes: true,
				attributeFilter: ["view-type", "hidden", "selectedIndex", "class"],
				childList: true,
				subtree: true
			});
			state.observers.push(mo);
		}

		const refreshSelection = (collectionOnly = false) => {
			const host = doc.getElementById("deepread-sidebar-host");
			if (host && this.SidebarChat) this.SidebarChat.refreshSelection(host.querySelector("iframe"), collectionOnly);
		};
		const onSelect = () => {
			refreshSelection();
			refresh();
		};
		state.onSelect = onSelect;
		// The item tree may appear after startup or be replaced on a library switch.
		const syncSelection = () => {
			let source;
			try { source = this._getPane(window)?.itemsView?.onSelect; }
			catch { /* Poll until the item tree is available. */ }
			const unchanged = source && source === state.selectSource;
			if (!unchanged) {
				try { state.selectSource?.removeListener(onSelect); } catch { /* old tree gone */ }
				state.selectSource = null;
				try {
					if (typeof source?.addListener === "function") {
						source.addListener(onSelect);
						state.selectSource = source;
					}
				} catch { /* Retry on the next tick. */ }
			}
			refreshSelection(!!unchanged);
			refresh();
		};

		state.timer = window.setInterval(syncSelection, 800);
		this._multiSelectByWin.set(window, state);
		syncSelection();
	},

	_selectedTopItems(pane) {
		try {
			const tops = new Map();
			for (const item of this._selectedItems(pane) || []) {
				const top = this._getTopLevelItem(item);
				if (top?.id && top.isRegularItem?.()) tops.set(top.id, top);
			}
			return [...tops.values()];
		} catch { return []; }
	},

	_findMultiSelectHost(doc) {
		const batch = doc.getElementById("batch-edit-prompt");
		if (batch && !batch.hidden && batch.clientHeight > 0) return batch;

		const msg = doc.getElementById("zotero-item-message");
		if (msg && !msg.hidden && msg.clientHeight > 0) return msg;

		const pane = doc.getElementById("zotero-item-pane") || doc.querySelector("item-pane");
		if (pane) {
			const viewType = pane.getAttribute && pane.getAttribute("view-type");
			if (viewType === "message" || viewType === "batch-edit-prompt") return pane;
		}

		const deck = doc.getElementById("zotero-item-pane-content");
		if (deck) return deck;
		return null;
	},

	_refreshMultiSelectPane(window) {
		if (!window || !window.document) return;
		const doc = window.document;
		const n = this._selectedTopItems(this._getPane(window)).length;
		const existing = doc.getElementById("deepread-multiselect-panel");

		if (n < 2) {
			if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
			return;
		}

		const host = this._findMultiSelectHost(doc);
		if (!host) {
			if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
			return;
		}

		// 已在正确宿主且数量未变：避免 MutationObserver 循环重绘
		if (existing && existing.parentNode === host && Number(existing.getAttribute("data-n")) === n) {
			return;
		}

		const zh = this._locale === "zh";
		let panel = existing;
		if (!panel || panel.parentNode !== host) {
			if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
			panel = doc.createElement("div");
			panel.id = "deepread-multiselect-panel";
			host.appendChild(panel);
		}

		panel.setAttribute("data-n", String(n));
		panel.style.cssText = [
			"display:flex",
			"flex-direction:column",
			"align-items:center",
			"justify-content:center",
			"gap:10px",
			"padding:20px 16px",
			"margin:12px auto",
			"max-width:360px",
			"box-sizing:border-box",
			"font-family:system-ui,-apple-system,sans-serif",
			"text-align:center",
			"color:#333",
			"background:linear-gradient(180deg,#fff8f6 0%,#ffffff 70%)",
			"border:1px solid #f0d0c8",
			"border-radius:10px",
			"box-shadow:0 1px 4px rgba(0,0,0,.06)"
		].join(";");

		const countLabel = zh
			? `已选 ${n} 个顶层条目`
			: `${n} top-level item(s) selected`;
		const hint = zh
			? "多选时 Zotero 会隐藏插件侧栏。请用下方入口做条目整理（改名/官方标题），阅读对话请改回单选。"
			: "Zotero hides plugin panes on multi-select. Use Organize below; switch to a single item for reading chat.";
		const btnLabel = zh ? "打开 DeepRead 条目整理…" : "Open DeepRead Organize…";

		panel.innerHTML = `
			<div style="font-size:15px;font-weight:700;color:#c0392b;">DeepRead</div>
			<div style="font-size:12px;color:#555;">${countLabel}</div>
			<div style="font-size:11px;line-height:1.45;color:#777;">${hint}</div>
			<button type="button" data-act="organize" style="
				margin-top:4px;padding:8px 14px;border:none;border-radius:6px;
				background:#c0392b;color:#fff;font-size:12px;font-weight:600;cursor:pointer;
			">${btnLabel}</button>
		`;

				const btn = panel.querySelector("[data-act='organize']");
		if (btn) {
			btn.addEventListener("click", () => {
				try {
					if (!this.OrganizeDialog || typeof this.OrganizeDialog.open !== "function") {
						this.showAlert("DeepRead", this._locale === "zh"
							? "整理入口未加载。请重新启用插件或重启 Zotero。"
							: "Organize entry missing. Re-enable plugin or restart Zotero.");
						return;
					}
					Promise.resolve(this.OrganizeDialog.open({ standalone: true })).catch(err => {
						this.showAlert("DeepRead", (err && err.message) || String(err));
					});
				} catch (e) {
					this.showAlert("DeepRead", (e && e.message) || String(e));
				}
			});
		}
	},

	addToAllWindows() {
		var windows = Zotero.getMainWindows();
		for (let win of windows) {
			if (!this._getPane(win)) continue;
			this.addToWindow(win);
		}
	},

	removeFromWindow(window) {
		try {
			if (!window || !window.document) return;
			this._removeAttachmentMenu(window);
			["deepread-menuitem-organize", "deepread-tools-organize", "deepread-tools-organize-dialog", "deepread-tools-sidebar"].forEach(id => {
				const el = window.document.getElementById(id);
				if (el && el.parentNode) el.parentNode.removeChild(el);
			});
			const overlay = window.document.getElementById("deepread-organize-overlay");
			if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
			try {
				if (this.OrganizeDialog && typeof this.OrganizeDialog.close === "function") {
					this.OrganizeDialog.close();
				}
			} catch (e) { /* ignore */ }
			try {
				if (this.Sidebar && typeof this.Sidebar.uninstall === "function") {
					this.Sidebar.uninstall(window);
				}
			} catch (e) { /* ignore */ }
			const multi = window.document.getElementById("deepread-multiselect-panel");
			if (multi && multi.parentNode) multi.parentNode.removeChild(multi);

			const state = this._multiSelectByWin && this._multiSelectByWin.get(window);
			if (state) {
				(state.observers || []).forEach(mo => { try { mo.disconnect(); } catch (e) { /* ignore */ } });
				if (state.timer) window.clearInterval(state.timer);
				if (state._raf) window.cancelAnimationFrame(state._raf);
				try { state.selectSource?.removeListener(state.onSelect); } catch { /* tree gone */ }
				this._multiSelectByWin.delete(window);
			}
		} catch (e) { /* ignore */ }
	},

	removeFromAllWindows() {
		var windows = Zotero.getMainWindows();
		for (let win of windows) {
			this.removeFromWindow(win);
		}
	},

	/**
	 * 刷新配置状态展示区 + 对话底部模型下拉
	 */
	async _refreshConfigStatus(doc) {
		if (!doc) return;

		try {
			const config = await this.loadConfig();

			doc.querySelectorAll(".deepread-chat-model-select-cls").forEach(sel => {
				this._fillModelPicker(sel, config.provider, config.model);
			});

			const statusDivs = doc.querySelectorAll(".deepread-config-status-cls");
			if (statusDivs.length === 0) return;

			const keyOk = !!config.apiKey;
			const keyText = keyOk
				? (this._locale === "zh" ? "已配置" : "configured")
				: (this._locale === "zh" ? "未配置（请到系统设置填写）" : "missing (open settings)");
			const html = `
				<div style="margin:2px 0;"><b>${this._locale === "zh" ? "服务商：" : "Provider:"}</b> ${this._escapeHTML(config.provider)}</div>
				<div style="margin:2px 0;"><b>${this._locale === "zh" ? "模型：" : "Model:"}</b> ${this._escapeHTML(config.model)}</div>
				<div style="margin:2px 0;"><b>API Key:</b> ${keyOk ? "✓ " : "✗ "}${this._escapeHTML(keyText)}</div>
				<div style="margin:2px 0;"><b>${this._locale === "zh" ? "采样温度：" : "Temperature:"}</b> ${this._escapeHTML(String(config.temperature))}</div>
				<div style="margin:2px 0;"><b>${this._locale === "zh" ? "最大 Token 数：" : "Max tokens:"}</b> ${this._escapeHTML(String(config.maxTokens))}</div>
			`;
			statusDivs.forEach(div => { div.innerHTML = html; });
		} catch (e) {
			doc.querySelectorAll(".deepread-config-status-cls").forEach(div => {
				div.textContent = (this._locale === "zh" ? "加载配置失败：" : "Error loading settings: ") + e.message;
			});
		}
	}
};

