import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import TrialTimeRemaining from './TrialTimeRemaining';

export default async function DashboardPage() {
  // Get authenticated user session
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect('/login');
  }

  // Fetch user's subscription data
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      subscriptionTier: true,
      trialEndsAt: true,
    },
  });

  if (!user) {
    redirect('/login');
  }

  const isFreeTrial = user.subscriptionTier === 'FREE_TRIAL';
  const trialEndsAtISO = user.trialEndsAt?.toISOString() || '';

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        {/* Free Trial Badge */}
        {isFreeTrial && user.trialEndsAt && (
          <div className="mb-6 inline-block px-4 py-2 bg-orange-100 border border-orange-400 rounded-md">
            <p className="text-orange-700 font-semibold">
              무료 체험 중
            </p>
            <TrialTimeRemaining trialEndsAt={trialEndsAtISO} />
          </div>
        )}

        <h1 className="text-3xl font-bold mb-4">대시보드</h1>
        <p className="text-gray-600 mb-6">
          LifeToken 대시보드 (추후 구현 예정)
        </p>

        <div className="mt-8 space-x-4">
          <Link
            href="/profile"
            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            프로필 관리
          </Link>
        </div>
      </div>
    </div>
  );
}
