import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/requests/:id
 * Get detailed view of a specific API request
 * Requires user authentication and ownership
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch request details
    const request = await prisma.apiRequest.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        userId: true,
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

    if (!request) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    // Check ownership
    if (request.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have access to this request' },
        { status: 403 }
      );
    }

    // Decrypt prompt and response
    try {
      const decryptedPrompt = decryptApiKey(request.encryptedPrompt);
      const decryptedResponse = decryptApiKey(request.encryptedResponse);

      return NextResponse.json({
        id: request.id,
        provider: request.provider,
        model: request.model,
        promptText: decryptedPrompt,
        responseText: decryptedResponse,
        promptTokens: request.promptTokens,
        completionTokens: request.completionTokens,
        totalTokens: request.totalTokens,
        estimatedCost: request.estimatedCost,
        projectTag: request.projectTag,
        customTags: request.customTags,
        source: request.source,
        createdAt: request.createdAt,
      });
    } catch (error) {
      console.error('Failed to decrypt request data:', error);
      return NextResponse.json(
        { error: 'Failed to decrypt request data' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Failed to fetch request details:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
