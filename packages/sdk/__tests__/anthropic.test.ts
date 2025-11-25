/**
 * Unit tests for LifeTokenAnthropic wrapper
 */

import { LifeTokenAnthropic } from '../src/anthropic';
import type { LifeTokenConfig } from '../src/types';

// Mock fetch globally
global.fetch = jest.fn();

const mockAnthropicMessagesCreate = jest.fn();

// Mock Anthropic SDK
jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: mockAnthropicMessagesCreate,
    },
  }));
});

describe('LifeTokenAnthropic', () => {
  let mockFetch: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockAnthropicMessagesCreate.mockReset();
    mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, requestId: 'test-123' }),
    } as Response);
  });

  const config: LifeTokenConfig = {
    apiKey: 'sk-ant-test-key',
    trackingKey: 'lt-test-key',
    serverUrl: 'https://test.lifetoken.com',
    projectTag: 'test-project',
    customTags: ['test', 'unit'],
  };

  it('should create an instance successfully', () => {
    const client = new LifeTokenAnthropic(config);
    expect(client).toBeInstanceOf(LifeTokenAnthropic);
  });

  it('should call original Anthropic API', async () => {
    const client = new LifeTokenAnthropic(config);

    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [
        {
          type: 'text',
          text: 'Hello! How can I help you?',
        },
      ],
      model: 'claude-3-5-sonnet-20241022',
      stop_reason: 'end_turn',
      usage: {
        input_tokens: 10,
        output_tokens: 20,
      },
    };

    mockAnthropicMessagesCreate.mockResolvedValue(mockResponse);

    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    expect(response).toEqual(mockResponse);
    expect(mockAnthropicMessagesCreate).toHaveBeenCalledWith({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [{ role: 'user', content: 'Hello!' }],
    });
  });

  it('should send tracking data to LifeToken server', async () => {
    const client = new LifeTokenAnthropic(config);

    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [
        {
          type: 'text',
          text: 'Hello! How can I help you?',
        },
      ],
      model: 'claude-3-5-sonnet-20241022',
      stop_reason: 'end_turn',
      usage: {
        input_tokens: 10,
        output_tokens: 20,
      },
    };

    mockAnthropicMessagesCreate.mockResolvedValue(mockResponse);

    await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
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
      provider: 'CLAUDE',
      model: 'claude-3-5-sonnet-20241022',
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

    const client = new LifeTokenAnthropic(config);

    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [{ type: 'text', text: 'Hello!' }],
      model: 'claude-3-5-sonnet-20241022',
      stop_reason: 'end_turn',
      usage: {
        input_tokens: 10,
        output_tokens: 20,
      },
    };

    mockAnthropicMessagesCreate.mockResolvedValue(mockResponse);

    // Should not throw even if tracking fails
    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    expect(response).toEqual(mockResponse);
  });

  it('should support per-request tracking options', async () => {
    const client = new LifeTokenAnthropic(config);

    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [{ type: 'text', text: 'Hello!' }],
      model: 'claude-3-5-sonnet-20241022',
      stop_reason: 'end_turn',
      usage: {
        input_tokens: 10,
        output_tokens: 20,
      },
    };

    mockAnthropicMessagesCreate.mockResolvedValue(mockResponse);

    await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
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
    const client = new LifeTokenAnthropic(config);

    const mockResponse = {
      id: 'msg_123',
      type: 'message',
      role: 'assistant',
      content: [{ type: 'text', text: 'Hello!' }],
      model: 'claude-3-5-sonnet-20241022',
      stop_reason: 'end_turn',
      usage: {
        input_tokens: 1000,
        output_tokens: 2000,
      },
    };

    mockAnthropicMessagesCreate.mockResolvedValue(mockResponse);

    await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [{ role: 'user', content: 'Hello!' }],
    });

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const callArgs = mockFetch.mock.calls[0][1];
    const body = JSON.parse(callArgs?.body as string);

    // Claude 3.5 Sonnet costs: $3/1M input tokens, $15/1M output tokens
    // Expected: (1000/1M * 3) + (2000/1M * 15) = 0.003 + 0.03 = 0.033
    expect(body.estimatedCost).toBeCloseTo(0.033, 3);
  });
});
