/**
 * Integration tests for Request Search (GET /api/requests/search)
 * Tests Story 3A.4 acceptance criteria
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
    },
  },
}));

jest.mock('@/lib/crypto', () => ({
  decryptApiKey: jest.fn(),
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

import { NextRequest } from 'next/server';
import { GET } from '@/app/api/requests/search/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockDecryptApiKey = decryptApiKey as jest.MockedFunction<typeof decryptApiKey>;

describe('GET /api/requests/search - Request Search', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 for unauthenticated users', async () => {
    mockGetServerSession.mockResolvedValue(null);

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=test',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Unauthorized' });
  });

  it('should return 400 if query is too short', async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: 'user-123', email: 'test@example.com' },
      expires: '2025-12-31',
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=a',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({ error: 'Search query must be at least 2 characters' });
  });

  it('should search and return matching requests from prompts', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    // Mock database response
    mockPrisma.apiRequest.findMany.mockResolvedValue([
      {
        id: 'req-1',
        userId,
        provider: 'OPENAI',
        model: 'gpt-4',
        encryptedPrompt: 'encrypted:prompt1',
        encryptedResponse: 'encrypted:response1',
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
        estimatedCost: '0.003',
        projectTag: 'test',
        customTags: [],
        source: 'sdk',
        createdAt: new Date('2025-11-25T10:00:00Z'),
      },
      {
        id: 'req-2',
        userId,
        provider: 'ANTHROPIC',
        model: 'claude-3',
        encryptedPrompt: 'encrypted:prompt2',
        encryptedResponse: 'encrypted:response2',
        promptTokens: 200,
        completionTokens: 100,
        totalTokens: 300,
        estimatedCost: '0.006',
        projectTag: null,
        customTags: ['tag1'],
        source: 'web',
        createdAt: new Date('2025-11-25T11:00:00Z'),
      },
    ] as any);

    // Mock decryption - only first request matches
    mockDecryptApiKey.mockImplementation((encrypted) => {
      if (encrypted === 'encrypted:prompt1') return 'What is machine learning?';
      if (encrypted === 'encrypted:response1') return 'Machine learning is a subset of AI';
      if (encrypted === 'encrypted:prompt2') return 'Explain quantum computing';
      if (encrypted === 'encrypted:response2') return 'Quantum computing uses qubits';
      return '';
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=machine',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].id).toBe('req-1');
    expect(data.results[0].matchesPrompt).toBe(true);
    expect(data.results[0].matchesResponse).toBe(true);
    expect(data.query).toBe('machine');
  });

  it('should search and return matching requests from responses', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    mockPrisma.apiRequest.findMany.mockResolvedValue([
      {
        id: 'req-1',
        userId,
        provider: 'GEMINI',
        model: 'gemini-pro',
        encryptedPrompt: 'encrypted:prompt1',
        encryptedResponse: 'encrypted:response1',
        promptTokens: 50,
        completionTokens: 25,
        totalTokens: 75,
        estimatedCost: '0.001',
        projectTag: null,
        customTags: [],
        source: 'sdk',
        createdAt: new Date('2025-11-25T12:00:00Z'),
      },
    ] as any);

    mockDecryptApiKey.mockImplementation((encrypted) => {
      if (encrypted === 'encrypted:prompt1') return 'Tell me about space';
      if (encrypted === 'encrypted:response1') return 'Space is vast and contains galaxies';
      return '';
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=galaxies',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.results).toHaveLength(1);
    expect(data.results[0].matchesPrompt).toBe(false);
    expect(data.results[0].matchesResponse).toBe(true);
  });

  it('should apply provider filter', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=test&provider=OPENAI',
    } as NextRequest;

    await GET(mockRequest);

    expect(mockPrisma.apiRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId,
          provider: 'OPENAI',
        }),
      })
    );
  });

  it('should apply model filter', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=test&model=gpt-4',
    } as NextRequest;

    await GET(mockRequest);

    expect(mockPrisma.apiRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId,
          model: 'gpt-4',
        }),
      })
    );
  });

  it('should apply date range filters', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=test&dateFrom=2025-11-01&dateTo=2025-11-30',
    } as NextRequest;

    await GET(mockRequest);

    expect(mockPrisma.apiRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId,
          createdAt: {
            gte: new Date('2025-11-01'),
            lte: new Date('2025-11-30'),
          },
        }),
      })
    );
  });

  it('should handle decryption errors gracefully', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    mockPrisma.apiRequest.findMany.mockResolvedValue([
      {
        id: 'req-1',
        userId,
        provider: 'OPENAI',
        model: 'gpt-4',
        encryptedPrompt: 'bad-encrypted',
        encryptedResponse: 'bad-encrypted',
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
        estimatedCost: '0.003',
        projectTag: null,
        customTags: [],
        source: 'sdk',
        createdAt: new Date(),
      },
    ] as any);

    mockDecryptApiKey.mockImplementation(() => {
      throw new Error('Decryption failed');
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=test',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.results).toHaveLength(0); // Should skip failed requests
  });

  it('should create prompt preview with context around match', async () => {
    const userId = 'user-123';
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    const longPrompt = 'A'.repeat(100) + 'machine learning' + 'B'.repeat(100);

    mockPrisma.apiRequest.findMany.mockResolvedValue([
      {
        id: 'req-1',
        userId,
        provider: 'OPENAI',
        model: 'gpt-4',
        encryptedPrompt: 'encrypted',
        encryptedResponse: 'encrypted-resp',
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
        estimatedCost: '0.003',
        projectTag: null,
        customTags: [],
        source: 'sdk',
        createdAt: new Date(),
      },
    ] as any);

    mockDecryptApiKey.mockImplementation((encrypted) => {
      if (encrypted === 'encrypted') return longPrompt;
      if (encrypted === 'encrypted-resp') return 'Response';
      return '';
    });

    const mockRequest = {
      url: 'http://localhost:3000/api/requests/search?q=machine',
    } as NextRequest;

    const response = await GET(mockRequest);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.results[0].promptPreview).toContain('...');
    expect(data.results[0].promptPreview).toContain('machine');
  });
});
