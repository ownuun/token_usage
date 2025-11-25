import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';

/**
 * GET /api/requests/search
 * Search through user's requests by decrypting and matching prompt text
 * Supports pagination, date range, and provider/model filters
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const provider = searchParams.get('provider') || '';
    const model = searchParams.get('model') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';

    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: 'Search query must be at least 2 characters' },
        { status: 400 }
      );
    }

    // Build filters
    const where: any = {
      userId: session.user.id,
    };

    if (provider) {
      where.provider = provider;
    }

    if (model) {
      where.model = model;
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) {
        where.createdAt.gte = new Date(dateFrom);
      }
      if (dateTo) {
        where.createdAt.lte = new Date(dateTo);
      }
    }

    // Fetch a larger batch to search through (since we filter after decryption)
    // We'll fetch 5x the limit to increase chances of getting enough results
    const batchSize = limit * 5;
    const skip = (page - 1) * batchSize;

    const requests = await prisma.apiRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: batchSize,
      select: {
        id: true,
        provider: true,
        model: true,
        encryptedPrompt: true,
        encryptedResponse: true,
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
        estimatedCost: true,
        projectTag: true,
        customTags: true,
        source: true,
        createdAt: true,
      },
    });

    // Decrypt and filter by search query
    const lowerQuery = query.toLowerCase();
    const matchedRequests = [];

    for (const request of requests) {
      try {
        const decryptedPrompt = decryptApiKey(request.encryptedPrompt);
        const decryptedResponse = decryptApiKey(request.encryptedResponse);

        const promptLower = decryptedPrompt.toLowerCase();
        const responseLower = decryptedResponse.toLowerCase();

        // Check if query matches prompt or response
        if (promptLower.includes(lowerQuery) || responseLower.includes(lowerQuery)) {
          // Create preview with highlighting context
          let promptPreview = decryptedPrompt.substring(0, 150);
          const promptMatchIndex = promptLower.indexOf(lowerQuery);

          if (promptMatchIndex !== -1 && promptMatchIndex > 75) {
            // Show context around match
            const start = Math.max(0, promptMatchIndex - 50);
            promptPreview = '...' + decryptedPrompt.substring(start, start + 150);
          }

          if (promptPreview.length < decryptedPrompt.length) {
            promptPreview += '...';
          }

          matchedRequests.push({
            id: request.id,
            provider: request.provider,
            model: request.model,
            promptPreview,
            promptTokens: request.promptTokens,
            completionTokens: request.completionTokens,
            totalTokens: request.totalTokens,
            estimatedCost: request.estimatedCost,
            projectTag: request.projectTag,
            customTags: request.customTags,
            source: request.source,
            createdAt: request.createdAt,
            matchesPrompt: promptLower.includes(lowerQuery),
            matchesResponse: responseLower.includes(lowerQuery),
          });

          // Stop if we have enough results
          if (matchedRequests.length >= limit) {
            break;
          }
        }
      } catch (error) {
        console.error(`Failed to decrypt request ${request.id}:`, error);
        // Skip this request and continue
        continue;
      }
    }

    return NextResponse.json({
      results: matchedRequests,
      query,
      page,
      limit,
      hasMore: matchedRequests.length >= limit,
    });
  } catch (error) {
    console.error('Search failed:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
