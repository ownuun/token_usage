import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">LifeToken</h1>
        <p className="text-gray-600 mb-8">AI Token Usage Tracking Platform</p>
        <div className="space-x-4">
          <Link
            href="/signup"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            회원가입
          </Link>
          <Link
            href="/login"
            className="inline-block px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
          >
            로그인
          </Link>
        </div>
      </div>
    </div>
  );
}
