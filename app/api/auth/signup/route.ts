import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name } = body;

    // Validation: Email format
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validation: Password strength (minimum 8 characters, letters and numbers)
    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters with letters and numbers' },
        { status: 400 }
      );
    }

    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters with letters and numbers' },
        { status: 400 }
      );
    }

    // Check for existing email
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 409 }
      );
    }

    // Hash password with bcrypt (cost factor: 12)
    const passwordHash = await bcrypt.hash(password, 12);

    // Calculate trial end date (now + 1 day)
    const trialEndsAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Create user with FREE_TRIAL subscription
    const user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        passwordHash,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt,
      },
      select: {
        id: true,
        email: true,
        name: true,
        subscriptionTier: true,
        trialEndsAt: true,
      },
    });

    return NextResponse.json(
      { user },
      { status: 200 }
    );
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
