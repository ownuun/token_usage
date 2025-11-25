import { NextRequest, NextResponse } from 'next/server';

// Mock dependencies BEFORE imports
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

jest.mock('@/lib/auth', () => ({
  authOptions: {},
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    tokenUsage: {
      groupBy: jest.fn(),
    },
  },
}));

// Now import the mocked modules
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { GET } from './route';

const mockGetServerSession = getServerSession as jest.MockedFunction<
  typeof getServerSession
>;
const mockPrismaGroupBy = prisma.tokenUsage.groupBy as jest.MockedFunction<
  typeof prisma.tokenUsage.groupBy
>;

describe('GET /api/tokens/stats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 when user is not authenticated', async () => {
    // Arrange
    mockGetServerSession.mockResolvedValue(null);
    const req = {} as NextRequest; // Mock request object

    // Act
    const response = await GET(req);
    const data = await response.json();

    // Assert
    expect(response.status).toBe(401);
    expect(data).toEqual({ error: 'Unauthorized' });
    expect(mockPrismaGroupBy).not.toHaveBeenCalled();
  });

  it('should return aggregated token stats by provider', async () => {
    // Arrange
    const mockSession = {
      user: { id: 'user123', email: 'test@example.com' },
    };
    mockGetServerSession.mockResolvedValue(mockSession as any);

    const mockStats = [
      {
        provider: 'OPENAI',
        _sum: {
          totalTokens: 100000,
          estimatedCost: 0.5,
        },
      },
      {
        provider: 'CLAUDE',
        _sum: {
          totalTokens: 50000,
          estimatedCost: 0.25,
        },
      },
    ];
    mockPrismaGroupBy.mockResolvedValue(mockStats as any);

    // Story 4.4: Mock NextRequest with URL containing query params
    const req = {
      url: 'http://localhost:3000/api/tokens/stats?range=all',
    } as NextRequest;

    // Act
    const response = await GET(req);
    const data = await response.json();

    // Assert
    expect(response.status).toBe(200);
    // Story 4.4: where clause no longer filters by date for range=all
    expect(mockPrismaGroupBy).toHaveBeenCalledWith({
      by: ['provider'],
      where: { userId: 'user123' },
      _sum: { totalTokens: true, estimatedCost: true },
    });
    expect(data).toEqual({
      totalTokens: 150000,
      totalCost: '0.750000',
      byProvider: [
        {
          provider: 'OPENAI',
          totalTokens: 100000,
          cost: '0.500000',
        },
        {
          provider: 'CLAUDE',
          totalTokens: 50000,
          cost: '0.250000',
        },
      ],
    });
  });

  it('should handle zero token usage', async () => {
    // Arrange
    const mockSession = {
      user: { id: 'user123', email: 'test@example.com' },
    };
    mockGetServerSession.mockResolvedValue(mockSession as any);
    mockPrismaGroupBy.mockResolvedValue([]);

    const req = {} as NextRequest;

    // Act
    const response = await GET(req);
    const data = await response.json();

    // Assert
    expect(response.status).toBe(200);
    expect(data).toEqual({
      totalTokens: 0,
      totalCost: '0.000000',
      byProvider: [],
    });
  });

  it('should handle null values in aggregation', async () => {
    // Arrange
    const mockSession = {
      user: { id: 'user123', email: 'test@example.com' },
    };
    mockGetServerSession.mockResolvedValue(mockSession as any);

    const mockStats = [
      {
        provider: 'OPENAI',
        _sum: {
          totalTokens: null,
          estimatedCost: null,
        },
      },
    ];
    mockPrismaGroupBy.mockResolvedValue(mockStats as any);

    const req = {} as NextRequest;

    // Act
    const response = await GET(req);
    const data = await response.json();

    // Assert
    expect(response.status).toBe(200);
    expect(data).toEqual({
      totalTokens: 0,
      totalCost: '0.000000',
      byProvider: [
        {
          provider: 'OPENAI',
          totalTokens: 0,
          cost: '0.000000',
        },
      ],
    });
  });

  it('should return 500 on database error', async () => {
    // Arrange
    const mockSession = {
      user: { id: 'user123', email: 'test@example.com' },
    };
    mockGetServerSession.mockResolvedValue(mockSession as any);
    mockPrismaGroupBy.mockRejectedValue(new Error('Database error'));

    const req = {} as NextRequest;

    // Act
    const response = await GET(req);
    const data = await response.json();

    // Assert
    expect(response.status).toBe(500);
    expect(data).toEqual({ error: 'Failed to fetch token statistics' });
  });
});
