import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

/**
 * Middleware for trial expiration access control
 * Story 2.2: 체험 종료 후 접근 제한
 *
 * Note: Middleware runs in Edge Runtime, so we use JWT token
 * instead of database queries. Subscription info is stored in JWT.
 */
export async function middleware(request: NextRequest) {
  try {
    // Get JWT token (works in Edge Runtime)
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    // If no token, let Next.js handle redirect to login
    if (!token) {
      return NextResponse.next();
    }

    // Check subscription info from JWT token
    const subscriptionTier = token.subscriptionTier as string | undefined;
    const trialEndsAt = token.trialEndsAt as string | undefined;

    // LIFETIME tier users always have access
    if (subscriptionTier === 'LIFETIME') {
      return NextResponse.next();
    }

    // Check if FREE_TRIAL and trial has expired
    if (
      subscriptionTier === 'FREE_TRIAL' &&
      trialEndsAt &&
      new Date(trialEndsAt) < new Date()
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
