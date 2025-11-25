import Stripe from 'stripe';

// Mock dependencies BEFORE imports
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

jest.mock('next-auth/providers/credentials', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/app/api/auth/[...nextauth]/route', () => ({
  authOptions: {
    providers: [],
    callbacks: {},
  },
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      update: jest.fn(),
    },
  },
}));

jest.mock('@/lib/stripe', () => ({
  stripe: {
    checkout: {
      sessions: {
        create: jest.fn(),
      },
    },
    webhooks: {
      constructEvent: jest.fn(),
    },
  },
}));

// Mock NextResponse.json to work in test environment
jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server');
  return {
    ...actual,
    NextResponse: {
      json: (body: any, init?: ResponseInit) => {
        return new Response(JSON.stringify(body), {
          ...init,
          headers: {
            'content-type': 'application/json',
            ...init?.headers,
          },
        });
      },
    },
  };
});

// Import after mocking
import { POST as checkoutPOST } from '@/app/api/subscription/checkout/route';
import { POST as webhookPOST } from '@/app/api/subscription/webhook/route';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { stripe } from '@/lib/stripe';

const mockGetServerSession = getServerSession as jest.MockedFunction<typeof getServerSession>;
const mockPrismaUpdate = prisma.user.update as jest.MockedFunction<typeof prisma.user.update>;
const mockStripeCheckoutCreate = stripe.checkout.sessions.create as jest.MockedFunction<typeof stripe.checkout.sessions.create>;
const mockStripeWebhookConstruct = stripe.webhooks.constructEvent as jest.MockedFunction<typeof stripe.webhooks.constructEvent>;

describe('Stripe Payment Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Set default env var for tests
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret';
  });

  describe('POST /api/subscription/checkout', () => {
    it('should create Stripe checkout session successfully', async () => {
      // Arrange
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
        },
      };

      mockGetServerSession.mockResolvedValue(mockSession as any);
      mockStripeCheckoutCreate.mockResolvedValue({
        url: 'https://checkout.stripe.com/session-123',
      } as any);

      const mockRequest = {
        method: 'POST',
        headers: new Headers(),
        url: 'http://localhost:3000/api/subscription/checkout',
      } as any;

      // Act
      const response = await checkoutPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.url).toBe('https://checkout.stripe.com/session-123');
      expect(mockStripeCheckoutCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'payment',
          line_items: expect.arrayContaining([
            expect.objectContaining({
              price_data: expect.objectContaining({
                unit_amount: 100, // $1.00
              }),
            }),
          ]),
          customer_email: 'test@example.com',
          metadata: {
            userId: 'user-123',
          },
        })
      );
    });

    it('should return 401 for unauthenticated users', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue(null);

      const mockRequest = {
        method: 'POST',
        headers: new Headers(),
        url: 'http://localhost:3000/api/subscription/checkout',
      } as any;

      // Act
      const response = await checkoutPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(401);
      expect(data.error).toBe('Unauthorized');
      expect(mockStripeCheckoutCreate).not.toHaveBeenCalled();
    });

    it('should handle Stripe API errors', async () => {
      // Arrange
      mockGetServerSession.mockResolvedValue({
        user: { id: 'user-123', email: 'test@example.com' },
      } as any);
      mockStripeCheckoutCreate.mockRejectedValue(new Error('Stripe API error'));

      const mockRequest = {
        method: 'POST',
        headers: new Headers(),
        url: 'http://localhost:3000/api/subscription/checkout',
      } as any;

      // Act
      const response = await checkoutPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(500);
      expect(data.error).toBe('Failed to create checkout session');
    });
  });

  describe('POST /api/subscription/webhook', () => {
    it('should handle checkout.session.completed event', async () => {
      // Arrange
      const mockEvent: Stripe.Event = {
        id: 'evt_123',
        object: 'event',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_123',
            metadata: {
              userId: 'user-123',
            },
          } as any,
        },
      } as any;

      mockStripeWebhookConstruct.mockReturnValue(mockEvent);
      mockPrismaUpdate.mockResolvedValue({} as any);

      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify(mockEvent)),
        headers: {
          get: jest.fn((key: string) => {
            if (key === 'stripe-signature') return 'test-signature';
            return null;
          }),
        },
      } as any;

      // Act
      const response = await webhookPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.received).toBe(true);
      expect(mockPrismaUpdate).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: {
          subscriptionTier: 'LIFETIME',
          paidAt: expect.any(Date),
          subscriptionStatus: 'active',
        },
      });
    });

    it('should update subscriptionTier to LIFETIME', async () => {
      // Arrange
      const mockEvent: Stripe.Event = {
        id: 'evt_123',
        object: 'event',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_123',
            metadata: {
              userId: 'user-456',
            },
          } as any,
        },
      } as any;

      mockStripeWebhookConstruct.mockReturnValue(mockEvent);
      mockPrismaUpdate.mockResolvedValue({
        id: 'user-456',
        subscriptionTier: 'LIFETIME',
      } as any);

      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify(mockEvent)),
        headers: {
          get: jest.fn((key: string) => {
            if (key === 'stripe-signature') return 'test-signature';
            return null;
          }),
        },
      } as any;

      // Act
      await webhookPOST(mockRequest);

      // Assert
      expect(mockPrismaUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            subscriptionTier: 'LIFETIME',
          }),
        })
      );
    });

    it('should store paidAt timestamp', async () => {
      // Arrange
      const mockEvent: Stripe.Event = {
        id: 'evt_123',
        object: 'event',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_123',
            metadata: {
              userId: 'user-789',
            },
          } as any,
        },
      } as any;

      mockStripeWebhookConstruct.mockReturnValue(mockEvent);
      mockPrismaUpdate.mockResolvedValue({} as any);

      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify(mockEvent)),
        headers: {
          get: jest.fn((key: string) => {
            if (key === 'stripe-signature') return 'test-signature';
            return null;
          }),
        },
      } as any;

      // Act
      await webhookPOST(mockRequest);

      // Assert
      expect(mockPrismaUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            paidAt: expect.any(Date),
          }),
        })
      );
    });

    it('should return 400 for invalid signature', async () => {
      // Arrange
      mockStripeWebhookConstruct.mockImplementation(() => {
        throw new Error('Invalid signature');
      });

      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify({})),
        headers: {
          get: jest.fn((key: string) => {
            if (key === 'stripe-signature') return 'invalid-signature';
            return null;
          }),
        },
      } as any;

      // Act
      const response = await webhookPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid signature');
      expect(mockPrismaUpdate).not.toHaveBeenCalled();
    });

    it('should return 200 for unknown events (ignore)', async () => {
      // Arrange
      const mockEvent: Stripe.Event = {
        id: 'evt_123',
        object: 'event',
        type: 'payment_intent.succeeded',
        data: {
          object: {} as any,
        },
      } as any;

      mockStripeWebhookConstruct.mockReturnValue(mockEvent);

      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify(mockEvent)),
        headers: {
          get: jest.fn((key: string) => {
            if (key === 'stripe-signature') return 'test-signature';
            return null;
          }),
        },
      } as any;

      // Act
      const response = await webhookPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(200);
      expect(data.received).toBe(true);
      expect(mockPrismaUpdate).not.toHaveBeenCalled();
    });

    it('should return 400 for missing stripe-signature header', async () => {
      // Arrange
      const mockRequest = {
        text: jest.fn().mockResolvedValue(JSON.stringify({})),
        headers: {
          get: jest.fn(() => null),
        },
      } as any;

      // Act
      const response = await webhookPOST(mockRequest);
      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.error).toBe('Missing stripe-signature header');
    });
  });
});
