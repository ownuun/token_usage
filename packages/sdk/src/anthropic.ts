import Anthropic from '@anthropic-ai/sdk';
import type { MessageCreateParams } from '@anthropic-ai/sdk/resources/messages';
import { LifeTokenClient } from './client';
import type { LifeTokenConfig, TrackingOptions, RequestMetadata } from './types';

/**
 * Cost per 1M tokens for various Anthropic models (as of 2025)
 */
const ANTHROPIC_COSTS: Record<string, { prompt: number; completion: number }> = {
  'claude-3-opus-20240229': { prompt: 15, completion: 75 },
  'claude-3-sonnet-20240229': { prompt: 3, completion: 15 },
  'claude-3-haiku-20240307': { prompt: 0.25, completion: 1.25 },
  'claude-3-5-sonnet-20241022': { prompt: 3, completion: 15 },
  'claude-3-5-haiku-20241022': { prompt: 1, completion: 5 },
};

/**
 * Estimate cost for Anthropic request
 */
function estimateCost(model: string, promptTokens: number, completionTokens: number): number {
  const costs = ANTHROPIC_COSTS[model] || ANTHROPIC_COSTS['claude-3-sonnet-20240229']; // Default to Sonnet
  const promptCost = (promptTokens / 1_000_000) * costs.prompt;
  const completionCost = (completionTokens / 1_000_000) * costs.completion;
  return promptCost + completionCost;
}

/**
 * Convert Anthropic messages to a single prompt text
 */
function messagesToPromptText(messages: MessageCreateParams['messages']): string {
  return messages
    .map((msg) => {
      if (typeof msg.content === 'string') {
        return `[${msg.role}]: ${msg.content}`;
      }
      // Handle array content (images, etc.)
      if (Array.isArray(msg.content)) {
        const textContent = msg.content
          .filter((block) => block.type === 'text')
          .map((block) => (block.type === 'text' ? block.text : ''))
          .join(' ');
        return `[${msg.role}]: ${textContent}`;
      }
      return `[${msg.role}]: [complex content]`;
    })
    .join('\n\n');
}

/**
 * Extract response text from Anthropic message
 */
function extractResponseText(message: Anthropic.Message): string {
  return message.content
    .filter((block) => block.type === 'text')
    .map((block) => (block.type === 'text' ? block.text : ''))
    .join('\n');
}

/**
 * LifeToken-wrapped Anthropic client
 * Automatically tracks all message creation requests
 */
export class LifeTokenAnthropic {
  private client: Anthropic;
  private lifeTokenClient: LifeTokenClient;
  private defaultProjectTag?: string;
  private defaultCustomTags?: string[];

  constructor(config: LifeTokenConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
    });

    const serverUrl = config.serverUrl || 'https://api.lifetoken.com';
    this.lifeTokenClient = new LifeTokenClient(serverUrl, config.trackingKey);
    this.defaultProjectTag = config.projectTag;
    this.defaultCustomTags = config.customTags;
  }

  /**
   * Messages API with tracking
   */
  get messages() {
    return {
      create: async (
        params: MessageCreateParams & { _tracking?: TrackingOptions }
      ): Promise<Anthropic.Message> => {
        // Extract and remove tracking options from params
        const { _tracking, ...cleanParams } = params as any;
        const trackingOptions = _tracking || {};

        // Call original Anthropic API
        const response = await this.client.messages.create(cleanParams);

        // Send tracking data asynchronously (fire-and-forget)
        this.trackRequest(cleanParams, response, trackingOptions);

        return response;
      },
    };
  }

  /**
   * Track request to LifeToken server
   */
  private trackRequest(
    params: MessageCreateParams,
    response: Anthropic.Message,
    options: TrackingOptions
  ): void {
    try {
      const promptText = messagesToPromptText(params.messages);
      const responseText = extractResponseText(response);

      const promptTokens = response.usage.input_tokens;
      const completionTokens = response.usage.output_tokens;
      const totalTokens = promptTokens + completionTokens;

      const estimatedCost = estimateCost(params.model, promptTokens, completionTokens);

      const metadata: RequestMetadata = {
        provider: 'CLAUDE',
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
