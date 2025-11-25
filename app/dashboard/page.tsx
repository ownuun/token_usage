import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import TrialTimeRemaining from './TrialTimeRemaining';
import TokenStatsCard from './TokenStatsCard';
import UsageChart from './UsageChart';
import ServiceRatioChart from './ServiceRatioChart';
import DateRangeFilter from './DateRangeFilter';

// Subtask 5.2: searchParams prop 정의 (Next.js 14 App Router)
interface DashboardPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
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

  // Subtask 5.3: URL 파라미터 추출
  const params = await searchParams;
  const range = (params.range as string) || 'all';
  const start = (params.start as string) || null;
  const end = (params.end as string) || null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">대시보드</h1>
          <p className="text-gray-600 mt-2">
            토큰 사용량을 한눈에 확인하세요
          </p>
        </div>

        {/* Free Trial Badge */}
        {isFreeTrial && user.trialEndsAt && (
          <div className="mb-6 inline-block px-4 py-2 bg-orange-100 border border-orange-400 rounded-md">
            <p className="text-orange-700 font-semibold">무료 체험 중</p>
            <TrialTimeRemaining trialEndsAt={trialEndsAtISO} />
          </div>
        )}

        {/* Subtask 5.1, 5.4: DateRangeFilter 추가 (대시보드 상단) */}
        {/* Task 1: DateRangeFilter Component - Story 4.4 */}
        <div className="mb-6">
          <DateRangeFilter />
        </div>

        {/* Subtask 3.2: Grid 레이아웃으로 배치 (md:grid-cols-2 lg:grid-cols-3) */}
        {/* Stats Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {/* Subtask 3.1: app/dashboard/page.tsx에 TokenStatsCard 추가 */}
          {/* AC #4: 실시간 업데이트 (동기화 후) - React Query가 자동 관리 */}
          {/* Subtask 5.3: range, start, end props 전달 */}
          <TokenStatsCard range={range} start={start} end={end} />
        </div>

        {/* Task 3: Usage Charts Grid - Story 4.2 */}
        {/* Subtask 3.4: Grid 레이아웃 확장 (기존 TokenStatsCard 아래 배치) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Subtask 3.2: 사용자가 선택한 범위에 따른 차트 표시 */}
          {/* AC #1: 일별/월별 사용량 차트 (사용자 선택 범위) */}
          {/* Subtask 5.3: range, start, end props 전달 */}
          <UsageChart range={range as any} start={start} end={end} />

          {/* Subtask 3.3: 두 번째 차트 - 월별 사용량 (최근 12개월) - 고정 */}
          {/* AC #2: 월별 사용량 바 차트 (최근 12개월) */}
          <UsageChart range="12months" start={null} end={null} />
        </div>

        {/* Task 2: Service Ratio Chart Grid - Story 4.3 */}
        {/* Subtask 2.1: app/dashboard/page.tsx에 ServiceRatioChart 추가 */}
        {/* Subtask 2.2: 기존 UsageChart 그리드와 동일한 레이아웃 적용 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Subtask 5.3: range, start, end props 전달 */}
          <ServiceRatioChart range={range} start={start} end={end} />
        </div>

        {/* Navigation Links */}
        <div className="mt-8 flex gap-4">
          <Link
            href="/profile"
            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            프로필 관리
          </Link>
          <Link
            href="/requests"
            className="inline-block px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            요청 내역
          </Link>
        </div>
      </div>
    </div>
  );
}
