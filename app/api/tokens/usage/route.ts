import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  subDays,
  subMonths,
  format,
  startOfDay,
  startOfWeek,
  startOfMonth,
  parseISO,
  endOfDay,
} from 'date-fns';

/**
 * GET /api/tokens/usage
 * Get token usage over time with date range filtering
 * Story 4.2: 일별/월별 사용량 그래프
 * Story 4.4: 시간 범위 필터 지원 추가
 */
export async function GET(req: NextRequest) {
  try {
    // Subtask 1.5: Authentication middleware
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Subtask 1.1: Query parameter 처리
    // Subtask 4.1: range, start, end 파라미터 처리
    const { searchParams } = new URL(req.url);
    const range = searchParams.get('range') || '30days';
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    // Subtask 4.3: date-fns 함수로 날짜 범위 계산
    let startDate: Date;
    let endDate = new Date();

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
    } else if (range === 'all') {
      // Get all data - set startDate to a very old date
      startDate = new Date(2000, 0, 1);
    } else if (range === '30days') {
      startDate = subDays(endDate, 30);
    } else if (range === '12months') {
      startDate = subMonths(endDate, 12);
    } else {
      // Default to 30days
      startDate = subDays(endDate, 30);
    }

    // Subtask 1.2: Prisma TokenUsage.findMany() - date 범위 필터
    const usage = await prisma.tokenUsage.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Subtask 1.3: 일별/월별 그룹화 로직 (date-fns 사용)
    const groupBy = range === '30days' ? 'date' : 'month';
    const grouped = usage.reduce(
      (acc, item) => {
        const key =
          groupBy === 'date'
            ? format(item.date, 'yyyy-MM-dd')
            : format(item.date, 'yyyy-MM');

        if (!acc[key]) {
          acc[key] = { date: key, totalTokens: 0, cost: 0 };
        }
        acc[key].totalTokens += Number(item.totalTokens);
        acc[key].cost += Number(item.estimatedCost);
        return acc;
      },
      {} as Record<string, { date: string; totalTokens: number; cost: number }>
    );

    // Subtask 1.4: 응답 형식
    return NextResponse.json({
      data: Object.values(grouped),
      range,
    });
  } catch (error) {
    console.error('Error fetching token usage:', error);
    return NextResponse.json(
      { error: 'Failed to fetch token usage' },
      { status: 500 }
    );
  }
}
