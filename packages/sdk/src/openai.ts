import OpenAI from 'openai';
import type { ChatCompletionCreateParamsNonStreaming } from 'openai/resources/chat/completions';
import { LifeTokenClient } from './client';
import type { LifeTokenConfig, TrackingOptions, RequestMetadata } from './types';

/**
 * Cost per 1M tokens for various OpenAI models (as of 2025)
 * These are approximate values and should be updated regularly
 */
const OPENAI_COSTS: Record<string, { prompt: number; completion: number }> = {
  'gpt-4': { prompt: 30, completion: 60 },
  'gpt-4-turbo': { prompt: 10, completion: 30 },
  'gpt-4o': { prompt: 5, completion: 15 },
  'gpt-3.5-turbo': { prompt: 0.5, completion: 1.5 },
  'gpt-3.5-turbo-16k': { prompt: 3, completion: 4 },
};

/**
 * Estimate cost for OpenAI request
 */
function estimateCost(model: string, promptTokens: number, completionTokens: number): number {
  const costs = OPENAI_COSTS[model] || OPENAI_COSTS['gpt-4']; // Default to GPT-4 if unknown
  const promptCost = (promptTokens / 1_000_000) * costs.prompt;
  const completionCost = (completionTokens / 1_000_000) * costs.completion;
  return promptCost + completionCost;
}

/**
 * Convert OpenAI messages to a single prompt text
 */
function messagesToPromptText(
  messages: ChatCompletionCreateParamsNonStreaming['messages']
): string {
  return messages
    .map((msg) => {
      if (typeof msg.content === 'string') {
        return `[${msg.role}]: ${msg.content}`;
      }
      // Handle array content (images, etc.)
      return `[${msg.role}]: [complex content]`;
    })
    .join('\n\n');
}

/**
 * LifeToken-wrapped OpenAI client
 * Automatically tracks all chat completion requests
 */
export class LifeTokenOpenAI {
  private client: OpenAI;
  private lifeTokenClient: LifeTokenClient;
  private defaultProjectTag?: string;
  private defaultCustomTags?: string[];

  constructor(config: LifeTokenConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
    });

    const serverUrl = config.serverUrl || 'https://api.lifetoken.com';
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
        create: async (
          params: ChatCompletionCreateParamsNonStreaming & { _tracking?: TrackingOptions }
        ) => {
          // Extract and remove tracking options from params
          const { _tracking, ...cleanParams } = params as any;
          const trackingOptions = _tracking || {};

          // Call original OpenAI API
          const response = await this.client.chat.completions.create(cleanParams);

          // Send tracking data asynchronously (fire-and-forget)
          this.trackRequest(cleanParams, response, trackingOptions);

          return response;
        },
      },
    };
  }

  /**
   * Track request to LifeToken server
   */
  private trackRequest(
    params: ChatCompletionCreateParamsNonStreaming,
    response: OpenAI.Chat.Completions.ChatCompletion,
    options: TrackingOptions
  ): void {
    try {
      const promptText = messagesToPromptText(params.messages);
      const responseText = response.choices.map((c) => c.message.content || '').join('\n');

      const promptTokens = response.usage?.prompt_tokens || 0;
      const completionTokens = response.usage?.completion_tokens || 0;
      const totalTokens = response.usage?.total_tokens || promptTokens + completionTokens;

      const estimatedCost = estimateCost(params.model, promptTokens, completionTokens);

      const metadata: RequestMetadata = {
        provider: 'OPENAI',
        model: params.model,
        promptText,
        responseText,
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedCost,
        projectTag: options.projectTag || this.defaultProjectTag,
        customTags: options.customTags || this.defaultCustomTags,
        source: 'sdk',
        timestamp: new Date().toISOString(),
      };

      this.lifeTokenClient.sendRequestAsync(metadata);
    } catch (error) {
      // Log error but don't throw - tracking failures shouldn't break the app
      console.warn('Failed to prepare tracking data:', error);
    }
  }
}
