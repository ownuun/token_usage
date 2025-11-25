/**
 * Unit tests for LifeTokenOpenAI wrapper
 */

import { LifeTokenOpenAI } from '../src/openai';
import type { LifeTokenConfig } from '../src/types';

// Mock fetch globally
global.fetch = jest.fn();

const mockOpenAIChatCompletionsCreate = jest.fn();

// Mock OpenAI SDK
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: mockOpenAIChatCompletionsCreate,
      },
    },
  }));
});

describe('LifeTokenOpenAI', () => {
  let mockFetch: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockOpenAIChatCompletionsCreate.mockReset();
    mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, requestId: 'test-123' }),
    } as Response);
  });

  const config: LifeTokenConfig = {
    apiKey: 'sk-test-key',
    trackingKey: 'lt-test-key',
    serverUrl: 'https://test.lifetoken.com',
    projectTag: 'test-project',
    customTags: ['test', 'unit'],
  };

  it('should create an instance successfully', () => {
    const client = new LifeTokenOpenAI(config);
    expect(client).toBeInstanceOf(LifeTokenOpenAI);
  });

  it('should call original OpenAI API', async () => {
    const client = new LifeTokenOpenAI(config);

    const mockResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'Hello! How can I help you?',
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    };

    // Mock the OpenAI response
    mockOpenAIChatCompletionsCreate.mockResolvedValue(mockResponse);

    const response = await client.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    expect(response).toEqual(mockResponse);
    expect(mockOpenAIChatCompletionsCreate).toHaveBeenCalledWith({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
    });
  });

  it('should send tracking data to LifeToken server', async () => {
    const client = new LifeTokenOpenAI(config);

    const mockResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'Hello! How can I help you?',
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    };

    mockOpenAIChatCompletionsCreate.mockResolvedValue(mockResponse);

    await client.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(mockFetch).toHaveBeenCalledWith(
      'https://test.lifetoken.com/api/requests',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer lt-test-key',
          'Content-Type': 'application/json',
        }),
      })
    );

    const callArgs = mockFetch.mock.calls[0][1];
    const body = JSON.parse(callArgs?.body as string);

    expect(body).toMatchObject({
      provider: 'OPENAI',
      model: 'gpt-4',
      promptTokens: 10,
      completionTokens: 20,
      totalTokens: 30,
      projectTag: 'test-project',
      customTags: ['test', 'unit'],
      source: 'sdk',
    });
  });

  it('should not throw if tracking fails', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const client = new LifeTokenOpenAI(config);

    const mockResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'Hello!',
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    };

    mockOpenAIChatCompletionsCreate.mockResolvedValue(mockResponse);

    // Should not throw even if tracking fails
    const response = await client.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    expect(response).toEqual(mockResponse);
  });

  it('should support per-request tracking options', async () => {
    const client = new LifeTokenOpenAI(config);

    const mockResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'Hello!',
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    };

    mockOpenAIChatCompletionsCreate.mockResolvedValue(mockResponse);

    await client.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
      _tracking: {
        projectTag: 'override-project',
        customTags: ['override', 'test'],
      },
    });

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const callArgs = mockFetch.mock.calls[0][1];
    const body = JSON.parse(callArgs?.body as string);

    expect(body.projectTag).toBe('override-project');
    expect(body.customTags).toEqual(['override', 'test']);
  });

  it('should calculate estimated cost correctly', async () => {
    const client = new LifeTokenOpenAI(config);

    const mockResponse = {
      id: 'chatcmpl-123',
      object: 'chat.completion',
      created: 1677652288,
      model: 'gpt-4',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'Hello!',
          },
          finish_reason: 'stop',
        },
      ],
      usage: {
        prompt_tokens: 1000,
        completion_tokens: 2000,
        total_tokens: 3000,
      },
    };

    mockOpenAIChatCompletionsCreate.mockResolvedValue(mockResponse);

    await client.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const callArgs = mockFetch.mock.calls[0][1];
    const body = JSON.parse(callArgs?.body as string);

    // GPT-4 costs: $30/1M prompt tokens, $60/1M completion tokens
    // Expected: (1000/1M * 30) + (2000/1M * 60) = 0.03 + 0.12 = 0.15
    expect(body.estimatedCost).toBeCloseTo(0.15, 2);
  });
});
