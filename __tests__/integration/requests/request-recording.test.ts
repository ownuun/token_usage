/**
 * Integration tests for Request Recording API
 * Tests Story 3A.1 acceptance criteria
 */

// Mock dependencies BEFORE imports
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

jest.mock('@/app/api/auth/[...nextauth]/route', () => ({
  authOptions: {},
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    trackingKey: {
      findUnique: jest.fn(),
    },
    apiRequest: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    tokenUsage: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('@/lib/crypto', () => ({
  encryptApiKey: jest.fn((text: string) => `encrypted:${text}`),
  decryptApiKey: jest.fn((encrypted: string) => {
    if (encrypted.startsWith('encrypted:')) {
      return encrypted.substring(10);
    }
    return 'Decrypted text for testing';
  }),
}));

// Mock NextResponse.json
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
import { POST } from '@/app/api/requests/route';
import { prisma } from '@/lib/prisma';
import { encryptApiKey } from '@/lib/crypto';

const mockPrismaFindUnique = prisma.trackingKey.findUnique as jest.MockedFunction<
  typeof prisma.trackingKey.findUnique
>;
const mockPrismaTransaction = prisma.$transaction as jest.MockedFunction<
  typeof prisma.$transaction
>;
const mockEncryptApiKey = encryptApiKey as jest.MockedFunction<typeof encryptApiKey>;

describe('Request Recording API (Story 3A.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default: Valid tracking key
    mockPrismaFindUnique.mockResolvedValue({
      userId: 'user-123',
      isActive: true,
    } as any);

    // Default: Transaction succeeds
    mockPrismaTransaction.mockImplementation(async (callback) => {
      return callback({
        apiRequest: {
          create: jest.fn().mockResolvedValue({
            id: 'request-123',
            createdAt: new Date(),
          }),
        },
        tokenUsage: {
          upsert: jest.fn().mockResolvedValue({}),
        },
      } as any);
    });

    mockEncryptApiKey.mockImplementation((text: string) => `encrypted:${text}`);
  });

  describe('POST /api/requests', () => {
    it('should record request successfully with valid tracking key', async () => {
      // Arrange
      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-valid-tracking-key';
            return null;
          }),
        },
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          model: 'gpt-4',
          promptText: 'Hello, world!',
          responseText: 'Hi there!',
          promptTokens: 10,
          completionTokens: 20,
          totalTokens: 30,
          estimatedCost: 0.001,
          projectTag: 'test-project',
          customTags: ['test', 'integration'],
          source: 'sdk',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.requestId).toBe('request-123');
      expect(mockPrismaFindUnique).toHaveBeenCalledWith({
        where: { key: 'lt-valid-tracking-key' },
        select: { userId: true, isActive: true },
      });
      expect(mockEncryptApiKey).toHaveBeenCalledWith('Hello, world!');
      expect(mockEncryptApiKey).toHaveBeenCalledWith('Hi there!');
      expect(mockPrismaTransaction).toHaveBeenCalled();
    });

    it('should return 401 if Authorization header is missing', async () => {
      // Arrange
      const mockRequest = {
        headers: {
          get: jest.fn(() => null),
        },
        json: jest.fn(),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toContain('Unauthorized');
    });

    it('should return 401 if tracking key is invalid', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue(null);

      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-invalid-key';
            return null;
          }),
        },
        json: jest.fn(),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toContain('Invalid tracking key');
    });

    it('should return 403 if tracking key is inactive', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        userId: 'user-123',
        isActive: false,
      } as any);

      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-inactive-key';
            return null;
          }),
        },
        json: jest.fn(),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(403);
      expect(data.error).toContain('inactive');
    });

    it('should return 400 if required fields are missing', async () => {
      // Arrange
      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-valid-key';
            return null;
          }),
        },
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          // Missing model, promptText, responseText
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('Missing required fields');
    });

    it('should encrypt prompt and response before storing', async () => {
      // Arrange
      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-valid-key';
            return null;
          }),
        },
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          model: 'claude-3-5-sonnet',
          promptText: 'Sensitive prompt data',
          responseText: 'Sensitive response data',
          promptTokens: 15,
          completionTokens: 25,
          totalTokens: 40,
          estimatedCost: 0.002,
        }),
      } as any;

      // Act
      await POST(mockRequest);

      // Assert
      expect(mockEncryptApiKey).toHaveBeenCalledWith('Sensitive prompt data');
      expect(mockEncryptApiKey).toHaveBeenCalledWith('Sensitive response data');
    });

    it('should update TokenUsage aggregation in transaction', async () => {
      // Arrange
      let capturedTxCallback: any;
      mockPrismaTransaction.mockImplementation(async (callback) => {
        capturedTxCallback = callback;
        const mockTx = {
          apiRequest: {
            create: jest.fn().mockResolvedValue({
              id: 'request-123',
              createdAt: new Date(),
            }),
          },
          tokenUsage: {
            upsert: jest.fn().mockResolvedValue({}),
          },
        };
        return callback(mockTx);
      });

      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-valid-key';
            return null;
          }),
        },
        json: jest.fn().mockResolvedValue({
          provider: 'GEMINI',
          model: 'gemini-pro',
          promptText: 'Test prompt',
          responseText: 'Test response',
          promptTokens: 100,
          completionTokens: 200,
          totalTokens: 300,
          estimatedCost: 0.05,
        }),
      } as any;

      // Act
      await POST(mockRequest);

      // Assert - Transaction should be called
      expect(mockPrismaTransaction).toHaveBeenCalled();
    });

    it('should handle optional fields (projectTag, customTags)', async () => {
      // Arrange
      const mockRequest = {
        headers: {
          get: jest.fn((name: string) => {
            if (name === 'authorization') return 'Bearer lt-valid-key';
            return null;
          }),
        },
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          model: 'gpt-4',
          promptText: 'Test',
          responseText: 'Response',
          promptTokens: 5,
          completionTokens: 10,
          totalTokens: 15,
          estimatedCost: 0.0001,
          // No projectTag or customTags
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);

      // Assert
      expect(response.status).toBe(201);
    });
  });
});
