import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/email';
import crypto from 'crypto';

/**
 * POST /api/auth/reset-password/request
 * Request password reset by email
 *
 * Security: Always returns 200 OK regardless of email existence
 * to prevent email enumeration attacks
 */
export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    // Validate email format
    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // SECURITY: Always respond with success, even if user doesn't exist
    // This prevents email enumeration attacks
    if (!user) {
      // Still return success to hide whether email exists
      return NextResponse.json({
        message: '비밀번호 재설정 링크가 이메일로 전송되었습니다. 받은 편지함을 확인하세요.',
      });
    }

    // Generate secure random token
    const resetToken = crypto.randomBytes(32).toString('base64url');

    // Hash token for database storage (SHA-256)
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Token expires in 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Delete any existing reset tokens for this user
    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    // Store hashed token in database
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: hashedToken,
        expiresAt,
      },
    });

    // Send password reset email
    // Note: In development, this logs to console
    // In production, this sends via Resend
    await sendPasswordResetEmail({
      email: user.email,
      resetToken, // Send unhashed token via email
    });

    // Always return success message (security)
    return NextResponse.json({
      message: '비밀번호 재설정 링크가 이메일로 전송되었습니다. 받은 편지함을 확인하세요.',
    });
  } catch (error) {
    console.error('Password reset request error:', error);

    // Even on error, return generic success message (security)
    // Don't leak information about system errors
    return NextResponse.json({
      message: '비밀번호 재설정 링크가 이메일로 전송되었습니다. 받은 편지함을 확인하세요.',
    });
  }
}
