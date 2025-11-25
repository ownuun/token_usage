/**
 * Unit tests for LifeTokenGemini wrapper
 */

import { LifeTokenGemini } from '../src/gemini';
import type { LifeTokenConfig } from '../src/types';

// Mock fetch globally
global.fetch = jest.fn();

const mockGeminiGenerateContent = jest.fn();
const mockGeminiGetGenerativeModel = jest.fn().mockReturnValue({
  generateContent: mockGeminiGenerateContent,
});

// Mock Google Generative AI SDK
jest.mock('@google/generative-ai', () => {
  return {
    GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
      getGenerativeModel: mockGeminiGetGenerativeModel,
    })),
  };
});

describe('LifeTokenGemini', () => {
  let mockFetch: jest.MockedFunction<typeof fetch>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGeminiGenerateContent.mockReset();
    mockGeminiGetGenerativeModel.mockClear();
    mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, requestId: 'test-123' }),
    } as Response);
  });

  const config: LifeTokenConfig = {
    apiKey: 'AIza-test-key',
    trackingKey: 'lt-test-key',
    serverUrl: 'https://test.lifetoken.com',
    projectTag: 'test-project',
    customTags: ['test', 'unit'],
  };

  it('should create an instance successfully', () => {
    const client = new LifeTokenGemini(config);
    expect(client).toBeDefined();
  });

  it('should call original Gemini API', async () => {
    const client = new LifeTokenGemini(config, 'gemini-pro');

    const mockResponse = {
      response: {
        text: () => 'Hello! How can I help you?',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello! How can I help you?' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      },
    };

    const model = client.getGenerativeModel();
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    const result = await model.generateContent('Hello!');

    expect(result).toEqual(mockResponse);
    expect(mockGeminiGenerateContent).toHaveBeenCalledWith('Hello!');
  });

  it('should send tracking data to LifeToken server', async () => {
    const client = new LifeTokenGemini(config, 'gemini-pro');

    const mockResponse = {
      response: {
        text: () => 'Hello! How can I help you?',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello! How can I help you?' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      },
    };

    const model = client.getGenerativeModel();
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    await model.generateContent('Hello!');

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

    const lastCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
    const callArgs = lastCall?.[1];
    const body = JSON.parse(callArgs?.body as string);

    expect(body).toMatchObject({
      provider: 'GEMINI',
      model: 'gemini-pro',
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

    const client = new LifeTokenGemini(config);

    const mockResponse = {
      response: {
        text: () => 'Hello!',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello!' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      },
    };

    const model = client.getGenerativeModel();
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    // Should not throw even if tracking fails
    const result = await model.generateContent('Hello!');

    expect(result).toEqual(mockResponse);
  });

  it('should support per-request tracking options', async () => {
    const client = new LifeTokenGemini(config);

    const mockResponse = {
      response: {
        text: () => 'Hello!',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello!' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      },
    };

    const model = client.getGenerativeModel();
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    await model.generateContent({
      contents: [{ parts: [{ text: 'Hello!' }] }],
      _tracking: {
        projectTag: 'override-project',
        customTags: ['override', 'test'],
      },
    });

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const lastCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
    const callArgs = lastCall?.[1];
    const body = JSON.parse(callArgs?.body as string);

    expect(body.projectTag).toBe('override-project');
    expect(body.customTags).toEqual(['override', 'test']);
  });

  it('should calculate estimated cost correctly', async () => {
    const client = new LifeTokenGemini(config, 'gemini-pro');

    const mockResponse = {
      response: {
        text: () => 'Hello!',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello!' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 1000,
          candidatesTokenCount: 2000,
          totalTokenCount: 3000,
        },
      },
    };

    const model = client.getGenerativeModel();
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    await model.generateContent('Hello!');

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const lastCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
    const callArgs = lastCall?.[1];
    const body = JSON.parse(callArgs?.body as string);

    // Gemini Pro costs: $0.5/1M prompt tokens, $1.5/1M completion tokens
    // Expected: (1000/1M * 0.5) + (2000/1M * 1.5) = 0.0005 + 0.003 = 0.0035
    expect(body.estimatedCost).toBeCloseTo(0.0035, 4);
  });

  it('should support custom model name', async () => {
    const client = new LifeTokenGemini(config, 'gemini-1.5-pro');

    const mockResponse = {
      response: {
        text: () => 'Hello!',
        candidates: [
          {
            content: {
              parts: [{ text: 'Hello!' }],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      },
    };

    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
    mockGeminiGenerateContent.mockResolvedValue(mockResponse);

    await model.generateContent('Hello!');

    // Wait a bit for async tracking
    await new Promise((resolve) => setTimeout(resolve, 100));

    const lastCall = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
    const callArgs = lastCall?.[1];
    const body = JSON.parse(callArgs?.body as string);

    expect(body.model).toBe('gemini-1.5-flash');
  });
});
