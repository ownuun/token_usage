"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  LifeTokenAnthropic: () => LifeTokenAnthropic,
  LifeTokenClient: () => LifeTokenClient,
  LifeTokenGemini: () => LifeTokenGemini,
  LifeTokenOpenAI: () => LifeTokenOpenAI
});
module.exports = __toCommonJS(index_exports);

// src/openai.ts
var import_openai = __toESM(require("openai"));

// src/client.ts
var LifeTokenClient = class {
  constructor(serverUrl, trackingKey, timeout = 5e3) {
    this.serverUrl = serverUrl;
    this.trackingKey = trackingKey;
    this.timeout = timeout;
  }
  /**
   * Send request metadata to LifeToken server
   * This is a fire-and-forget operation that logs errors but doesn't throw
   */
  async sendRequest(metadata) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      const response = await fetch(`${this.serverUrl}/api/requests`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.trackingKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(metadata),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        console.warn(
          `LifeToken tracking failed: ${response.status} ${response.statusText}`,
          errorData
        );
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === "AbortError") {
          console.warn(`LifeToken tracking timed out after ${this.timeout}ms`);
        } else {
          console.warn("LifeToken tracking error:", error.message);
        }
      } else {
        console.warn("LifeToken tracking error:", error);
      }
    }
  }
  /**
   * Send request metadata asynchronously without blocking
   * Returns immediately, tracking happens in background
   */
  sendRequestAsync(metadata) {
    this.sendRequest(metadata).catch(() => {
    });
  }
};

