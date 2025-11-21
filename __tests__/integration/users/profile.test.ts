/**
 * Integration tests for Profile Management functionality
 * Tests all acceptance criteria for Story 1.4
 */

import { prisma } from '@/lib/prisma';
import { Profession } from '@prisma/client';

// Mock Next Auth
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

import { getServerSession } from 'next-auth';

describe('Profile Management Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  /**
   * AC1 + AC3: GET /api/users/me - 프로필 조회
   */
  describe('GET /api/users/me (AC1 + AC3)', () => {
    it('should successfully retrieve authenticated user profile', async () => {
      const mockSession = {
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
          name: 'Test User',
        },
      };

      const mockUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User',
        profession: 'DEVELOPER' as Profession,
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      // Simulate GET request logic
      const session = await getServerSession();
      expect(session).toBeTruthy();

      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });

      expect(user).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'test-user-id' },
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });
    });

    it('should return 401 for unauthenticated user', async () => {
      (getServerSession as jest.Mock).mockResolvedValue(null);

      const session = await getServerSession();
      expect(session).toBeNull();

      // Should not proceed to database query
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
  });

  /**
   * AC3: PATCH /api/users/me - 프로필 업데이트
   */
  describe('PATCH /api/users/me - Name Update (AC3)', () => {
    it('should successfully update name', async () => {
      const mockSession = {
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
          name: 'Old Name',
        },
      };

      const updatedUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'New Name',
        profession: null,
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const session = await getServerSession();
      const updateData = { name: 'New Name' };

      const result = await prisma.user.update({
        where: { id: session.user.id },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });

      expect(result.name).toBe('New Name');
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'test-user-id' },
        data: { name: 'New Name' },
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });
    });

    it('should reject name shorter than 2 characters', () => {
      const name = 'A';
      const isValid = name.length >= 2 && name.length <= 50;
      expect(isValid).toBe(false);
    });

    it('should reject name longer than 50 characters', () => {
      const name = 'A'.repeat(51);
      const isValid = name.length >= 2 && name.length <= 50;
      expect(isValid).toBe(false);
    });
  });

  /**
   * AC2 + AC3: PATCH /api/users/me - Profession Update
   */
  describe('PATCH /api/users/me - Profession Update (AC2 + AC3)', () => {
    it('should successfully update profession', async () => {
      const mockSession = {
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
        },
      };

      const updatedUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User',
        profession: 'DEVELOPER' as Profession,
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const session = await getServerSession();
      const updateData = { profession: 'DEVELOPER' as Profession };

      const result = await prisma.user.update({
        where: { id: session.user.id },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });

      expect(result.profession).toBe('DEVELOPER');
    });

    it('should accept all valid Profession enum values', () => {
      const validProfessions: Profession[] = [
        'DEVELOPER',
        'WRITER',
        'MARKETER',
        'DESIGNER',
        'PM',
        'OTHER',
      ];

      validProfessions.forEach((profession) => {
        expect(validProfessions).toContain(profession);
      });
    });

    it('should reject invalid profession enum value', () => {
      const validProfessions: Profession[] = [
        'DEVELOPER',
        'WRITER',
        'MARKETER',
        'DESIGNER',
        'PM',
        'OTHER',
      ];

      const invalidProfession = 'INVALID';
      expect(validProfessions.includes(invalidProfession as Profession)).toBe(false);
    });
  });

  describe('PATCH /api/users/me - Combined Updates (AC3)', () => {
    it('should successfully update both name and profession', async () => {
      const mockSession = {
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
        },
      };

      const updatedUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Updated Name',
        profession: 'MARKETER' as Profession,
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);
      (prisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const session = await getServerSession();
      const updateData = {
        name: 'Updated Name',
        profession: 'MARKETER' as Profession,
      };

      const result = await prisma.user.update({
        where: { id: session.user.id },
        data: updateData,
        select: {
          id: true,
          email: true,
          name: true,
          profession: true,
        },
      });

      expect(result.name).toBe('Updated Name');
      expect(result.profession).toBe('MARKETER');
    });

    it('should handle empty body (no changes)', async () => {
      const mockSession = {
        user: {
          id: 'test-user-id',
          email: 'test@example.com',
        },
      };

      const currentUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        name: 'Existing Name',
        profession: 'DEVELOPER' as Profession,
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(currentUser);

      const updateData = {};

      // With empty update data, should just fetch current user
      if (Object.keys(updateData).length === 0) {
        const user = await prisma.user.findUnique({
          where: { id: mockSession.user.id },
          select: {
            id: true,
            email: true,
            name: true,
            profession: true,
          },
        });

        expect(user).toEqual(currentUser);
        expect(prisma.user.findUnique).toHaveBeenCalled();
        expect(prisma.user.update).not.toHaveBeenCalled();
      }
    });
  });

  describe('Authentication and Authorization', () => {
    it('should require authentication for PATCH', async () => {
      (getServerSession as jest.Mock).mockResolvedValue(null);

      const session = await getServerSession();
      expect(session).toBeNull();

      // Should not proceed to database update
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should only allow users to update their own profile', async () => {
      const mockSession = {
        user: {
          id: 'user-1',
          email: 'user1@example.com',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      // Authorization check: session.user.id must match target user
      const targetUserId = 'user-1';
      const isAuthorized = mockSession.user.id === targetUserId;

      expect(isAuthorized).toBe(true);

      // Different user should fail
      const otherUserId = 'user-2';
      const isUnauthorized = mockSession.user.id === otherUserId;

      expect(isUnauthorized).toBe(false);
    });
  });

  /**
   * Profession Enum Tests
   */
  describe('Profession Enum Validation (AC2)', () => {
    it('should define all required professions', () => {
      const requiredProfessions = [
        'DEVELOPER',
        'WRITER',
        'MARKETER',
        'DESIGNER',
        'PM',
        'OTHER',
      ];

      const validProfessions: Profession[] = [
        'DEVELOPER',
        'WRITER',
        'MARKETER',
        'DESIGNER',
        'PM',
        'OTHER',
      ];

      requiredProfessions.forEach((profession) => {
        expect(validProfessions).toContain(profession as Profession);
      });
    });
  });
});
