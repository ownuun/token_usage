import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/requests/tags
 * Get all unique tags with usage count
 * Story 3A.6: 태그 관리 - 자동완성 및 통계
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch all requests with tags
    const requests = await prisma.apiRequest.findMany({
      where: {
        userId: session.user.id,
        customTags: { isEmpty: false },
      },
      select: {
        customTags: true,
        totalTokens: true,
        estimatedCost: true,
      },
    });

    // Aggregate tag statistics
    const tagStats = new Map<
      string,
      {
        tag: string;
        count: number;
        totalTokens: number;
        totalCost: number;
      }
    >();

    for (const req of requests) {
      for (const tag of req.customTags) {
        const existing = tagStats.get(tag);
        if (existing) {
          existing.count += 1;
          existing.totalTokens += req.totalTokens;
          existing.totalCost += Number(req.estimatedCost);
        } else {
          tagStats.set(tag, {
            tag,
            count: 1,
            totalTokens: req.totalTokens,
            totalCost: Number(req.estimatedCost),
          });
        }
      }
    }

    // Convert to array and sort by frequency
    const tags = Array.from(tagStats.values())
      .map((stat) => ({
        tag: stat.tag,
        count: stat.count,
        totalTokens: stat.totalTokens,
        totalCost: stat.totalCost.toFixed(6),
      }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({ tags });
  } catch (error) {
    console.error('Error fetching tags:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    );
  }
}
