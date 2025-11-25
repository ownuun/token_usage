import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ValidationResult {
  valid: boolean;
  error?: string;
  details?: string;
}

/**
 * Validates an OpenAI API key by attempting to list models
 */
export async function validateOpenAIKey(apiKey: string): Promise<ValidationResult> {
  try {
    const client = new OpenAI({ apiKey });
    await client.models.list(); // Simple API call to verify key
    return { valid: true };
  } catch (error: any) {
    if (error.status === 401) {
      return {
        valid: false,
        error: 'OpenAI API 키가 유효하지 않습니다. 키를 확인해주세요.'
      };
    }
    if (error.status === 429) {
      return {
        valid: false,
        error: 'OpenAI API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
      };
    }
    return {
      valid: false,
      error: 'OpenAI API 연결에 실패했습니다.',
      details: error.message
    };
  }
}

/**
 * Validates an Anthropic API key by making a minimal test message request
 */
export async function validateAnthropicKey(apiKey: string): Promise<ValidationResult> {
  try {
    const client = new Anthropic({ apiKey });
    // Minimal test request with cheapest model
    await client.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'test' }]
    });
    return { valid: true };
  } catch (error: any) {
    if (error.status === 401) {
      return {
        valid: false,
        error: 'Anthropic API 키가 유효하지 않습니다. 키를 확인해주세요.'
      };
    }
    if (error.status === 429) {
      return {
        valid: false,
        error: 'Anthropic API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
      };
    }
    return {
      valid: false,
      error: 'Anthropic API 연결에 실패했습니다.',
      details: error.message
    };
  }
}

/**
 * Validates a Google AI (Gemini) API key by making a test generation request
 */
export async function validateGeminiKey(apiKey: string): Promise<ValidationResult> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    await model.generateContent('test');
    return { valid: true };
  } catch (error: any) {
    const errorMessage = error.message?.toLowerCase() || '';

    if (errorMessage.includes('api key') || errorMessage.includes('api_key')) {
      return {
        valid: false,
        error: 'Gemini API 키가 유효하지 않습니다. 키를 확인해주세요.'
      };
    }
    if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
      return {
        valid: false,
        error: 'Gemini API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
      };
    }
    return {
      valid: false,
      error: 'Gemini API 연결에 실패했습니다.',
      details: error.message
    };
  }
}

/**
 * Unified API key validation function that routes to appropriate provider
 */
export async function validateApiKey(
  provider: 'CLAUDE' | 'OPENAI' | 'GEMINI' | 'ANTHROPIC',
  apiKey: string
): Promise<ValidationResult> {
  // Set timeout for validation (5 seconds)
  const timeoutPromise = new Promise<ValidationResult>((resolve) => {
    setTimeout(() => {
      resolve({
        valid: false,
        error: 'API 검증 시간이 초과되었습니다. 네트워크를 확인하고 다시 시도해주세요.'
      });
    }, 5000);
  });

  let validationPromise: Promise<ValidationResult>;

  switch (provider) {
    case 'OPENAI':
      validationPromise = validateOpenAIKey(apiKey);
      break;
    case 'CLAUDE':
    case 'ANTHROPIC':
      validationPromise = validateAnthropicKey(apiKey);
      break;
    case 'GEMINI':
      validationPromise = validateGeminiKey(apiKey);
      break;
    default:
      return { valid: false, error: '지원하지 않는 제공자입니다.' };
  }

  // Race between validation and timeout
  return Promise.race([validationPromise, timeoutPromise]);
}
