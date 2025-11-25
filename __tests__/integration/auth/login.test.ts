/**
 * Integration tests for NextAuth login (authorize function)
 * Tests all acceptance criteria for Story 1.2
 */

import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';

// Mock NextAuth modules before importing
jest.mock('next-auth', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    GET: jest.fn(),
    POST: jest.fn(),
  })),
}));

jest.mock('next-auth/providers/credentials', () => {
  return {
    __esModule: true,
    default: jest.fn((config: any) => ({
      ...config,
      type: 'credentials',
      id: 'credentials',
      name: 'Credentials',
    })),
  };
});

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe('NextAuth Login Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Test authorize function directly by extracting it from authOptions
  const getAuthorizeFunction = async () => {
    const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');
    const credentialsProvider = authOptions.providers.find(
      (provider: any) => provider.id === 'credentials' || provider.name === 'Credentials'
    );
    return credentialsProvider?.authorize;
  };

  /**
   * AC1: 이메일/비밀번호 검증 성공
   */
  describe('Email/Password Validation (AC1)', () => {
    it('should successfully login with valid email and password', async () => {
      const hashedPassword = await bcrypt.hash('Test1234', 12);

      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
        passwordHash: hashedPassword,
      });

      (prisma.user.update as jest.Mock).mockResolvedValue({
        id: 'test-id',
        lastLoginAt: new Date(),
      });

      const authorize = await getAuthorizeFunction();

      const result = await authorize?.(
        {
          email: 'test@example.com',
          password: 'Test1234',
        },
        {} as any
      );

      expect(result).toEqual({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
      });
    });
  });

  /**
   * AC2: 잘못된 인증정보 처리
   */
  describe('Invalid Credentials Handling (AC2)', () => {
    it('should reject login with non-existent email', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const authorize = await getAuthorizeFunction();

      await expect(
        authorize?.(
          {
            email: 'nonexistent@example.com',
            password: 'Test1234',
          },
          {} as any
        )
      ).rejects.toThrow('Invalid credentials');
    });

    it('should reject login with incorrect password', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPassword1', 12);

      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
        passwordHash: hashedPassword,
      });

      const authorize = await getAuthorizeFunction();

      await expect(
        authorize?.(
          {
            email: 'test@example.com',
            password: 'WrongPassword1',
          },
          {} as any
        )
      ).rejects.toThrow('Invalid credentials');
    });

    it('should reject login with missing credentials', async () => {
      const authorize = await getAuthorizeFunction();

      await expect(
        authorize?.(
          {
            email: '',
            password: '',
          },
          {} as any
        )
      ).rejects.toThrow('Invalid credentials');
    });
  });

  /**
   * AC3: JWT 토큰 발급
   */
  describe('JWT Token Generation (AC3)', () => {
    it('should have JWT session strategy configured', async () => {
      const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');

      expect(authOptions.session?.strategy).toBe('jwt');
      expect(authOptions.session?.maxAge).toBe(24 * 60 * 60); // 24 hours
    });
  });

  /**
   * AC4: Secure HTTP-only 쿠키 설정
   */
  describe('Secure HTTP-only Cookie Configuration (AC4)', () => {
    it('should configure secure HTTP-only cookies', async () => {
      const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');
      const cookieOptions = authOptions.cookies?.sessionToken?.options;

      expect(cookieOptions?.httpOnly).toBe(true);
      expect(cookieOptions?.sameSite).toBe('lax');
      expect(cookieOptions?.path).toBe('/');
      // secure is true in production, false in development
      expect(cookieOptions?.secure).toBe(process.env.NODE_ENV === 'production');
    });
  });

  /**
   * AC5: lastLoginAt 업데이트
   */
  describe('lastLoginAt Update (AC5)', () => {
    it('should update lastLoginAt on successful login', async () => {
      const hashedPassword = await bcrypt.hash('Test1234', 12);
      const beforeLogin = Date.now();

      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
        passwordHash: hashedPassword,
      });

      const mockUpdate = jest.fn().mockResolvedValue({
        id: 'test-id',
        lastLoginAt: new Date(),
      });
      (prisma.user.update as jest.Mock) = mockUpdate;

      const authorize = await getAuthorizeFunction();

      await authorize?.(
        {
          email: 'test@example.com',
          password: 'Test1234',
        },
        {} as any
      );

      const afterLogin = Date.now();

      expect(mockUpdate).toHaveBeenCalledWith({
        where: { id: 'test-id' },
        data: { lastLoginAt: expect.any(Date) },
      });

      const updateCall = mockUpdate.mock.calls[0][0];
      const lastLoginAt = updateCall.data.lastLoginAt.getTime();

      // Verify lastLoginAt is within ±5 seconds of now
      expect(lastLoginAt).toBeGreaterThanOrEqual(beforeLogin - 5000);
      expect(lastLoginAt).toBeLessThanOrEqual(afterLogin + 5000);
    });
  });

  /**
   * JWT and Session Callbacks
   */
  describe('JWT and Session Callbacks', () => {
    it('should add user info to JWT token', async () => {
      const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');

      const mockUser = {
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
      };

      const token = await authOptions.callbacks?.jwt?.({
        token: {},
        user: mockUser,
        account: null,
        profile: undefined,
        trigger: 'signIn',
        isNewUser: false,
        session: undefined,
      });

      expect(token).toMatchObject({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
      });
    });

    it('should add token info to session', async () => {
      const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');

      const mockToken = {
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
      };

      const session = await authOptions.callbacks?.session?.({
        session: { user: {}, expires: '' },
        token: mockToken,
        user: undefined as any,
        newSession: undefined,
        trigger: 'update',
      });

      expect(session?.user).toEqual({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
      });
    });
  });
});
