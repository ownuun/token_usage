import OpenAI from 'openai';
import { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import Anthropic from '@anthropic-ai/sdk';
import { MessageCreateParams } from '@anthropic-ai/sdk/resources/messages';
import * as _google_generative_ai from '@google/generative-ai';

/**
 * AI service provider types
 */
type Provider = 'OPENAI' | 'CLAUDE' | 'GEMINI';
/**
 * Configuration for LifeToken SDK client
 */
interface LifeTokenConfig {
    /** AI service API key (e.g., OpenAI, Anthropic, or Gemini API key) */
    apiKey: string;
    /** LifeToken tracking key for authenticating requests */
    trackingKey: string;
    /** LifeToken server URL (default: https://api.lifetoken.com) */
    serverUrl?: string;
    /** Optional project tag for grouping requests */
    projectTag?: string;
    /** Optional custom tags for categorization */
    customTags?: string[];
}
/**
 * Options for tracking individual requests
 * Can override defaults from LifeTokenConfig
 */
interface TrackingOptions {
    /** Project tag for this specific request */
    projectTag?: string;
    /** Custom tags for this specific request */
    customTags?: string[];
}
/**
 * Metadata sent to LifeToken server for tracking
 */
interface RequestMetadata {
    /** AI service provider */
    provider: Provider;
    /** Model name (e.g., "gpt-4", "claude-3-opus", "gemini-pro") */
    model: string;
    /** Full prompt text (will be encrypted on server) */
    promptText: string;
    /** Full response text (will be encrypted on server) */
    responseText: string;
    /** Number of tokens in prompt */
    promptTokens: number;
    /** Number of tokens in completion/response */
    completionTokens: number;
    /** Total tokens used */
    totalTokens: number;
    /** Estimated cost in USD */
    estimatedCost: number;
    /** Optional project tag */
    projectTag?: string;
    /** Optional custom tags */
    customTags?: string[];
    /** Source of the request (always "sdk" for SDK usage) */
    source: 'sdk';
    /** ISO timestamp of when the request was made */
    timestamp: string;
}
/**
 * Response from LifeToken server
 */
interface TrackingResponse {
    success: boolean;
    requestId?: string;
    error?: string;
}

/**
 * LifeToken-wrapped OpenAI client
 * Automatically tracks all chat completion requests
 */
declare class LifeTokenOpenAI {
    private client;
    private lifeTokenClient;
    private defaultProjectTag?;
    private defaultCustomTags?;
    constructor(config: LifeTokenConfig);
    /**
     * Chat completions API with tracking
     */
    get chat(): {
        completions: {
            create: (params: ChatCompletionCreateParamsNonStreaming & {
                _tracking?: TrackingOptions;
            }) => Promise<OpenAI.Chat.Completions.ChatCompletion & {
                _request_id?: string | null;
            }>;
        };
    };
    /**
     * Track request to LifeToken server
     */
    private trackRequest;
}

/**
 * LifeToken-wrapped Anthropic client
 * Automatically tracks all message creation requests
 */
declare class LifeTokenAnthropic {
    private client;
    private lifeTokenClient;
    private defaultProjectTag?;
    private defaultCustomTags?;
    constructor(config: LifeTokenConfig);
    /**
     * Messages API with tracking
     */
    get messages(): {
        create: (params: MessageCreateParams & {
            _tracking?: TrackingOptions;
        }) => Promise<Anthropic.Message>;
    };
    /**
     * Track request to LifeToken server
     */
    private trackRequest;
}

/**
 * LifeToken-wrapped Gemini client
 * Automatically tracks all content generation requests
 */
declare class LifeTokenGemini {
    private genAI;
    private lifeTokenClient;
    private defaultProjectTag?;
    private defaultCustomTags?;
    private modelName;
    constructor(config: LifeTokenConfig, modelName?: string);
    /**
     * Get a generative model with tracking
     */
    getGenerativeModel(config?: {
        model?: string;
    }): _google_generative_ai.GenerativeModel;
    /**
     * Track request to LifeToken server
     */
    private trackRequest;
}

/**
 * LifeToken API client for sending tracking data
 */
declare class LifeTokenClient {
    private serverUrl;
    private trackingKey;
    private timeout;
    constructor(serverUrl: string, trackingKey: string, timeout?: number);
    /**
     * Send request metadata to LifeToken server
     * This is a fire-and-forget operation that logs errors but doesn't throw
     */
    sendRequest(metadata: RequestMetadata): Promise<void>;
    /**
     * Send request metadata asynchronously without blocking
     * Returns immediately, tracking happens in background
     */
    sendRequestAsync(metadata: RequestMetadata): void;
}

export { LifeTokenAnthropic, LifeTokenClient, type LifeTokenConfig, LifeTokenGemini, LifeTokenOpenAI, type Provider, type RequestMetadata, type TrackingOptions, type TrackingResponse };
