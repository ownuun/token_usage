import Link from 'next/link';

/**
 * Payment Success Page
 * Story 2.3: AC#6 - Display payment success message
 */
export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          {/* Success Icon */}
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100">
            <svg
              className="h-10 w-10 text-green-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            결제가 완료되었습니다!
          </h1>
          <p className="mt-4 text-center text-lg text-gray-600">
            평생 접근 권한이 부여되었습니다
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {/* Success Notice */}
          <div className="rounded-md bg-green-50 border border-green-200 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg
                  className="h-5 w-5 text-green-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">
                  결제 성공
                </h3>
                <div className="mt-2 text-sm text-green-700">
                  <ul className="list-disc list-inside space-y-1">
                    <li>LifeToken의 모든 기능을 평생 사용하실 수 있습니다</li>
                    <li>추가 비용 없이 무제한 토큰 추적이 가능합니다</li>
                    <li>팀 기능 및 분석 도구를 마음껏 이용하세요</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Button */}
          <div className="text-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center w-full px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
            >
              대시보드로 이동
            </Link>
          </div>

          {/* Additional Info */}
          <div className="text-center text-sm text-gray-500">
            <p>결제 영수증이 이메일로 전송되었습니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
