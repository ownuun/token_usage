import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import ProfileForm from './ProfileForm';
import DeleteAccountDialog from './DeleteAccountDialog';

export default async function ProfilePage() {
  // Get authenticated user session
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect('/login');
  }

  // Fetch user's current profile data including subscription info
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      profession: true,
      subscriptionTier: true,
      paidAt: true,
      subscriptionStatus: true,
    },
  });

  if (!user) {
    redirect('/login');
  }

  // Format payment date
  const formatPaymentDate = (date: Date | null) => {
    if (!date) return null;
    return new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  };

  // Get subscription tier label and color
  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'FREE_TRIAL':
        return { label: '무료 체험', color: 'bg-orange-100 text-orange-800 border-orange-200' };
      case 'LIFETIME':
        return { label: '평생 이용권', color: 'bg-green-100 text-green-800 border-green-200' };
      case 'PREMIUM':
        return { label: '프리미엄', color: 'bg-blue-100 text-blue-800 border-blue-200' };
      case 'ENTERPRISE':
        return { label: '엔터프라이즈', color: 'bg-purple-100 text-purple-800 border-purple-200' };
      default:
        return { label: tier, color: 'bg-gray-100 text-gray-800 border-gray-200' };
    }
  };

  const tierBadge = getTierBadge(user.subscriptionTier);
  const formattedDate = formatPaymentDate(user.paidAt);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Profile Management Card */}
        <div className="p-8 bg-white rounded-lg shadow-md">
          <h1 className="text-2xl font-bold mb-2 text-center">프로필 관리</h1>
          <p className="text-gray-600 text-center mb-6">
            내 정보를 수정하세요
          </p>

          <ProfileForm initialData={user} />
          <DeleteAccountDialog />
        </div>

        {/* Subscription Info Card */}
        <div className="p-8 bg-white rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-bold mb-4">구독 정보</h2>

          <div className="space-y-4">
            {/* Subscription Tier */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">구독 플랜</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${tierBadge.color}`}>
                {tierBadge.label}
              </span>
            </div>

            {/* Subscription Status */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">구독 상태</span>
              <span className="text-gray-900">{user.subscriptionStatus === 'active' ? '활성' : '비활성'}</span>
            </div>

            {/* Payment Date */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">결제 날짜</span>
              <span className="text-gray-900">
                {formattedDate || '결제 내역 없음'}
              </span>
            </div>

            {/* Payment Amount */}
            {user.paidAt && (
              <div className="flex justify-between items-center">
                <span className="text-gray-600 font-medium">결제 금액</span>
                <span className="text-gray-900 font-semibold">$1.00 USD</span>
              </div>
            )}
          </div>

          {/* Upgrade CTA for FREE_TRIAL users */}
          {user.subscriptionTier === 'FREE_TRIAL' && !user.paidAt && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <a
                href="/subscription/expired"
                className="block w-full text-center py-2 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-md transition-colors"
              >
                평생 이용권 구매 ($1)
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
