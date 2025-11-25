/**
 * Integration tests for API Key Registration
 * Tests all acceptance criteria for Story 3.1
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
      findMany: jest.fn(),
    },
  },
}));

jest.mock('@/lib/crypto', () => ({
  encryptApiKey: jest.fn((key: string) => `encrypted:${key}`),
  decryptApiKey: jest.fn((key: string) => key.replace('encrypted:', '')),
}));

jest.mock('@/lib/api-key-validator', () => ({
  validateApiKey: jest.fn(),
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
import { POST, GET } from '@/app/api/api-keys/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { encryptApiKey } from '@/lib/crypto';
import { validateApiKey } from '@/lib/api-key-validator';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrismaCreate = prisma.apiKey.create as jest.MockedFunction<typeof prisma.apiKey.create>;
const mockPrismaFindMany = prisma.apiKey.findMany as jest.MockedFunction<typeof prisma.apiKey.findMany>;
const mockEncrypt = encryptApiKey as jest.MockedFunction<typeof encryptApiKey>;
const mockValidateApiKey = validateApiKey as jest.MockedFunction<typeof validateApiKey>;

describe('API Key Registration (Story 3.1)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default: API key validation succeeds
    mockValidateApiKey.mockResolvedValue({ valid: true });
  });

  describe('POST /api/api-keys', () => {
    it('should register Claude API key successfully', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-123', email: 'test@example.com' },
      } as any);

      mockPrismaCreate.mockResolvedValue({
        id: 'key-123',
        provider: 'CLAUDE',
        nickname: 'My Claude Key',
        isActive: true,
        createdAt: new Date(),
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: 'sk-ant-api03-test-key',
          nickname: 'My Claude Key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.message).toBe('API key registered successfully');
      expect(mockEncrypt).toHaveBeenCalledWith('sk-ant-api03-test-key');
      expect(mockPrismaCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: 'user-123',
          provider: 'CLAUDE',
          encryptedKey: 'encrypted:sk-ant-api03-test-key',
          nickname: 'My Claude Key',
          isActive: true,
        }),
        select: expect.any(Object),
      });
    });

    it('should register OpenAI API key successfully', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-456', email: 'openai@example.com' },
      } as any);

      mockPrismaCreate.mockResolvedValue({
        id: 'key-456',
        provider: 'OPENAI',
        nickname: null,
        isActive: true,
        createdAt: new Date(),
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-proj-test-openai-key',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(mockPrismaCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          provider: 'OPENAI',
          nickname: null,
        }),
        select: expect.any(Object),
      });
    });

    it('should register Gemini API key successfully', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-789', email: 'gemini@example.com' },
      } as any);

      mockPrismaCreate.mockResolvedValue({
        id: 'key-789',
        provider: 'GEMINI',
        nickname: 'Gemini Pro',
        isActive: true,
        createdAt: new Date(),
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'GEMINI',
          apiKey: 'AIzaSyTestGeminiKey123456789',
          nickname: 'Gemini Pro',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);

      // Assert
      expect(response.status).toBe(201);
      expect(mockPrismaCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          provider: 'GEMINI',
        }),
        select: expect.any(Object),
      });
    });

    it('should encrypt API key before storing', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-encrypt', email: 'encrypt@example.com' },
      } as any);

      mockPrismaCreate.mockResolvedValue({} as any);

      const plainKey = 'sk-test-plain-key-12345';
      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: plainKey,
        }),
      } as any;

      // Act
      await POST(mockRequest);

      // Assert
      expect(mockEncrypt).toHaveBeenCalledWith(plainKey);
      expect(mockPrismaCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          encryptedKey: `encrypted:${plainKey}`,
        }),
        select: expect.any(Object),
      });
    });

    it('should store nickname if provided', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-nick', email: 'nick@example.com' },
      } as any);

      mockPrismaCreate.mockResolvedValue({} as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'OPENAI',
          apiKey: 'sk-test-key',
          nickname: 'Production Key',
        }),
      } as any;

      // Act
      await POST(mockRequest);

      // Assert
      expect(mockPrismaCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          nickname: 'Production Key',
        }),
        select: expect.any(Object),
      });
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: 'sk-test',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });

    it('should return 400 for invalid provider', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-invalid', email: 'test@example.com' },
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'INVALID_PROVIDER',
          apiKey: 'sk-test',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('Invalid provider');
      expect(mockPrismaCreate).not.toHaveBeenCalled();
    });

    it('should return 400 for empty API key', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-empty', email: 'test@example.com' },
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: '',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('required');
    });

    it('should return 400 for API key that is too short', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-short', email: 'test@example.com' },
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          provider: 'CLAUDE',
          apiKey: 'short',
        }),
      } as any;

      // Act
      const response = await POST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toBe('API key is too short');
    });
  });

  describe('GET /api/api-keys', () => {
    it('should fetch user API keys successfully', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-list', email: 'list@example.com' },
      } as any);

      const mockDate = new Date('2025-11-24T17:35:41.954Z');
      const mockApiKeys = [
        {
          id: 'key-1',
          provider: 'CLAUDE',
          nickname: 'My Claude',
          isActive: true,
          lastSyncedAt: null,
          createdAt: mockDate,
          updatedAt: mockDate,
        },
        {
          id: 'key-2',
          provider: 'OPENAI',
          nickname: null,
          isActive: true,
          lastSyncedAt: mockDate,
          createdAt: mockDate,
          updatedAt: mockDate,
        },
      ];

      mockPrismaFindMany.mockResolvedValue(mockApiKeys as any);

      const mockRequest = {} as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      // Dates are serialized to strings in JSON response
      expect(data.apiKeys).toEqual([
        {
          id: 'key-1',
          provider: 'CLAUDE',
          nickname: 'My Claude',
          isActive: true,
          lastSyncedAt: null,
          createdAt: mockDate.toISOString(),
          updatedAt: mockDate.toISOString(),
        },
        {
          id: 'key-2',
          provider: 'OPENAI',
          nickname: null,
          isActive: true,
          lastSyncedAt: mockDate.toISOString(),
          createdAt: mockDate.toISOString(),
          updatedAt: mockDate.toISOString(),
        },
      ]);
      expect(mockPrismaFindMany).toHaveBeenCalledWith({
        where: { userId: 'user-list' },
        select: expect.not.objectContaining({ encryptedKey: true }),
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {} as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
      expect(mockPrismaFindMany).not.toHaveBeenCalled();
    });
  });
});
