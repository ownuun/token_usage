/**
 * Integration tests for Request Timeline (GET /api/requests)
 * Tests Story 3A.2 acceptance criteria
 */

// Mock dependencies
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

jest.mock('@/app/api/auth/[...nextauth]/route', () => ({
  authOptions: {},
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    apiRequest: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

jest.mock('@/lib/crypto', () => ({
  decryptApiKey: jest.fn((encrypted: string) => {
    if (encrypted.startsWith('encrypted:')) {
      return encrypted.substring(10);
    }
    return 'Decrypted prompt text for testing';
  }),
}));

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

import { GET } from '@/app/api/requests/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrismaFindMany = prisma.apiRequest.findMany as jest.MockedFunction<
  typeof prisma.apiRequest.findMany
>;
const mockPrismaCount = prisma.apiRequest.count as jest.MockedFunction<
  typeof prisma.apiRequest.count
>;

describe('Request Timeline (Story 3A.2)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockGetServerSession.mockResolvedValue({
      user: { id: 'user-123', email: 'test@example.com' },
    } as any);

    mockPrismaCount.mockResolvedValue(50);
  });

  describe('GET /api/requests', () => {
    it('should return paginated requests with preview', async () => {
      // Arrange
      mockPrismaFindMany.mockResolvedValue([
        {
          id: 'req-1',
          provider: 'OPENAI',
          model: 'gpt-4',
          encryptedPrompt: 'encrypted:This is a test prompt that is longer than 100 characters to test the preview truncation functionality of the API endpoint',
          promptTokens: 10,
          completionTokens: 20,
          totalTokens: 30,
          estimatedCost: 0.001,
          projectTag: 'test-project',
          customTags: ['test', 'integration'],
          source: 'sdk',
          createdAt: new Date(),
        },
      ] as any);

      const mockRequest = {
        url: 'http://localhost:3000/api/requests?page=1&limit=20',
      } as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.requests).toHaveLength(1);
      expect(data.requests[0].promptPreview).toContain('...');
      expect(data.requests[0].promptPreview.length).toBeLessThanOrEqual(104); // 100 chars + '...'
      expect(data.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 50,
        totalPages: 3,
      });
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {
        url: 'http://localhost:3000/api/requests',
      } as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
    });

    it('should handle pagination correctly', async () => {
      // Arrange
      mockPrismaFindMany.mockResolvedValue([]);

      const mockRequest = {
        url: 'http://localhost:3000/api/requests?page=2&limit=10',
      } as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(mockPrismaFindMany).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        orderBy: { createdAt: 'desc' },
        skip: 10, // (page 2 - 1) * 10
        take: 10,
        select: expect.any(Object),
      });
      expect(data.pagination.page).toBe(2);
      expect(data.pagination.limit).toBe(10);
    });

    it('should decrypt and preview prompts', async () => {
      // Arrange
      mockPrismaFindMany.mockResolvedValue([
        {
          id: 'req-1',
          provider: 'CLAUDE',
          model: 'claude-3-5-sonnet',
          encryptedPrompt: 'encrypted:Short prompt',
          promptTokens: 5,
          completionTokens: 10,
          totalTokens: 15,
          estimatedCost: 0.0005,
          projectTag: null,
          customTags: [],
          source: 'sdk',
          createdAt: new Date(),
        },
      ] as any);

      const mockRequest = {
        url: 'http://localhost:3000/api/requests',
      } as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(data.requests[0].promptPreview).toBe('Short prompt');
      expect(data.requests[0].promptPreview).not.toContain('...');
    });

    it('should return requests in descending order by createdAt', async () => {
      // Arrange
      const now = new Date();
      const older = new Date(now.getTime() - 1000 * 60 * 60); // 1 hour ago

      mockPrismaFindMany.mockResolvedValue([
        {
          id: 'req-new',
          provider: 'OPENAI',
          model: 'gpt-4',
          encryptedPrompt: 'encrypted:New request',
          promptTokens: 10,
          completionTokens: 20,
          totalTokens: 30,
          estimatedCost: 0.001,
          projectTag: null,
          customTags: [],
          source: 'sdk',
          createdAt: now,
        },
        {
          id: 'req-old',
          provider: 'OPENAI',
          model: 'gpt-4',
          encryptedPrompt: 'encrypted:Old request',
          promptTokens: 10,
          completionTokens: 20,
          totalTokens: 30,
          estimatedCost: 0.001,
          projectTag: null,
          customTags: [],
          source: 'sdk',
          createdAt: older,
        },
      ] as any);

      const mockRequest = {
        url: 'http://localhost:3000/api/requests',
      } as any;

      // Act
      const response = await GET(mockRequest);
      const data = await response.json();

      // Assert
      expect(mockPrismaFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        })
      );
      expect(data.requests[0].id).toBe('req-new');
      expect(data.requests[1].id).toBe('req-old');
    });
  });
});
