/**
 * OpenAIProvider - OpenAI Chat Completions and stateless Responses tool turns
 */
var OpenAIProvider = class OpenAIProvider extends BaseAIProvider {
  constructor(config = {}) {
    super(config);
    this.supportsToolImages = true;
    // Keep encrypted continuation items out of the serialized Zotero conversation.
    this._responseItems = new WeakMap();
    this.baseURL = (config.baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
    this.rateLimiter = this.createRateLimiter(60, 60000);
  }

  _headers() {
    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${this.config.apiKey}`
    };
  }

  _filePartsFromPdfData(pdfData) {
    const parts = [];
    if (!pdfData) return parts;
    const files = (pdfData.files && pdfData.files.length)
      ? pdfData.files
      : (pdfData.base64 ? [{ base64: pdfData.base64, mimeType: pdfData.mimeType || "application/pdf" }] : []);

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f || !f.base64) continue;
      const mime = f.mimeType || "application/pdf";
      // Chat Completions 官方文件输入目前以 PDF 为主
      if (mime !== "application/pdf" && !String(mime).includes("pdf")) {
        continue;
      }
      const filename = f.filename || `document-${i + 1}.pdf`;
      parts.push({
        type: "file",
        file: {
          filename,
          file_data: `data:application/pdf;base64,${f.base64}`
        }
      });
    }
    return parts;
  }

  _toMessages(history, pdfData) {
    const firstUserIndex = history.findIndex(msg => msg.role === "user");
    const fileParts = this._filePartsFromPdfData(pdfData);

    return history.map((msg, index) => {
      if (msg.role === "tool") {
        return {
          role: "tool",
          tool_call_id: msg.toolCallId || "call",
          content: msg.content || ""
        };
      }
      if (msg.role === "assistant" && msg.toolCalls && msg.toolCalls.length) {
        return {
          role: "assistant",
          content: msg.content || null,
          tool_calls: msg.toolCalls.map(c => ({
            id: c.id,
            type: "function",
            function: {
              name: c.name,
              arguments: typeof c.arguments === "string" ? c.arguments : JSON.stringify(c.arguments || {})
            }
          }))
        };
      }
      const role = msg.role === "assistant" ? "assistant" : (msg.role === "system" ? "system" : "user");
      const media = role === "user" && index === firstUserIndex ? [...fileParts] : [];
      for (const image of this._toolImages(msg)) {
        media.push({ type: "image_url", image_url: { url: "data:" + image.mimeType + ";base64," + image.data } });
      }
      if (media.length) {
        return {
          role,
          content: [
            ...media,
            { type: "text", text: msg.content || "" }
          ]
        };
      }
      return { role, content: msg.content || "" };
    });
  }

  _responsePayload(payload, history, key) {
    const input = [];
    for (const [i, msg] of payload.messages.entries()) {
      if (msg.role === "tool") {
        input.push({ type: "function_call_output", call_id: msg.tool_call_id, output: msg.content });
      } else if (msg.tool_calls) {
        const saved = this._responseItems.get(history[i].toolCalls);
        if (saved?.key === key) {
          input.push(...saved.output);
          continue;
        }
        // Restored conversations have only public messages and calls.
        if (msg.content) input.push({ role: "assistant", content: msg.content });
        for (const call of msg.tool_calls) {
          input.push({ type: "function_call", call_id: call.id, name: call.function.name, arguments: call.function.arguments });
        }
      } else if (Array.isArray(msg.content)) {
        input.push({ role: msg.role, content: msg.content.map(part => {
          if (part.type === "image_url") return { type: "input_image", image_url: part.image_url.url, detail: "auto" };
          if (part.type === "file") return { type: "input_file", ...part.file };
          return { type: "input_text", text: part.text };
        }) });
      } else input.push(msg);
    }
    return {
      model: payload.model, input, store: false, max_output_tokens: payload.max_completion_tokens,
      tools: payload.tools?.map(t => ({ type: "function", ...t.function, strict: false }))
    };
  }

  _parseResponse(data, key) {
    if (data.error || (data.status && data.status !== "completed")) {
      throw new Error(data.error?.message || "OpenAI response " + data.status + " (" + (data.incomplete_details?.reason || "no result") + ")");
    }
    const output = data.output || [];
    const content = output.filter(item => item.type === "message")
      .flatMap(item => item.content || []).map(part => part.text || part.refusal || "").join("\n");
    const ids = new Set();
    const toolCalls = output.filter(item => item.type === "function_call").map(item => {
      if (typeof item.call_id !== "string" || !item.call_id || typeof item.name !== "string" || !item.name ||
          typeof item.arguments !== "string" || !item.arguments.trim() || ids.has(item.call_id) ||
          (item.status && item.status !== "completed")) {
        throw new Error("Invalid OpenAI function call");
      }
      ids.add(item.call_id);
      return { id: item.call_id, name: item.name, arguments: this._parseToolArgs(item.arguments) };
    });
    if (!content && !toolCalls.length) throw new Error("No response from OpenAI API");
    if (toolCalls.length) this._responseItems.set(toolCalls, { key, output });
    return { content, toolCalls, usage: {
      promptTokens: data.usage?.input_tokens || 0,
      completionTokens: data.usage?.output_tokens || 0,
      totalTokens: data.usage?.total_tokens || 0
    } };
  }

  async _toolRetry(response, mode) {
    if (response.status !== 400 || mode === "responses") return null;
    const text = await response.clone().text();
    let detail = text;
    try {
      const error = JSON.parse(text);
      detail = String(error?.error?.message || error?.message || error?.error || "");
    } catch { /* Some proxies send plain text. */ }
    const unsupported = /reasoning[_ ]effort/i.test(detail) && /does not support ['"`]?none\b|unsupported value.*['"`]none|none.{0,30}not supported/i.test(detail);
    const tools = /\btools?\b|function.call/i.test(detail);
    if (tools && /(?:requires?|only supported (?:in|on|with)) (?:the )?(?:\/v1\/responses|responses API)\b/i.test(detail)) return "responses";
    if (mode === "none") return unsupported ? "responses" : null;
    if (!tools) return null;
    if (!/reasoning/i.test(detail)) return null;
    const conflict = /conflict[s]? with (?:the )?default ['"`]?reasoning[_ ]effort/i.test(detail);
    const disable = /reasoning[_ ]effort.{0,40}(?:must be|(?:set |equal )?to|requires?|only supports?|=)\s*['"`]?none\b|disable reasoning|reasoning (?:must|has to) be disabled|tools? (?:are |is )?(?:not supported|unsupported).{0,80}(?:when|with) reasoning (?:is )?enabled/i.test(detail);
    if (unsupported || (!conflict && !disable)) return null;
    return "none";
  }

  async chat(history, config = {}, pdfData = null) {
    this.validateConfig();
    const mergedConfig = { ...this.config, ...config };
    const model = mergedConfig.model || "gpt-6.1-sol";
    const endpoint = this.baseURL;
    const headers = this._headers();
    const key = JSON.stringify([endpoint, model]);

    // 新模型（如 GPT-6.x）用 max_completion_tokens；温度不在设置里暴露，避免部分模型 400
    const payload = {
      model,
      messages: this._toMessages(history, pdfData),
      max_completion_tokens: mergedConfig.maxTokens || 4096
    };
    if (mergedConfig.tools && mergedConfig.tools.length) {
      payload.tools = mergedConfig.tools.map(t => ({
        type: "function",
        function: {
          name: t.name,
          description: String(t.description || "").slice(0, 1024),
          parameters: t.inputSchema || { type: "object", properties: {} }
        }
      }));
    }

    // The last summarization step may still contain calls but no longer offer tools.
    const withTools = payload.tools || payload.messages.some(m => m.tool_calls || m.role === "tool");
    let mode = "chat";
    if (withTools) {
      if (this._toolRoute?.key === key) mode = this._toolRoute.mode;
      else if (endpoint === "https://api.openai.com/v1" && /^gpt-6(?:[.-]|$)/i.test(model)) mode = "responses";
    }
    const send = () => this.rateLimiter(() => {
      const responses = mode === "responses";
      const body = responses ? this._responsePayload(payload, history, key)
        : mode === "none" ? { ...payload, reasoning_effort: "none" } : payload;
      return fetch(endpoint + (responses ? "/responses" : "/chat/completions"),
        { method: "POST", headers, body: JSON.stringify(body) });
    });
    // Retry only a rejected configuration, never an accepted generation or an executed tool.
    let response = await send();
    // Transitions only go forward: chat -> none -> responses, or chat -> responses.
    while (withTools && !response.ok) {
      const retry = await this._toolRetry(response, mode);
      if (!retry) break;
      mode = retry;
      response = await send();
    }
    if (!response.ok) await this.handleError(response);
    const data = await response.json();
    if (mode === "responses") {
      const result = this._parseResponse(data, key);
      this._toolRoute = { key, mode };
      return result;
    }
    const choice = data.choices?.[0];
    const message = choice?.message || {};
    const content = message.content || "";
    const toolCalls = (message.tool_calls || []).map((c, i) => ({
      id: c.id || ("call_" + Date.now() + "_" + i),
      name: c.function && c.function.name,
      arguments: this._parseToolArgs(c.function && c.function.arguments)
    })).filter(c => c.name);
    if (toolCalls.length && (["length", "content_filter"].includes(choice.finish_reason) ||
        new Set(toolCalls.map(c => c.id)).size !== toolCalls.length)) {
      throw new Error("Incomplete or duplicate OpenAI tool calls");
    }

    if (!content && !toolCalls.length) {
      throw new Error("No response from OpenAI API");
    }

    if (mode === "none") this._toolRoute = { key, mode };
    return {
      content: typeof content === "string" ? content : JSON.stringify(content),
      toolCalls,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0
      }
    };
  }

  async chatWithPDF(pdfData, prompt, config = {}) {
    return this.chat([{ role: "user", content: prompt }], config, pdfData);
  }

  async extractNumbers(pdfData, options = {}) {
    const prompt = `请从以下医学论文中提取结构化数据。

${options.tableType ? `重点关注 ${options.tableType} 类型的表格。` : ""}
${options.fields ? `需要提取的字段：${options.fields.join(", ")}` : ""}

请以 JSON 格式返回提取结果。`;

    if (pdfData && (pdfData.base64 || (pdfData.files && pdfData.files.length))) {
      return this.chatWithPDF(pdfData, prompt, { temperature: 0.3, maxTokens: 8192 });
    }
    return this.chat([{
      role: "user",
      content: `${prompt}\n\n文档内容：\n${pdfData && pdfData.text ? pdfData.text : ""}`
    }], { temperature: 0.3, maxTokens: 8192 });
  }

  async generateSummary(pdfData, options = {}) {
    const language = options.language || "zh";
    const length = options.length || "medium";
    const lengthMap = { short: "200-300 字", medium: "500-800 字", long: "1000-1500 字" };
    const prompt = `请为以下医学论文生成${language === "zh" ? "中文" : "英文"}摘要，长度约 ${lengthMap[length]}。

摘要应包含：研究背景和目的、研究方法、主要发现、结论和意义。`;

    if (pdfData && (pdfData.base64 || (pdfData.files && pdfData.files.length))) {
      return this.chatWithPDF(pdfData, prompt);
    }
    return this.chat([{
      role: "user",
      content: `${prompt}\n\n文档内容：\n${pdfData && pdfData.text ? pdfData.text : ""}`
    }]);
  }
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = OpenAIProvider;
}
