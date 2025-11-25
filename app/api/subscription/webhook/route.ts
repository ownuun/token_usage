import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { prisma } from '@/lib/prisma';
import Stripe from 'stripe';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json(
      { error: 'Missing stripe-signature header' },
      { status: 400 }
    );
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error('STRIPE_WEBHOOK_SECRET is not configured');
    return NextResponse.json(
      { error: 'Webhook secret not configured' },
      { status: 500 }
    );
  }

  let event: Stripe.Event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json(
      { error: 'Invalid signature' },
      { status: 400 }
    );
  }

  // Handle checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    const userId = session.metadata?.userId;

    if (!userId) {
      console.error('No userId in session metadata');
      return NextResponse.json(
        { error: 'Missing userId in metadata' },
        { status: 400 }
      );
    }

    try {
      // Update user subscription to LIFETIME
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionTier: 'LIFETIME',
          paidAt: new Date(),
          subscriptionStatus: 'active',
        },
      });

      console.log(`Successfully upgraded user ${userId} to LIFETIME tier`);

      return NextResponse.json({ received: true });
    } catch (err) {
      console.error('Failed to update user subscription:', err);
      return NextResponse.json(
        { error: 'Failed to update subscription' },
        { status: 500 }
      );
    }
  }

  // Return 200 for other event types (ignore them)
  return NextResponse.json({ received: true });
}
