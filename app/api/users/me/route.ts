import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { Profession } from '@prisma/client';

/**
 * GET /api/users/me
 * Retrieve authenticated user's profile information
 */
export async function GET() {
  // Check authentication
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Fetch user from database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        profession: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/users/me
 * Update authenticated user's profile information
 */
export async function PATCH(req: Request) {
  // Check authentication
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Parse request body
    const body = await req.json();
    const { name, profession } = body;

    // Build update data object
    const updateData: {
      name?: string;
      profession?: Profession;
    } = {};

    // Validate and add name if provided
    if (name !== undefined) {
      if (typeof name !== 'string') {
        return NextResponse.json(
          { error: 'Name must be a string' },
          { status: 400 }
        );
      }

      if (name.length < 2 || name.length > 50) {
        return NextResponse.json(
          { error: 'Name must be between 2 and 50 characters' },
          { status: 400 }
        );
      }

      updateData.name = name;
    }

    // Validate and add profession if provided
    if (profession !== undefined) {
      // Allow null to clear profession
      if (profession === null) {
        updateData.profession = null;
      } else {
        // Check if profession is a valid Enum value
        const validProfessions: Profession[] = [
          'DEVELOPER',
          'WRITER',
          'MARKETER',
          'DESIGNER',
          'PM',
          'OTHER',
        ];

        if (!validProfessions.includes(profession as Profession)) {
          return NextResponse.json(
            { error: 'Invalid profession. Must be one of: DEVELOPER, WRITER, MARKETER, DESIGNER, PM, OTHER' },
            { status: 400 }
          );
        }

        updateData.profession = profession as Profession;
      }
    }

    // If no fields to update, return current user
    if (Object.keys(updateData).length === 0) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });

      return NextResponse.json(user);
    }

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        profession: true,
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error('Error updating user profile:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/users/me
 * Delete authenticated user's account and all associated data
 */
export async function DELETE() {
  // Check authentication
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Delete user - CASCADE will automatically remove all related data
    // (ApiKey, TokenUsage, TeamMember, PasswordResetToken, etc.)
    await prisma.user.delete({
      where: { id: session.user.id },
    });

    return NextResponse.json(
      { message: 'Account deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting user account:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
