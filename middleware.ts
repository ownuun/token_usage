import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

/**
 * Middleware for trial expiration access control
 * Story 2.2: 체험 종료 후 접근 제한
 */
export async function middleware(request: NextRequest) {
  try {
    // Get authenticated session
    const session = await getServerSession(authOptions);

    // If no session, let Next.js handle redirect to login
    if (!session?.user?.id) {
      return NextResponse.next();
    }

    // Query user subscription data
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        subscriptionTier: true,
        trialEndsAt: true,
        subscriptionStatus: true,
      },
    });

    // If user not found, proceed (should not happen)
    if (!user) {
      return NextResponse.next();
    }

    // LIFETIME tier users always have access
    if (user.subscriptionTier === 'LIFETIME') {
      return NextResponse.next();
    }

    // Check if FREE_TRIAL and trial has expired
    if (
      user.subscriptionTier === 'FREE_TRIAL' &&
      user.trialEndsAt &&
      user.trialEndsAt < new Date()
    ) {
      // Redirect to trial expired page
      return NextResponse.redirect(
        new URL('/subscription/expired', request.url)
      );
    }

    // Allow access for all other cases
    return NextResponse.next();
  } catch (error) {
    // Log error and allow access (fail open for availability)
    console.error('Middleware error:', error);
    return NextResponse.next();
  }
}

// Apply middleware only to dashboard routes
export const config = {
  matcher: ['/dashboard/:path*'],
};
