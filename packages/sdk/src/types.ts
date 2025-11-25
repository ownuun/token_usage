/**
 * AI service provider types
 */
export type Provider = 'OPENAI' | 'CLAUDE' | 'GEMINI';

/**
 * Configuration for LifeToken SDK client
 */
export interface LifeTokenConfig {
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
export interface TrackingOptions {
  /** Project tag for this specific request */
  projectTag?: string;

  /** Custom tags for this specific request */
  customTags?: string[];
}

/**
 * Metadata sent to LifeToken server for tracking
 */
export interface RequestMetadata {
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
export interface TrackingResponse {
  success: boolean;
  requestId?: string;
  error?: string;
}
