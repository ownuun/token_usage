import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * POST /api/api-keys/:id/toggle
 * Toggle the isActive status of an API key
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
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
      select: { userId: true, isActive: true },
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

    // Toggle isActive
    const updated = await prisma.apiKey.update({
      where: { id: params.id },
      data: { isActive: !existingKey.isActive },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: `API key ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      isActive: updated.isActive,
      apiKey: updated,
    });
  } catch (error) {
    console.error('API key toggle error:', error);
    return NextResponse.json(
      { error: 'Failed to toggle API key status' },
      { status: 500 }
    );
  }
}