// src/openai.ts
var OPENAI_COSTS = {
  "gpt-4": { prompt: 30, completion: 60 },
  "gpt-4-turbo": { prompt: 10, completion: 30 },
  "gpt-4o": { prompt: 5, completion: 15 },
  "gpt-3.5-turbo": { prompt: 0.5, completion: 1.5 },
  "gpt-3.5-turbo-16k": { prompt: 3, completion: 4 }
};
function estimateCost(model, promptTokens, completionTokens) {
  const costs = OPENAI_COSTS[model] || OPENAI_COSTS["gpt-4"];
  const promptCost = promptTokens / 1e6 * costs.prompt;
  const completionCost = completionTokens / 1e6 * costs.completion;
  return promptCost + completionCost;
}
function messagesToPromptText(messages) {
  return messages.map((msg) => {
    if (typeof msg.content === "string") {
      return `[${msg.role}]: ${msg.content}`;
    }
    return `[${msg.role}]: [complex content]`;
  }).join("\n\n");
}
var LifeTokenOpenAI = class {
  constructor(config) {
    this.client = new import_openai.default({
      apiKey: config.apiKey
    });
    const serverUrl = config.serverUrl || "https://api.lifetoken.com";
    this.lifeTokenClient = new LifeTokenClient(serverUrl, config.trackingKey);
    this.defaultProjectTag = config.projectTag;
    this.defaultCustomTags = config.customTags;
  }
  /**
   * Chat completions API with tracking
   */
  get chat() {
    return {
      completions: {
        create: async (params) => {
          const { _tracking, ...cleanParams } = params;
          const trackingOptions = _tracking || {};
          const response = await this.client.chat.completions.create(cleanParams);
          this.trackRequest(cleanParams, response, trackingOptions);
          return response;
        }
      }
    };
  }
  /**
   * Track request to LifeToken server
   */
  trackRequest(params, response, options) {
    try {
      const promptText = messagesToPromptText(params.messages);
      const responseText = response.choices.map((c) => c.message.content || "").join("\n");
      const promptTokens = response.usage?.prompt_tokens || 0;
      const completionTokens = response.usage?.completion_tokens || 0;
      const totalTokens = response.usage?.total_tokens || promptTokens + completionTokens;
      const estimatedCost = estimateCost(params.model, promptTokens, completionTokens);
      const metadata = {
        provider: "OPENAI",
        model: params.model,
        promptText,
        responseText,
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedCost,
        projectTag: options.projectTag || this.defaultProjectTag,
        customTags: options.customTags || this.defaultCustomTags,
        source: "sdk",
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.lifeTokenClient.sendRequestAsync(metadata);
    } catch (error) {
      console.warn("Failed to prepare tracking data:", error);
    }
  }
};

// src/anthropic.ts
var import_sdk = __toESM(require("@anthropic-ai/sdk"));
var ANTHROPIC_COSTS = {
  "claude-3-opus-20240229": { prompt: 15, completion: 75 },
  "claude-3-sonnet-20240229": { prompt: 3, completion: 15 },
  "claude-3-haiku-20240307": { prompt: 0.25, completion: 1.25 },
  "claude-3-5-sonnet-20241022": { prompt: 3, completion: 15 },
  "claude-3-5-haiku-20241022": { prompt: 1, completion: 5 }
};
function estimateCost2(model, promptTokens, completionTokens) {
  const costs = ANTHROPIC_COSTS[model] || ANTHROPIC_COSTS["claude-3-sonnet-20240229"];
  const promptCost = promptTokens / 1e6 * costs.prompt;
  const completionCost = completionTokens / 1e6 * costs.completion;
  return promptCost + completionCost;
}
function messagesToPromptText2(messages) {
  return messages.map((msg) => {
    if (typeof msg.content === "string") {
      return `[${msg.role}]: ${msg.content}`;
    }
    if (Array.isArray(msg.content)) {
      const textContent = msg.content.filter((block) => block.type === "text").map((block) => block.type === "text" ? block.text : "").join(" ");
      return `[${msg.role}]: ${textContent}`;
    }
    return `[${msg.role}]: [complex content]`;
  }).join("\n\n");
}
function extractResponseText(message) {
  return message.content.filter((block) => block.type === "text").map((block) => block.type === "text" ? block.text : "").join("\n");
}
var LifeTokenAnthropic = class {
  constructor(config) {
    this.client = new import_sdk.default({
      apiKey: config.apiKey
    });
    const serverUrl = config.serverUrl || "https://api.lifetoken.com";
    this.lifeTokenClient = new LifeTokenClient(serverUrl, config.trackingKey);
    this.defaultProjectTag = config.projectTag;
    this.defaultCustomTags = config.customTags;
  }
  /**
   * Messages API with tracking
   */
  get messages() {
    return {
      create: async (params) => {
        const { _tracking, ...cleanParams } = params;
        const trackingOptions = _tracking || {};
        const response = await this.client.messages.create(cleanParams);
        this.trackRequest(cleanParams, response, trackingOptions);
        return response;
      }
    };
  }
  /**
   * Track request to LifeToken server
   */
  trackRequest(params, response, options) {
    try {
      const promptText = messagesToPromptText2(params.messages);
      const responseText = extractResponseText(response);
      const promptTokens = response.usage.input_tokens;
      const completionTokens = response.usage.output_tokens;
      const totalTokens = promptTokens + completionTokens;
      const estimatedCost = estimateCost2(params.model, promptTokens, completionTokens);
      const metadata = {
        provider: "CLAUDE",
        model: params.model,
        promptText,
        responseText,
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedCost,
        projectTag: options.projectTag || this.defaultProjectTag,
        customTags: options.customTags || this.defaultCustomTags,
        source: "sdk",
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.lifeTokenClient.sendRequestAsync(metadata);
    } catch (error) {
      console.warn("Failed to prepare tracking data:", error);
    }
  }
};

// src/gemini.ts
var import_generative_ai = require("@google/generative-ai");
var GEMINI_COSTS = {
  "gemini-pro": { prompt: 0.5, completion: 1.5 },
  "gemini-1.5-pro": { prompt: 3.5, completion: 10.5 },
  "gemini-1.5-flash": { prompt: 0.35, completion: 1.05 },
  "gemini-ultra": { prompt: 10, completion: 30 }
};
function estimateCost3(model, promptTokens, completionTokens) {
  const costs = GEMINI_COSTS[model] || GEMINI_COSTS["gemini-pro"];
  const promptCost = promptTokens / 1e6 * costs.prompt;
  const completionCost = completionTokens / 1e6 * costs.completion;
  return promptCost + completionCost;
}
function requestToPromptText(request) {
  if (typeof request === "string") {
    return request;
  }
  if (Array.isArray(request.contents)) {
    return request.contents.map((content) => {
      if (typeof content === "string") {
        return content;
      }
      if (content.parts) {
        return content.parts.map((part) => {
          if ("text" in part) {
            return part.text;
          }
          return "[non-text content]";
        }).join(" ");
      }
      return "";
    }).join("\n\n");
  }
  return "[complex request]";
}
function extractResponseText2(result) {
  try {
    return result.response.text();
  } catch (error) {
    const candidates = result.response.candidates;
    if (!candidates || candidates.length === 0) {
      return "";
    }
    return candidates.map((candidate) => {
      if (!candidate.content || !candidate.content.parts) {
        return "";
      }
      return candidate.content.parts.map((part) => {
        if ("text" in part) {
          return part.text;
        }
        return "";
      }).join(" ");
    }).join("\n");
  }
}
var LifeTokenGemini = class {
  constructor(config, modelName = "gemini-pro") {
    this.genAI = new import_generative_ai.GoogleGenerativeAI(config.apiKey);
    this.modelName = modelName;
    const serverUrl = config.serverUrl || "https://api.lifetoken.com";
    this.lifeTokenClient = new LifeTokenClient(serverUrl, config.trackingKey);
    this.defaultProjectTag = config.projectTag;
    this.defaultCustomTags = config.customTags;
  }
  /**
   * Get a generative model with tracking
   */
  getGenerativeModel(config) {
    const modelName = config?.model || this.modelName;
    const model = this.genAI.getGenerativeModel({ model: modelName });
    const originalGenerateContent = model.generateContent.bind(model);
    model.generateContent = async (request) => {
      let trackingOptions = {};
      let cleanRequest = request;
      if (typeof request === "object" && "_tracking" in request) {
        trackingOptions = request._tracking || {};
        const { _tracking, ...rest } = request;
        cleanRequest = rest;
      }
      const result = await originalGenerateContent(cleanRequest);
      this.trackRequest(modelName, cleanRequest, result, trackingOptions);
      return result;
    };
    return model;
  }
  /**
   * Track request to LifeToken server
   */
  trackRequest(modelName, request, result, options) {
    try {
      const promptText = requestToPromptText(request);
      const responseText = extractResponseText2(result);
      const usageMetadata = result.response.usageMetadata;
      const promptTokens = usageMetadata?.promptTokenCount || 0;
      const completionTokens = usageMetadata?.candidatesTokenCount || 0;
      const totalTokens = usageMetadata?.totalTokenCount || promptTokens + completionTokens;
      const estimatedCost = estimateCost3(modelName, promptTokens, completionTokens);
      const metadata = {
        provider: "GEMINI",
        model: modelName,
        promptText,
        responseText,
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedCost,
        projectTag: options.projectTag || this.defaultProjectTag,
        customTags: options.customTags || this.defaultCustomTags,
        source: "sdk",
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.lifeTokenClient.sendRequestAsync(metadata);
    } catch (error) {
      console.warn("Failed to prepare tracking data:", error);
    }
  }
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  LifeTokenAnthropic,
  LifeTokenClient,
  LifeTokenGemini,
  LifeTokenOpenAI
});
