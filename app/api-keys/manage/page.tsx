import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { maskApiKey, decryptApiKey } from '@/lib/crypto';
import ApiKeyList from './ApiKeyList';

export default async function ManageApiKeysPage() {
  // Authenticate user
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect('/login');
  }

  // Fetch user's API keys
  const apiKeys = await prisma.apiKey.findMany({
    where: {
      userId: session.user.id,
    },
    select: {
      id: true,
      provider: true,
      nickname: true,
      isActive: true,
      encryptedKey: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  // Mask the encrypted keys for display
  const maskedKeys = apiKeys.map((key: typeof apiKeys[number]) => {
    try {
      const decrypted = decryptApiKey(key.encryptedKey);
      const masked = maskApiKey(decrypted);
      return {
        ...key,
        maskedKey: masked,
        encryptedKey: undefined, // Remove encrypted key from client exposure
      };
    } catch (error) {
      console.error('Failed to decrypt key:', error);
      return {
        ...key,
        maskedKey: '***error***',
        encryptedKey: undefined,
      };
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Page Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">API 키 관리</h1>
            <p className="mt-2 text-gray-600">
              등록된 API 키를 수정, 삭제, 활성화/비활성화할 수 있습니다
            </p>
          </div>
          <a
            href="/api-keys"
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            + 새 키 등록
          </a>
        </div>

        {/* API Keys List */}
        <ApiKeyList apiKeys={maskedKeys} />
      </div>
    </div>
  );
}
