import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { decryptApiKey } from '@/lib/crypto';
import RequestTimeline from './RequestTimeline';

export default async function RequestsPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect('/login');
  }

  // Fetch initial requests (first page)
  const requests = await prisma.apiRequest.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: {
      id: true,
      provider: true,
      model: true,
      encryptedPrompt: true,
      promptTokens: true,
      completionTokens: true,
      totalTokens: true,
      estimatedCost: true,
      projectTag: true,
      customTags: true,
      source: true,
      createdAt: true,
    },
  });

  const total = await prisma.apiRequest.count({
    where: { userId: session.user.id },
  });

  // Decrypt and preview prompts
  const requestsWithPreview = requests.map((req) => {
    try {
      const decryptedPrompt = decryptApiKey(req.encryptedPrompt);
      const promptPreview = decryptedPrompt.substring(0, 100);

      return {
        id: req.id,
        provider: req.provider,
        model: req.model,
        promptPreview: promptPreview + (decryptedPrompt.length > 100 ? '...' : ''),
        promptTokens: req.promptTokens,
        completionTokens: req.completionTokens,
        totalTokens: req.totalTokens,
        estimatedCost: req.estimatedCost.toString(),
        projectTag: req.projectTag,
        customTags: req.customTags,
        source: req.source,
        createdAt: req.createdAt.toISOString(),
      };
    } catch (error) {
      console.error('Failed to decrypt prompt:', error);
      return {
        id: req.id,
        provider: req.provider,
        model: req.model,
        promptPreview: '[Decryption error]',
        promptTokens: req.promptTokens,
        completionTokens: req.completionTokens,
        totalTokens: req.totalTokens,
        estimatedCost: req.estimatedCost.toString(),
        projectTag: req.projectTag,
        customTags: req.customTags,
        source: req.source,
        createdAt: req.createdAt.toISOString(),
      };
    }
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">요청 내역</h1>
          <p className="mt-2 text-gray-600">
            AI 서비스 요청 내역을 시간순으로 확인하세요
          </p>
          <p className="text-sm text-gray-500 mt-1">총 {total}개 요청</p>
        </div>

        <RequestTimeline initialRequests={requestsWithPreview} initialTotal={total} />
      </div>
    </div>
  );
}
