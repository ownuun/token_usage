/**
 * Integration tests for API Key Management
 * Tests all acceptance criteria for Story 3.3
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
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock('@/lib/crypto', () => ({
  encryptApiKey: jest.fn((key: string) => `encrypted:${key}`),
}));

jest.mock('@/lib/api-key-validator', () => ({
  validateApiKey: jest.fn(),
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
import { PATCH, DELETE } from '@/app/api/api-keys/[id]/route';
import { POST } from '@/app/api/api-keys/[id]/toggle/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { validateApiKey } from '@/lib/api-key-validator';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrismaFindUnique = prisma.apiKey.findUnique as jest.MockedFunction<
  typeof prisma.apiKey.findUnique
>;
const mockPrismaUpdate = prisma.apiKey.update as jest.MockedFunction<typeof prisma.apiKey.update>;
const mockPrismaDelete = prisma.apiKey.delete as jest.MockedFunction<typeof prisma.apiKey.delete>;
const mockValidateApiKey = validateApiKey as jest.MockedFunction<typeof validateApiKey>;

describe('API Key Management (Story 3.3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default: User is authenticated
    mockGetServerSession.mockResolvedValue({
      user: { id: 'user-123', email: 'test@example.com' },
    } as any);

    // Default: Validation succeeds
    mockValidateApiKey.mockResolvedValue({ valid: true });
  });

  describe('PATCH /api/api-keys/:id - Update API Key', () => {
    it('should update API key successfully', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-123',
        userId: 'user-123',
        provider: 'OPENAI',
      } as any);

      mockPrismaUpdate.mockResolvedValue({
        id: 'key-123',
        provider: 'OPENAI',
        nickname: 'Updated Key',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          apiKey: 'sk-new-updated-key-12345678901234567890',
          nickname: 'Updated Key',
        }),
      } as any;

      // Act
      const response = await PATCH(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.message).toBe('API key updated successfully');
      expect(mockValidateApiKey).toHaveBeenCalledWith('OPENAI', expect.any(String));
      expect(mockPrismaUpdate).toHaveBeenCalled();
    });

    it('should reject update if validation fails', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-123',
        userId: 'user-123',
        provider: 'OPENAI',
      } as any);

      mockValidateApiKey.mockResolvedValue({
        valid: false,
        error: 'OpenAI API 키가 유효하지 않습니다.',
      });

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          apiKey: 'sk-invalid-key',
        }),
      } as any;

      // Act
      const response = await PATCH(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toContain('유효하지 않습니다');
      expect(mockPrismaUpdate).not.toHaveBeenCalled();
    });

    it('should return 403 if trying to update another users key', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-456',
        userId: 'other-user',
        provider: 'OPENAI',
      } as any);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          apiKey: 'sk-new-key',
        }),
      } as any;

      // Act
      const response = await PATCH(mockRequest, { params: { id: 'key-456' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(403);
      expect(data.error).toBe('Forbidden');
      expect(mockPrismaUpdate).not.toHaveBeenCalled();
    });

    it('should return 404 if key not found', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue(null);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          apiKey: 'sk-new-key',
        }),
      } as any;

      // Act
      const response = await PATCH(mockRequest, { params: { id: 'nonexistent' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(data.error).toBe('API key not found');
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          apiKey: 'sk-new-key',
        }),
      } as any;

      // Act
      const response = await PATCH(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });
  });

  describe('DELETE /api/api-keys/:id - Delete API Key', () => {
    it('should delete API key successfully', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-123',
        userId: 'user-123',
      } as any);

      mockPrismaDelete.mockResolvedValue({} as any);

      const mockRequest = {} as any;

      // Act
      const response = await DELETE(mockRequest, { params: { id: 'key-123' } });

      // Assert
      expect(response.status).toBe(204);
      expect(mockPrismaDelete).toHaveBeenCalledWith({ where: { id: 'key-123' } });
    });

    it('should return 403 if trying to delete another users key', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-456',
        userId: 'other-user',
      } as any);

      const mockRequest = {} as any;

      // Act
      const response = await DELETE(mockRequest, { params: { id: 'key-456' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(403);
      expect(data.error).toBe('Forbidden');
      expect(mockPrismaDelete).not.toHaveBeenCalled();
    });

    it('should return 404 if key not found', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue(null);

      const mockRequest = {} as any;

      // Act
      const response = await DELETE(mockRequest, { params: { id: 'nonexistent' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(404);
      expect(data.error).toBe('API key not found');
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {} as any;

      // Act
      const response = await DELETE(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });
  });

  describe('POST /api/api-keys/:id/toggle - Toggle Active Status', () => {
    it('should toggle isActive from true to false', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-123',
        userId: 'user-123',
        isActive: true,
      } as any);

      mockPrismaUpdate.mockResolvedValue({
        id: 'key-123',
        provider: 'OPENAI',
        nickname: null,
        isActive: false,
        updatedAt: new Date(),
      } as any);

      const mockRequest = {} as any;

      // Act
      const response = await POST(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.isActive).toBe(false);
      expect(mockPrismaUpdate).toHaveBeenCalledWith({
        where: { id: 'key-123' },
        data: { isActive: false },
        select: expect.any(Object),
      });
    });

    it('should toggle isActive from false to true', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-123',
        userId: 'user-123',
        isActive: false,
      } as any);

      mockPrismaUpdate.mockResolvedValue({
        id: 'key-123',
        provider: 'OPENAI',
        nickname: null,
        isActive: true,
        updatedAt: new Date(),
      } as any);

      const mockRequest = {} as any;

      // Act
      const response = await POST(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.isActive).toBe(true);
    });

    it('should return 403 if trying to toggle another users key', async () => {
      // Arrange
      mockPrismaFindUnique.mockResolvedValue({
        id: 'key-456',
        userId: 'other-user',
        isActive: true,
      } as any);

      const mockRequest = {} as any;

      // Act
      const response = await POST(mockRequest, { params: { id: 'key-456' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(403);
      expect(data.error).toBe('Forbidden');
      expect(mockPrismaUpdate).not.toHaveBeenCalled();
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {} as any;

      // Act
      const response = await POST(mockRequest, { params: { id: 'key-123' } });
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });
  });
});
