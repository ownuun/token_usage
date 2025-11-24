import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';

/**
 * Trial Expired Page
 * Story 2.2: AC#2 - Display trial expiration message
 */
export default async function TrialExpiredPage() {
  const session = await getServerSession(authOptions);

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h1 className="text-center text-3xl font-extrabold text-gray-900">
            체험 기간이 종료되었습니다
          </h1>
          <p className="mt-4 text-center text-sm text-gray-600">
            LifeToken의 모든 기능을 계속 이용하시려면 결제가 필요합니다.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {/* Trial Expired Notice */}
          <div className="rounded-md bg-orange-100 border border-orange-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-orange-700"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-orange-800">
                  무료 체험이 만료되었습니다
                </h3>
                <div className="mt-2 text-sm text-orange-700">
                  <p>
                    1일 무료 체험 기간이 종료되었습니다. 데이터는 안전하게 보관되어
                    있으며, 결제 후 즉시 다시 접근하실 수 있습니다.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment CTA */}
          <div className="rounded-md shadow-sm bg-white border border-gray-200 p-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">$1</p>
              <p className="mt-1 text-sm text-gray-600">평생 접근 가능</p>
              <button
                type="button"
                disabled
                className="mt-4 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-400 cursor-not-allowed"
              >
                결제하기 (준비 중)
              </button>
              <p className="mt-2 text-xs text-gray-500">
                * 결제 기능은 Story 2.3에서 구현 예정입니다
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <div className="text-center">
            <form action="/api/auth/signout" method="POST">
              <button
                type="submit"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                로그아웃
              </button>
            </form>
          </div>
        </div>

        {/* User Info (for debugging) */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 p-4 bg-gray-100 rounded text-xs">
            <p className="font-mono">
              Logged in as: {session.user?.email}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
