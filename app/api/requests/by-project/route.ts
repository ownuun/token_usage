import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/requests/by-project
 * Group API requests by project tag with aggregated statistics
 * Story 3A.5: 프로젝트별 그룹화
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all requests grouped by project
    const requests = await prisma.apiRequest.findMany({
      where: {
        userId: session.user.id,
        projectTag: { not: null },
      },
      select: {
        projectTag: true,
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
        estimatedCost: true,
        provider: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group by project tag
    const projectMap = new Map<
      string,
      {
        projectTag: string;
        totalRequests: number;
        totalTokens: number;
        totalCost: number;
        providers: Set<string>;
        lastUsed: Date;
      }
    >();

    for (const req of requests) {
      const tag = req.projectTag!;
      const existing = projectMap.get(tag);

      if (existing) {
        existing.totalRequests += 1;
        existing.totalTokens += req.totalTokens;
        existing.totalCost += Number(req.estimatedCost);
        existing.providers.add(req.provider);
        if (req.createdAt > existing.lastUsed) {
          existing.lastUsed = req.createdAt;
        }
      } else {
        projectMap.set(tag, {
          projectTag: tag,
          totalRequests: 1,
          totalTokens: req.totalTokens,
          totalCost: Number(req.estimatedCost),
          providers: new Set([req.provider]),
          lastUsed: req.createdAt,
        });
      }
    }

    // Convert to array and format
    const projects = Array.from(projectMap.values())
      .map((p) => ({
        projectTag: p.projectTag,
        totalRequests: p.totalRequests,
        totalTokens: p.totalTokens,
        totalCost: p.totalCost.toFixed(6),
        providers: Array.from(p.providers),
        lastUsed: p.lastUsed,
      }))
      .sort((a, b) => b.totalTokens - a.totalTokens); // Sort by token usage

    return NextResponse.json({
      projects,
      total: projects.length,
    });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}
