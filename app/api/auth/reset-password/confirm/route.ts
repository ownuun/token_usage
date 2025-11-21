import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

/**
 * POST /api/auth/reset-password/confirm
 * Confirm password reset with token and set new password
 */
export async function POST(req: Request) {
  try {
    const { token, newPassword } = await req.json();

    // Validate inputs
    if (!token || typeof token !== 'string') {
      return NextResponse.json(
        { error: '유효하지 않은 재설정 링크입니다' },
        { status: 400 }
      );
    }

    if (!newPassword || typeof newPassword !== 'string') {
      return NextResponse.json(
        { error: '새 비밀번호를 입력해주세요' },
        { status: 400 }
      );
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: '비밀번호는 최소 8자 이상이어야 합니다' },
        { status: 400 }
      );
    }

    if (!/[A-Za-z]/.test(newPassword)) {
      return NextResponse.json(
        { error: '비밀번호에 영문이 포함되어야 합니다' },
        { status: 400 }
      );
    }

    if (!/\d/.test(newPassword)) {
      return NextResponse.json(
        { error: '비밀번호에 숫자가 포함되어야 합니다' },
        { status: 400 }
      );
    }

    // Hash the token to match database storage
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Find reset token in database
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: hashedToken },
      include: { user: true },
    });

    // Check if token exists
    if (!resetToken) {
      return NextResponse.json(
        { error: '유효하지 않거나 만료된 링크입니다' },
        { status: 400 }
      );
    }

    // Check if token is expired
    if (new Date() > resetToken.expiresAt) {
      // Delete expired token
      await prisma.passwordResetToken.delete({
        where: { id: resetToken.id },
      });

      return NextResponse.json(
        { error: '재설정 링크가 만료되었습니다. 다시 요청해주세요.' },
        { status: 400 }
      );
    }

    // Hash new password with bcrypt (cost factor: 12)
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Update user password and delete reset token (prevent reuse)
    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.delete({
        where: { id: resetToken.id },
      }),
    ]);

    return NextResponse.json({
      message: '비밀번호가 성공적으로 변경되었습니다. 새 비밀번호로 로그인하세요.',
    });
  } catch (error) {
    console.error('Password reset confirm error:', error);

    return NextResponse.json(
      { error: '비밀번호 재설정 중 오류가 발생했습니다' },
      { status: 500 }
    );
  }
}
