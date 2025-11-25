import { GoogleGenerativeAI, GenerateContentResult } from '@google/generative-ai';
import type { GenerateContentRequest } from '@google/generative-ai';
import { LifeTokenClient } from './client';
import type { LifeTokenConfig, TrackingOptions, RequestMetadata } from './types';

/**
 * Cost per 1M tokens for various Gemini models (as of 2025)
 * Note: Gemini pricing varies by input/output
 */
const GEMINI_COSTS: Record<string, { prompt: number; completion: number }> = {
  'gemini-pro': { prompt: 0.5, completion: 1.5 },
  'gemini-1.5-pro': { prompt: 3.5, completion: 10.5 },
  'gemini-1.5-flash': { prompt: 0.35, completion: 1.05 },
  'gemini-ultra': { prompt: 10, completion: 30 },
};

/**
 * Estimate cost for Gemini request
 */
function estimateCost(model: string, promptTokens: number, completionTokens: number): number {
  const costs = GEMINI_COSTS[model] || GEMINI_COSTS['gemini-pro']; // Default to gemini-pro
  const promptCost = (promptTokens / 1_000_000) * costs.prompt;
  const completionCost = (completionTokens / 1_000_000) * costs.completion;
  return promptCost + completionCost;
}

/**
 * Convert Gemini request to prompt text
 */
function requestToPromptText(request: string | GenerateContentRequest): string {
  if (typeof request === 'string') {
    return request;
  }

  // Handle structured request
  if (Array.isArray(request.contents)) {
    return request.contents
      .map((content) => {
        if (typeof content === 'string') {
          return content;
        }
        if (content.parts) {
          return content.parts
            .map((part) => {
              if ('text' in part) {
                return part.text;
              }
              return '[non-text content]';
            })
            .join(' ');
        }
        return '';
      })
      .join('\n\n');
  }

  return '[complex request]';
}

/**
 * Extract response text from Gemini result
 */
function extractResponseText(result: GenerateContentResult): string {
  try {
    return result.response.text();
  } catch (error) {
    // Fallback if text() method fails
    const candidates = result.response.candidates;
    if (!candidates || candidates.length === 0) {
      return '';
    }

    return candidates
      .map((candidate) => {
        if (!candidate.content || !candidate.content.parts) {
          return '';
        }
        return candidate.content.parts
          .map((part) => {
            if ('text' in part) {
              return part.text;
            }
            return '';
          })
          .join(' ');
      })
      .join('\n');
  }
}

/**
 * LifeToken-wrapped Gemini client
 * Automatically tracks all content generation requests
 */
export class LifeTokenGemini {
  private genAI: GoogleGenerativeAI;
  private lifeTokenClient: LifeTokenClient;
  private defaultProjectTag?: string;
  private defaultCustomTags?: string[];
  private modelName: string;

  constructor(config: LifeTokenConfig, modelName: string = 'gemini-pro') {
    this.genAI = new GoogleGenerativeAI(config.apiKey);
    this.modelName = modelName;

    const serverUrl = config.serverUrl || 'https://api.lifetoken.com';
    this.lifeTokenClient = new LifeTokenClient(serverUrl, config.trackingKey);
    this.defaultProjectTag = config.projectTag;
    this.defaultCustomTags = config.customTags;
  }

  /**
   * Get a generative model with tracking
   */
  getGenerativeModel(config?: { model?: string }) {
    const modelName = config?.model || this.modelName;
    const model = this.genAI.getGenerativeModel({ model: modelName });

    // Wrap generateContent method
    const originalGenerateContent = model.generateContent.bind(model);

    model.generateContent = async (
      request: string | GenerateContentRequest & { _tracking?: TrackingOptions }
    ): Promise<GenerateContentResult> => {
      // Extract tracking options if present
      let trackingOptions: TrackingOptions = {};
      let cleanRequest = request;

      if (typeof request === 'object' && '_tracking' in request) {
        trackingOptions = request._tracking || {};
        // Remove _tracking from request
        const { _tracking, ...rest } = request;
        cleanRequest = rest;
      }

      // Call original Gemini API
      const result = await originalGenerateContent(cleanRequest);

      // Send tracking data asynchronously (fire-and-forget)
      this.trackRequest(modelName, cleanRequest, result, trackingOptions);

      return result;
    };

    return model;
  }

  /**
   * Track request to LifeToken server
   */
  private trackRequest(
    modelName: string,
    request: string | GenerateContentRequest,
    result: GenerateContentResult,
    options: TrackingOptions
  ): void {
    try {
      const promptText = requestToPromptText(request);
      const responseText = extractResponseText(result);

      const usageMetadata = (result.response as any).usageMetadata;
      const promptTokens = usageMetadata?.promptTokenCount || 0;
      const completionTokens = usageMetadata?.candidatesTokenCount || 0;
      const totalTokens = usageMetadata?.totalTokenCount || promptTokens + completionTokens;

      const estimatedCost = estimateCost(modelName, promptTokens, completionTokens);

      const metadata: RequestMetadata = {
        provider: 'GEMINI',
        model: modelName,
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
