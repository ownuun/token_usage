import Link from 'next/link';

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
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
