/**
 * Integration tests for Request Detail View (GET /api/requests/[id])
 * Tests Story 3A.3 acceptance criteria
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
      findUnique: jest.fn(),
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
import { GET } from '@/app/api/requests/[id]/route';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockDecryptApiKey = decryptApiKey as jest.MockedFunction<typeof decryptApiKey>;

describe('GET /api/requests/[id] - Request Detail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return request details for authenticated user who owns the request', async () => {
    const userId = 'user-123';
    const requestId = 'req-456';

    // Mock session
    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    // Mock database response
    mockPrisma.apiRequest.findUnique.mockResolvedValue({
      id: requestId,
      userId: userId,
      provider: 'OPENAI',
      model: 'gpt-4',
      encryptedPrompt: 'encrypted-prompt-data',
      encryptedResponse: 'encrypted-response-data',
      promptTokens: 100,
      completionTokens: 50,
      totalTokens: 150,
      estimatedCost: '0.003',
      projectTag: 'test-project',
      customTags: ['tag1', 'tag2'],
      source: 'sdk',
      createdAt: new Date('2025-11-25T10:00:00Z'),
    } as any);

    // Mock decryption
    mockDecryptApiKey.mockImplementation((encrypted) => {
      if (encrypted === 'encrypted-prompt-data') return 'What is AI?';
      if (encrypted === 'encrypted-response-data') return 'AI stands for Artificial Intelligence.';
      return '';
    });

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: requestId } });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({
      id: requestId,
      provider: 'OPENAI',
      model: 'gpt-4',
      promptText: 'What is AI?',
      responseText: 'AI stands for Artificial Intelligence.',
      promptTokens: 100,
      completionTokens: 50,
      totalTokens: 150,
      estimatedCost: '0.003',
      projectTag: 'test-project',
      customTags: ['tag1', 'tag2'],
      source: 'sdk',
      createdAt: '2025-11-25T10:00:00.000Z',
    });

    expect(mockDecryptApiKey).toHaveBeenCalledTimes(2);
    expect(mockDecryptApiKey).toHaveBeenCalledWith('encrypted-prompt-data');
    expect(mockDecryptApiKey).toHaveBeenCalledWith('encrypted-response-data');
  });

  it('should return 401 for unauthenticated users', async () => {
    mockGetServerSession.mockResolvedValue(null);

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: 'req-456' } });
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Unauthorized' });
    expect(mockPrisma.apiRequest.findUnique).not.toHaveBeenCalled();
  });

  it('should return 404 for non-existent request', async () => {
    const userId = 'user-123';

    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    mockPrisma.apiRequest.findUnique.mockResolvedValue(null);

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: 'nonexistent' } });
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data).toEqual({ error: 'Request not found' });
  });

  it('should return 403 when user tries to access another user\'s request', async () => {
    const userId = 'user-123';
    const otherUserId = 'user-999';
    const requestId = 'req-456';

    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    // Request belongs to different user
    mockPrisma.apiRequest.findUnique.mockResolvedValue({
      id: requestId,
      userId: otherUserId, // Different user!
      provider: 'OPENAI',
      model: 'gpt-4',
      encryptedPrompt: 'encrypted-prompt-data',
      encryptedResponse: 'encrypted-response-data',
      promptTokens: 100,
      completionTokens: 50,
      totalTokens: 150,
      estimatedCost: '0.003',
      projectTag: null,
      customTags: [],
      source: 'sdk',
      createdAt: new Date(),
    } as any);

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: requestId } });
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data).toEqual({ error: 'Forbidden: You do not have access to this request' });
    expect(mockDecryptApiKey).not.toHaveBeenCalled();
  });

  it('should return 500 when decryption fails', async () => {
    const userId = 'user-123';
    const requestId = 'req-456';

    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    mockPrisma.apiRequest.findUnique.mockResolvedValue({
      id: requestId,
      userId: userId,
      provider: 'OPENAI',
      model: 'gpt-4',
      encryptedPrompt: 'encrypted-prompt-data',
      encryptedResponse: 'encrypted-response-data',
      promptTokens: 100,
      completionTokens: 50,
      totalTokens: 150,
      estimatedCost: '0.003',
      projectTag: null,
      customTags: [],
      source: 'sdk',
      createdAt: new Date(),
    } as any);

    // Mock decryption failure
    mockDecryptApiKey.mockImplementation(() => {
      throw new Error('Decryption failed');
    });

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: requestId } });
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data).toEqual({ error: 'Failed to decrypt request data' });
  });

  it('should handle request with no tags', async () => {
    const userId = 'user-123';
    const requestId = 'req-456';

    mockGetServerSession.mockResolvedValue({
      user: { id: userId, email: 'test@example.com' },
      expires: '2025-12-31',
    });

    mockPrisma.apiRequest.findUnique.mockResolvedValue({
      id: requestId,
      userId: userId,
      provider: 'CLAUDE',
      model: 'claude-3-5-sonnet-20241022',
      encryptedPrompt: 'encrypted-prompt',
      encryptedResponse: 'encrypted-response',
      promptTokens: 200,
      completionTokens: 100,
      totalTokens: 300,
      estimatedCost: '0.0045',
      projectTag: null,
      customTags: [],
      source: 'web',
      createdAt: new Date('2025-11-25T12:00:00Z'),
    } as any);

    mockDecryptApiKey.mockImplementation((encrypted) => {
      if (encrypted === 'encrypted-prompt') return 'Test prompt';
      if (encrypted === 'encrypted-response') return 'Test response';
      return '';
    });

    const mockRequest = {} as NextRequest;
    const response = await GET(mockRequest, { params: { id: requestId } });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.projectTag).toBeNull();
    expect(data.customTags).toEqual([]);
  });
});
