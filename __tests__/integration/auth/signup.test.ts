/**
 * Integration tests for POST /api/auth/signup
 * Tests all acceptance criteria for Story 1.1
 */

// Mock Next.js server components completely
jest.mock('next/server', () => {
  // Define mock classes inside the factory function
  class MockNextRequest {
    url: string;
    init: any;

    constructor(url: string, init: any) {
      this.url = url;
      this.init = init;
    }
    async json() {
      return JSON.parse(this.init.body);
    }
  }

  class MockNextResponse {
    static json(data: any, init?: any) {
      return {
        status: init?.status || 200,
        json: async () => data,
        headers: new Map(Object.entries(init?.headers || {})),
      };
    }
  }

  // Make these available globally for tests
  (global as any).MockNextRequest = MockNextRequest;
  (global as any).MockNextResponse = MockNextResponse;

  return {
    __esModule: true,
    NextRequest: MockNextRequest,
    NextResponse: MockNextResponse,
  };
});

import { POST } from '@/app/api/auth/signup/route';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcrypt';

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

describe('POST /api/auth/signup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  /**
   * AC1: 이메일 형식 검증
   */
  describe('Email Format Validation (AC1)', () => {
    it('should reject invalid email format', async () => {
      const invalidEmails = ['invalid-email', 'test@', '@domain.com', 'test@domain'];

      for (const email of invalidEmails) {
        const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ email, password: 'Test1234' }),
        });

        const response = await POST(req as any);
        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.error).toBe('Invalid email format');
      }
    });

    it('should accept valid email format', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: '1',
        email: 'valid@example.com',
        name: null,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(),
      });

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'valid@example.com', password: 'Test1234' }),
      });

      const response = await POST(req as any);

      expect(response.status).toBe(200);
    });
  });

  /**
   * AC2: 비밀번호 강도 검증
   */
  describe('Password Strength Validation (AC2)', () => {
    beforeEach(() => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    });

    it('should reject password shorter than 8 characters', async () => {
      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'Test12' }),
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('at least 8 characters');
    });

    it('should reject password without letters', async () => {
      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: '12345678' }),
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('letters and numbers');
    });

    it('should reject password without numbers', async () => {
      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'TestTest' }),
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toContain('letters and numbers');
    });

    it('should accept valid password (8+ chars, letters + numbers)', async () => {
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        name: null,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(),
      });

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'Test1234' }),
      });

      const response = await POST(req as any);

      expect(response.status).toBe(200);
    });
  });

  /**
   * AC3: 중복 이메일 체크
   */
  describe('Duplicate Email Check (AC3)', () => {
    it('should reject signup with existing email (409)', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: '1',
        email: 'existing@example.com',
      });

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'existing@example.com', password: 'Test1234' }),
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.error).toBe('Email already exists');
    });
  });

  /**
   * AC4: bcrypt 해싱
   */
  describe('bcrypt Password Hashing (AC4)', () => {
    it('should hash password with bcrypt cost factor 12', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const mockCreate = jest.fn().mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        name: null,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(),
      });
      (prisma.user.create as jest.Mock) = mockCreate;

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'Test1234' }),
      });

      await POST(req);

      expect(mockCreate).toHaveBeenCalled();
      const createData = mockCreate.mock.calls[0][0].data;

      // Verify passwordHash is not plaintext
      expect(createData.passwordHash).not.toBe('Test1234');

      // Verify it's a valid bcrypt hash (starts with $2b$12$ for cost factor 12)
      expect(createData.passwordHash).toMatch(/^\$2b\$12\$/);

      // Verify bcrypt.compare works
      const isValid = await bcrypt.compare('Test1234', createData.passwordHash);
      expect(isValid).toBe(true);
    });
  });

  /**
   * AC6: 무료 체험 1일 자동 설정
   */
  describe('Free Trial Setup (AC6)', () => {
    it('should set subscriptionTier to FREE_TRIAL', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const mockCreate = jest.fn().mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        name: null,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(),
      });
      (prisma.user.create as jest.Mock) = mockCreate;

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'Test1234' }),
      });

      await POST(req);

      const createData = mockCreate.mock.calls[0][0].data;
      expect(createData.subscriptionTier).toBe('FREE_TRIAL');
    });

    it('should set trialEndsAt to now() + 1 day (±5 seconds)', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const mockCreate = jest.fn().mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        name: null,
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(),
      });
      (prisma.user.create as jest.Mock) = mockCreate;

      const beforeRequest = Date.now();

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email: 'test@example.com', password: 'Test1234' }),
      });

      await POST(req);

      const afterRequest = Date.now();
      const createData = mockCreate.mock.calls[0][0].data;
      const trialEndsAt = createData.trialEndsAt.getTime();

      const expectedMin = beforeRequest + 24 * 60 * 60 * 1000 - 5000; // -5 seconds
      const expectedMax = afterRequest + 24 * 60 * 60 * 1000 + 5000; // +5 seconds

      expect(trialEndsAt).toBeGreaterThanOrEqual(expectedMin);
      expect(trialEndsAt).toBeLessThanOrEqual(expectedMax);
    });
  });

  /**
   * General API Response Tests
   */
  describe('API Response Format', () => {
    it('should return user object on successful signup', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
        subscriptionTier: 'FREE_TRIAL',
        trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const req = new (global as any).MockNextRequest('http://localhost:3000/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'Test1234',
          name: 'Test User',
        }),
      });

      const response = await POST(req as any);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.user).toMatchObject({
        id: 'test-id',
        email: 'test@example.com',
        name: 'Test User',
        subscriptionTier: 'FREE_TRIAL',
      });
      expect(data.user.trialEndsAt).toBeDefined();
    });
  });
});
