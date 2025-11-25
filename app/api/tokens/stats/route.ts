import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  startOfDay,
  startOfWeek,
  startOfMonth,
  parseISO,
  endOfDay,
} from 'date-fns';

/**
 * GET /api/tokens/stats
 * Get cumulative token usage statistics aggregated by provider
 * Story 4.1: 누적 토큰 사용량 표시
 * Story 4.4: 시간 범위 필터 지원 추가
 */
export async function GET(req: NextRequest) {
  try {
    // Subtask 1.4: Authentication middleware
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Subtask 4.1: range, start, end 파라미터 처리
    const { searchParams } = new URL(req.url);
    const range = searchParams.get('range') || 'all';
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    // Subtask 4.3: date-fns 함수로 날짜 범위 계산
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (range === 'custom' && startParam && endParam) {
      // Subtask 4.5: 날짜 파싱 및 검증
      startDate = startOfDay(parseISO(startParam));
      endDate = endOfDay(parseISO(endParam));
    } else if (range === 'today') {
      startDate = startOfDay(new Date());
      endDate = new Date();
    } else if (range === 'week') {
      startDate = startOfWeek(new Date(), { weekStartsOn: 1 }); // Monday start
      endDate = new Date();
    } else if (range === 'month') {
      startDate = startOfMonth(new Date());
      endDate = new Date();
    }
    // range === 'all' means no date filter

    // Subtask 1.1: Prisma TokenUsage.groupBy() - aggregate by provider
    // Subtask 4.4: Prisma where 절에 createdAt 필터 적용
    const stats = await prisma.tokenUsage.groupBy({
      by: ['provider'],
      where: {
        userId: session.user.id,
        ...(startDate && endDate
          ? {
              date: {
                gte: startDate,
                lte: endDate,
              },
            }
          : {}),
      },
      _sum: {
        totalTokens: true,
        estimatedCost: true,
      },
    });

    // Subtask 1.2: Calculate total tokens and cost
    const totalTokens = stats.reduce(
      (sum, stat) => sum + Number(stat._sum.totalTokens || 0),
      0
    );
    const totalCost = stats.reduce(
      (sum, stat) => sum + Number(stat._sum.estimatedCost || 0),
      0
    );

    // Subtask 1.3: Format response - { totalTokens, totalCost, byProvider[] }
    const byProvider = stats.map((stat) => ({
      provider: stat.provider,
      totalTokens: Number(stat._sum.totalTokens || 0),
      cost: Number(stat._sum.estimatedCost || 0).toFixed(6),
    }));

    return NextResponse.json({
      totalTokens,
      totalCost: totalCost.toFixed(6),
      byProvider,
    });
  } catch (error) {
    console.error('Error fetching token stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch token statistics' },
      { status: 500 }
    );
  }
}
