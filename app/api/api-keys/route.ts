import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { encryptApiKey } from '@/lib/crypto';
import { validateApiKey } from '@/lib/api-key-validator';

// Allowed provider values
const VALID_PROVIDERS = ['CLAUDE', 'OPENAI', 'GEMINI', 'ANTHROPIC'] as const;
type Provider = typeof VALID_PROVIDERS[number];

interface CreateApiKeyRequest {
  provider: string;
  apiKey: string;
  nickname?: string;
}

export async function POST(req: NextRequest) {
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
    const body: CreateApiKeyRequest = await req.json();
    const { provider, apiKey, nickname } = body;

    // Validate required fields
    if (!provider || !apiKey) {
      return NextResponse.json(
        { error: 'Provider and apiKey are required' },
        { status: 400 }
      );
    }

    // Validate provider
    if (!VALID_PROVIDERS.includes(provider as Provider)) {
      return NextResponse.json(
        { error: `Invalid provider. Must be one of: ${VALID_PROVIDERS.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate API key format (basic check)
    if (apiKey.trim().length < 10) {
      return NextResponse.json(
        { error: 'API key is too short' },
        { status: 400 }
      );
    }

    // Validate API key with provider before storing
    const validationResult = await validateApiKey(provider as Provider, apiKey.trim());

    if (!validationResult.valid) {
      return NextResponse.json(
        {
          error: validationResult.error || 'API key validation failed',
          details: validationResult.details
        },
        { status: 400 }
      );
    }

    // Encrypt API key
    const encryptedKey = encryptApiKey(apiKey.trim());

    // Save to database
    const apiKeyRecord = await prisma.apiKey.create({
      data: {
        userId: session.user.id,
        provider: provider as Provider,
        encryptedKey,
        nickname: nickname?.trim() || null,
        isActive: true,
      },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        message: 'API key registered successfully',
        apiKey: apiKeyRecord,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API key registration error:', error);

    // Handle unique constraint violations
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'An API key for this provider already exists' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to register API key' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Fetch user's API keys
    const apiKeys = await prisma.apiKey.findMany({
      where: {
        userId: session.user.id,
      },
      select: {
        id: true,
        provider: true,
        nickname: true,
        isActive: true,
        lastSyncedAt: true,
        createdAt: true,
        updatedAt: true,
        // Note: Do NOT return encryptedKey to client
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ apiKeys });
  } catch (error) {
    console.error('API keys fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch API keys' },
      { status: 500 }
    );
  }
}
