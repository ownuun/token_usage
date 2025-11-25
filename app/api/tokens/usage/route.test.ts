/**
 * Tests for GET /api/tokens/usage
 * Story 4.2: 일별/월별 사용량 그래프
 * Subtask 4.1: API 엔드포인트 단위 테스트
 */

import { NextRequest } from 'next/server';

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
      findMany: jest.fn(),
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
const mockPrismaFindMany = prisma.tokenUsage.findMany as jest.MockedFunction<
  typeof prisma.tokenUsage.findMany
>;

describe('GET /api/tokens/usage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication', () => {
    it('should return 401 if not authenticated', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);
      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
      expect(mockPrismaFindMany).not.toHaveBeenCalled();
    });

    it('should return 401 if session has no user', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({ user: null } as any);
      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
      expect(mockPrismaFindMany).not.toHaveBeenCalled();
    });
  });

  describe('Date Range Filtering - 30days', () => {
    it('should query TokenUsage with correct date range for 30days', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([
        {
          id: '1',
          userId: mockUserId,
          provider: 'anthropic',
          model: 'claude-3',
          date: new Date('2025-01-15'),
          inputTokens: BigInt(1000),
          outputTokens: BigInt(2000),
          totalTokens: BigInt(3000),
          estimatedCost: 0.05,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      await GET(request);

      // Assert
      expect(mockPrismaFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: mockUserId,
            date: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
          orderBy: { date: 'asc' },
        })
      );

      // Verify date range is approximately 30 days
      const callArgs = mockPrismaFindMany.mock.calls[0][0];
      const startDate = callArgs.where.date.gte;
      const endDate = callArgs.where.date.lte;
      const daysDiff = Math.round(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      expect(daysDiff).toBe(30);
    });
  });

  describe('Date Range Filtering - 12months', () => {
    it('should query TokenUsage with correct date range for 12months', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([]);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=12months',
      } as NextRequest;

      // Act
      await GET(request);

      // Assert
      expect(mockPrismaFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: mockUserId,
            date: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        })
      );

      // Verify date range is approximately 12 months (365 days)
      const callArgs = mockPrismaFindMany.mock.calls[0][0];
      const startDate = callArgs.where.date.gte;
      const endDate = callArgs.where.date.lte;
      const daysDiff = Math.round(
        (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      expect(daysDiff).toBeGreaterThanOrEqual(350); // ~12 months
      expect(daysDiff).toBeLessThanOrEqual(370);
    });
  });

  describe('Date Grouping Logic', () => {
    it('should group by date (yyyy-MM-dd) for 30days range', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([
        {
          id: '1',
          userId: mockUserId,
          provider: 'anthropic',
          model: 'claude-3',
          date: new Date('2025-01-15'),
          inputTokens: BigInt(1000),
          outputTokens: BigInt(2000),
          totalTokens: BigInt(3000),
          estimatedCost: 0.05,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          userId: mockUserId,
          provider: 'openai',
          model: 'gpt-4',
          date: new Date('2025-01-15'),
          inputTokens: BigInt(500),
          outputTokens: BigInt(1000),
          totalTokens: BigInt(1500),
          estimatedCost: 0.03,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.range).toBe('30days');
      expect(data.data).toHaveLength(1); // Same date should be grouped
      expect(data.data[0]).toEqual({
        date: '2025-01-15',
        totalTokens: 4500, // 3000 + 1500
        cost: 0.08, // 0.05 + 0.03
      });
    });

    it('should group by month (yyyy-MM) for 12months range', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([
        {
          id: '1',
          userId: mockUserId,
          provider: 'anthropic',
          model: 'claude-3',
          date: new Date('2025-01-15'),
          inputTokens: BigInt(1000),
          outputTokens: BigInt(2000),
          totalTokens: BigInt(3000),
          estimatedCost: 0.05,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          userId: mockUserId,
          provider: 'openai',
          model: 'gpt-4',
          date: new Date('2025-01-25'),
          inputTokens: BigInt(500),
          outputTokens: BigInt(1000),
          totalTokens: BigInt(1500),
          estimatedCost: 0.03,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '3',
          userId: mockUserId,
          provider: 'anthropic',
          model: 'claude-3',
          date: new Date('2025-02-10'),
          inputTokens: BigInt(2000),
          outputTokens: BigInt(3000),
          totalTokens: BigInt(5000),
          estimatedCost: 0.08,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=12months',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.range).toBe('12months');
      expect(data.data).toHaveLength(2); // 2 different months
      expect(data.data).toContainEqual({
        date: '2025-01',
        totalTokens: 4500, // 3000 + 1500
        cost: 0.08, // 0.05 + 0.03
      });
      expect(data.data).toContainEqual({
        date: '2025-02',
        totalTokens: 5000,
        cost: 0.08,
      });
    });
  });

  describe('Response Format', () => {
    it('should return correct response format', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([
        {
          id: '1',
          userId: mockUserId,
          provider: 'anthropic',
          model: 'claude-3',
          date: new Date('2025-01-15'),
          inputTokens: BigInt(1000),
          outputTokens: BigInt(2000),
          totalTokens: BigInt(3000),
          estimatedCost: 0.05,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ] as any);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('data');
      expect(data).toHaveProperty('range');
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.data[0]).toHaveProperty('date');
      expect(data.data[0]).toHaveProperty('totalTokens');
      expect(data.data[0]).toHaveProperty('cost');
    });

    it('should return empty array when no data available', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockResolvedValue([]);

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.data).toEqual([]);
      expect(data.range).toBe('30days');
    });
  });

  describe('Error Handling', () => {
    it('should return 500 on database error', async () => {
      // Arrange
      const mockUserId = 'user-123';
      mockGetServerSession.mockResolvedValue({
        user: { id: mockUserId, email: 'test@example.com' },
      } as any);

      mockPrismaFindMany.mockRejectedValue(new Error('Database error'));

      const request = {
        url: 'http://localhost:3000/api/tokens/usage?range=30days',
      } as NextRequest;

      // Act
      const response = await GET(request);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to fetch token usage');
    });
  });
});
