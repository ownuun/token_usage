'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

/**
 * Trial Expired Page
 * Story 2.2: AC#2 - Display trial expiration message
 * Story 2.3: AC#1, AC#3 - Payment button and Stripe redirect
 */
export default function TrialExpiredPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePayment = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/subscription/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { url } = await response.json();

      if (url) {
        // Redirect to Stripe Checkout page
        window.location.href = url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (err) {
      console.error('Payment error:', err);
      setError('결제 세션을 생성할 수 없습니다. 다시 시도해주세요.');
      setIsLoading(false);
    }
  };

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

              {error && (
                <div className="mt-3 text-sm text-red-600 bg-red-50 p-2 rounded">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={handlePayment}
                disabled={isLoading}
                className={`mt-4 w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
                  isLoading
                    ? 'bg-indigo-400 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'
                }`}
              >
                {isLoading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    처리 중...
                  </>
                ) : (
                  '평생 접근 $1 결제'
                )}
              </button>
              <p className="mt-2 text-xs text-gray-500">
                * 안전한 Stripe 결제 페이지로 이동합니다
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
        {process.env.NODE_ENV === 'development' && session?.user?.email && (
          <div className="mt-4 p-4 bg-gray-100 rounded text-xs">
            <p className="font-mono">
              Logged in as: {session.user.email}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
