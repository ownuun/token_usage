import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { encryptApiKey, decryptApiKey } from '@/lib/crypto';

/**
 * GET /api/requests
 * List user's API requests with pagination
 * Requires user authentication
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;
    const projectTag = searchParams.get('projectTag');

    // Build where clause
    const whereClause: {
      userId: string;
      projectTag?: string;
    } = { userId: session.user.id };

    if (projectTag) {
      whereClause.projectTag = projectTag;
    }

    // Fetch requests with pagination
    const [requests, total] = await Promise.all([
      prisma.apiRequest.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          provider: true,
          model: true,
          encryptedPrompt: true,
          promptTokens: true,
          completionTokens: true,
          totalTokens: true,
          estimatedCost: true,
          projectTag: true,
          customTags: true,
          source: true,
          createdAt: true,
        },
      }),
      prisma.apiRequest.count({
        where: whereClause,
      }),
    ]);

    // Decrypt and preview prompts
    const requestsWithPreview = requests.map((req: typeof requests[number]) => {
      try {
        const decryptedPrompt = decryptApiKey(req.encryptedPrompt);
        const promptPreview = decryptedPrompt.substring(0, 100);

        return {
          id: req.id,
          provider: req.provider,
          model: req.model,
          promptPreview: promptPreview + (decryptedPrompt.length > 100 ? '...' : ''),
          promptTokens: req.promptTokens,
          completionTokens: req.completionTokens,
          totalTokens: req.totalTokens,
          estimatedCost: req.estimatedCost,
          projectTag: req.projectTag,
          customTags: req.customTags,
          source: req.source,
          createdAt: req.createdAt,
        };
      } catch (error) {
        console.error('Failed to decrypt prompt:', error);
        return {
          ...req,
          promptPreview: '[Decryption error]',
          encryptedPrompt: undefined,
        };
      }
    });

    return NextResponse.json({
      requests: requestsWithPreview,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Failed to fetch requests:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/requests
 * Record AI API requests from SDK/plugins
 * Requires tracking key authentication
 */
export async function POST(req: NextRequest) {
  try {
    // Extract tracking key from Authorization header
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing or invalid Authorization header' },
        { status: 401 }
      );
    }

    const trackingKey = authHeader.substring(7); // Remove 'Bearer '

    // Validate tracking key and get userId
    const trackingKeyRecord = await prisma.trackingKey.findUnique({
      where: { key: trackingKey },
      select: { userId: true, isActive: true },
    });

    if (!trackingKeyRecord) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid tracking key' },
        { status: 401 }
      );
    }

    if (!trackingKeyRecord.isActive) {
      return NextResponse.json(
        { error: 'Forbidden: Tracking key is inactive' },
        { status: 403 }
      );
    }

    const userId = trackingKeyRecord.userId;

    // Parse request body
    const body = await req.json();
    const {
      provider,
      model,
      promptText,
      responseText,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCost,
      projectTag,
      customTags,
      source = 'sdk',
    } = body;

    // Validate required fields
    if (!provider || !model || !promptText || !responseText) {
      return NextResponse.json(
        { error: 'Bad Request: Missing required fields (provider, model, promptText, responseText)' },
        { status: 400 }
      );
    }

    if (promptTokens === undefined || completionTokens === undefined || totalTokens === undefined) {
      return NextResponse.json(
        { error: 'Bad Request: Missing token counts' },
        { status: 400 }
      );
    }

    // Encrypt prompt and response
    const encryptedPrompt = encryptApiKey(promptText);
    const encryptedResponse = encryptApiKey(responseText);

    // Start transaction for atomic operations
    const result = await prisma.$transaction(async (tx) => {
      // Create API request record
      const apiRequest = await tx.apiRequest.create({
        data: {
          userId,
          provider,
          model,
          encryptedPrompt,
          encryptedResponse,
          promptTokens,
          completionTokens,
          totalTokens,
          estimatedCost,
          projectTag,
          customTags: customTags || [],
          source,
        },
        select: {
          id: true,
          createdAt: true,
        },
      });

      // Update or create TokenUsage aggregation
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      await tx.tokenUsage.upsert({
        where: {
          userId_provider_model_date: {
            userId,
            provider,
            model,
            date: today,
          },
        },
        update: {
          inputTokens: {
            increment: BigInt(promptTokens),
          },
          outputTokens: {
            increment: BigInt(completionTokens),
          },
          totalTokens: {
            increment: BigInt(totalTokens),
          },
          estimatedCost: {
            increment: estimatedCost,
          },
        },
        create: {
          userId,
          provider,
          model,
          date: today,
          inputTokens: BigInt(promptTokens),
          outputTokens: BigInt(completionTokens),
          totalTokens: BigInt(totalTokens),
          estimatedCost,
        },
      });

      return apiRequest;
    });

    return NextResponse.json(
      {
        success: true,
        requestId: result.id,
        timestamp: result.createdAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Request recording error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error: Failed to record request' },
      { status: 500 }
    );
  }
}
