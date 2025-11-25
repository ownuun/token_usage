import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { encryptApiKey } from '@/lib/crypto';
import { validateApiKey } from '@/lib/api-key-validator';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * PATCH /api/api-keys/:id
 * Update an existing API key
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await req.json();
    const { apiKey, nickname } = body;

    // Validate required fields
    if (!apiKey || apiKey.trim().length < 10) {
      return NextResponse.json(
        { error: 'Valid API key is required' },
        { status: 400 }
      );
    }

    // Check if key exists and verify ownership
    const existingKey = await prisma.apiKey.findUnique({
      where: { id: params.id },
      select: { userId: true, provider: true },
    });

    if (!existingKey) {
      return NextResponse.json(
        { error: 'API key not found' },
        { status: 404 }
      );
    }

    if (existingKey.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Validate new API key
    const validation = await validateApiKey(existingKey.provider, apiKey.trim());

    if (!validation.valid) {
      return NextResponse.json(
        {
          error: validation.error || 'API key validation failed',
          details: validation.details,
        },
        { status: 400 }
      );
    }

    // Encrypt and update
    const encryptedKey = encryptApiKey(apiKey.trim());

    const updated = await prisma.apiKey.update({
      where: { id: params.id },
      data: {
        encryptedKey,
        nickname: nickname?.trim() || null,
        updatedAt: new Date(),
      },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: 'API key updated successfully',
      apiKey: updated,
    });
  } catch (error) {
    console.error('API key update error:', error);
    return NextResponse.json(
      { error: 'Failed to update API key' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/api-keys/:id
 * Delete an API key
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if key exists and verify ownership
    const existingKey = await prisma.apiKey.findUnique({
      where: { id: params.id },
      select: { userId: true },
    });

    if (!existingKey) {
      return NextResponse.json(
        { error: 'API key not found' },
        { status: 404 }
      );
    }

    if (existingKey.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Delete the key
    await prisma.apiKey.delete({
      where: { id: params.id },
    });

    return NextResponse.json({}, { status: 204 });
  } catch (error) {
    console.error('API key deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete API key' },
      { status: 500 }
    );
  }
}
