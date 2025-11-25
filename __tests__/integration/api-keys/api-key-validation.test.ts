/**
 * Integration tests for API Key Validation
 * Tests all acceptance criteria for Story 3.2
 */

// Mock dependencies BEFORE imports
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

jest.mock('next-auth/providers/credentials', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/app/api/auth/[...nextauth]/route', () => ({
  authOptions: {
    providers: [],
    session: { strategy: 'jwt' },
  },
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    apiKey: {
      create: jest.fn(),
    },
  },
}));

jest.mock('@/lib/crypto', () => ({
  encryptApiKey: jest.fn((key: string) => `encrypted:${key}`),
}));

// Mock AI SDKs
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    models: {
      list: jest.fn(),
    },
  }));
});

jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn(),
    },
  }));
});

jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: jest.fn(),
    }),
  })),
}));

// Mock NextResponse.json to work in test environment
jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server');
  return {
    ...actual,
    NextResponse: {
      json: (body: any, init?: ResponseInit) => {
        return new Response(JSON.stringify(body), {
          ...init,
          headers: {
            'content-type': 'application/json',
            ...init?.headers,
          },
        });
      },
    },
  };
});

// Import after mocking
import { POST } from '@/app/api/api-keys/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrismaCreate = prisma.apiKey.create as jest.MockedFunction<typeof prisma.apiKey.create>;
const mockOpenAI = OpenAI as jest.MockedClass<typeof OpenAI>;
const mockAnthropic = Anthropic as jest.MockedClass<typeof Anthropic>;
const mockGoogleAI = GoogleGenerativeAI as jest.MockedClass<typeof GoogleGenerativeAI>;

describe('API Key Validation (Story 3.2)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default: User is authenticated
    mockGetServerSession.mockResolvedValue({
      user: { id: 'user-123', email: 'test@example.com' },
    } as any);

    // Default: Prisma create succeeds
    mockPrismaCreate.mockResolvedValue({
      id: 'key-123',
      provider: 'OPENAI',
      nickname: null,
      isActive: true,
      createdAt: new Date(),
    } as any);
  });

  describe('OpenAI Key Validation', () => {
    it('should validate and register a valid OpenAI key', async () => {
      // Arrange: OpenAI SDK mock returns success
      const mockListModels = jest.fn().mockResolvedValue({ data: [] });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-valid-openai-key-12345678901234567890',
          nickname: 'My OpenAI Key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.message).toBe('API key registered successfully');
      expect(mockListModels).toHaveBeenCalled();
      expect(mockPrismaCreate).toHaveBeenCalled();
    });

    it('should reject an invalid OpenAI key (401)', async () => {
      // Arrange: OpenAI SDK mock returns 401 error
      const mockListModels = jest.fn().mockRejectedValue({
        status: 401,
        message: 'Invalid API key',
      });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-invalid-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('OpenAI API 키가 유효하지 않습니다');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });

    it('should reject OpenAI key with rate limit error (429)', async () => {
      // Arrange: OpenAI SDK mock returns 429 error
      const mockListModels = jest.fn().mockRejectedValue({
        status: 429,
        message: 'Rate limit exceeded',
      });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-rate-limited-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('요청 한도를 초과했습니다');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });
  });

  describe('Anthropic Key Validation', () => {
    it('should validate and register a valid Anthropic key', async () => {
      // Arrange: Anthropic SDK mock returns success
      const mockCreateMessage = jest.fn().mockResolvedValue({
        content: [{ text: 'test' }],
        usage: { input_tokens: 1, output_tokens: 1 },
      });
      mockAnthropic.mockImplementation(() => ({
        messages: { create: mockCreateMessage },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: 'sk-ant-valid-anthropic-key-123456789012',
          nickname: 'My Claude Key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.message).toBe('API key registered successfully');
      expect(mockCreateMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1,
        })
      );
      expect(mockPrismaCreate).toHaveBeenCalled();
    });

    it('should reject an invalid Anthropic key (401)', async () => {
      // Arrange: Anthropic SDK mock returns 401 error
      const mockCreateMessage = jest.fn().mockRejectedValue({
        status: 401,
        message: 'Invalid API key',
      });
      mockAnthropic.mockImplementation(() => ({
        messages: { create: mockCreateMessage },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: 'sk-ant-invalid-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('Anthropic API 키가 유효하지 않습니다');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });
  });

  describe('Gemini Key Validation', () => {
    it('should validate and register a valid Gemini key', async () => {
      // Arrange: Gemini SDK mock returns success
      const mockGenerateContent = jest.fn().mockResolvedValue({
        response: { text: () => 'test' },
      });
      mockGoogleAI.mockImplementation(() => ({
        getGenerativeModel: jest.fn().mockReturnValue({
          generateContent: mockGenerateContent,
        }),
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'GEMINI',
          apiKey: 'AIzaSyValidGeminiKey123456789012345678',
          nickname: 'My Gemini Key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.message).toBe('API key registered successfully');
      expect(mockGenerateContent).toHaveBeenCalled();
      expect(mockPrismaCreate).toHaveBeenCalled();
    });

    it('should reject an invalid Gemini key', async () => {
      // Arrange: Gemini SDK mock returns API key error
      const mockGenerateContent = jest.fn().mockRejectedValue({
        message: 'API_KEY_INVALID: The provided API key is invalid',
      });
      mockGoogleAI.mockImplementation(() => ({
        getGenerativeModel: jest.fn().mockReturnValue({
          generateContent: mockGenerateContent,
        }),
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'GEMINI',
          apiKey: 'AIzaInvalidKey',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('Gemini API 키가 유효하지 않습니다');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      // Arrange: OpenAI SDK mock returns network error
      const mockListModels = jest.fn().mockRejectedValue({
        message: 'Network error: ECONNREFUSED',
      });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-network-error-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('OpenAI API 연결에 실패했습니다');
      expect(data.details).toContain('Network error');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });

    it('should provide clear error messages for validation failures', async () => {
      // Arrange: Anthropic SDK mock returns 401
      const mockCreateMessage = jest.fn().mockRejectedValue({
        status: 401,
        message: 'Unauthorized',
      });
      mockAnthropic.mockImplementation(() => ({
        messages: { create: mockCreateMessage },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'ANTHROPIC',
          apiKey: 'sk-ant-bad-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toBe('Anthropic API 키가 유효하지 않습니다. 키를 확인해주세요.');
      expect(typeof data.error).toBe('string');
      expect(data.error.length).toBeGreaterThan(0);
    });
  });

  describe('Validation Flow', () => {
    it('should validate key BEFORE encryption', async () => {
      // Arrange: Invalid key that would fail validation
      const mockListModels = jest.fn().mockRejectedValue({
        status: 401,
      });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-will-fail-validation',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);

      // Assert
      expect(response.status).toBe(400);
      // Prisma create should NOT be called if validation fails
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });

    it('should only save key after successful validation', async () => {
      // Arrange: Valid key
      const mockListModels = jest.fn().mockResolvedValue({ data: [] });
      mockOpenAI.mockImplementation(() => ({
        models: { list: mockListModels },
      } as any));

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-validated-successfully',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);

      // Assert
      expect(response.status).toBe(201);
      expect(mockListModels).toHaveBeenCalled();
      expect(mockPrismaCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            encryptedKey: 'encrypted:sk-validated-successfully',
          }),
        })
      );
    });
  });
});
