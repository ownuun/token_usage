/**
 * LifeToken SDK - Automatic AI request tracking
 *
 * This SDK provides wrapped clients for OpenAI, Anthropic (Claude), and Google Gemini
 * that automatically track all API requests to the LifeToken server.
 *
 * @example
 * ```typescript
 * import { LifeTokenOpenAI } from '@lifetoken/sdk';
 *
 * const client = new LifeTokenOpenAI({
 *   apiKey: 'sk-...', // Your OpenAI API key
 *   trackingKey: 'lt-...', // Your LifeToken tracking key
 *   projectTag: 'my-project',
 * });
 *
 * const response = await client.chat.completions.create({
 *   model: 'gpt-4',
 *   messages: [{ role: 'user', content: 'Hello!' }],
 * });
 * ```
 *
 * @packageDocumentation
 */

export { LifeTokenOpenAI } from './openai';
export { LifeTokenAnthropic } from './anthropic';
export { LifeTokenGemini } from './gemini';
export { LifeTokenClient } from './client';

export type {
  Provider,
  LifeTokenConfig,
  TrackingOptions,
  RequestMetadata,
  TrackingResponse,
} from './types';
