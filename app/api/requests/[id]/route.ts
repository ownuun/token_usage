import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';

/**
 * GET /api/requests/:id
 * Returns decrypted request detail for the owner
 * Story 3A.3: 요청 상세 보기
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;
    const request = await prisma.apiRequest.findUnique({
      where: { id },
    });

    if (!request) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (request.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have access to this request' },
        { status: 403 }
      );
    }

    try {
      const promptText = decryptApiKey(request.encryptedPrompt);
      const responseText = decryptApiKey(request.encryptedResponse);

      return NextResponse.json({
        id: request.id,
        provider: request.provider,
        model: request.model,
        promptText,
        responseText,
        promptTokens: request.promptTokens,
        completionTokens: request.completionTokens,
        totalTokens: request.totalTokens,
        estimatedCost: request.estimatedCost,
        projectTag: request.projectTag,
        customTags: request.customTags,
        source: request.source,
        createdAt: request.createdAt.toISOString(),
      });
    } catch (error) {
      console.error('Request detail decryption error:', error);
      return NextResponse.json(
        { error: 'Failed to decrypt request data' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Request detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch request detail' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/requests/:id
 * Update request customTags
 * Story 3A.6: 태그 관리
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { customTags } = body;

    if (!Array.isArray(customTags)) {
      return NextResponse.json(
        { error: 'customTags must be an array' },
        { status: 400 }
      );
    }

    // Verify ownership
    const request = await prisma.apiRequest.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!request) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 });
    }

    if (request.userId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Update tags
    const updated = await prisma.apiRequest.update({
      where: { id },
      data: { customTags },
      select: {
        id: true,
        customTags: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating tags:', error);
    return NextResponse.json(
      { error: 'Failed to update tags' },
      { status: 500 }
    );
  }
}
