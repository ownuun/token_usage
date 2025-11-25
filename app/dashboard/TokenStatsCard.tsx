'use client';

import { useQuery } from '@tanstack/react-query';

interface TokenStats {
  totalTokens: number;
  totalCost: string;
  byProvider: Array<{
    provider: string;
    totalTokens: number;
    cost: string;
  }>;
}

// Subtask 3.1: TokenStatsCard에 range, start, end props 추가
interface TokenStatsCardProps {
  range?: string;
  start?: string | null;
  end?: string | null;
}

/**
 * TokenStatsCard Component
 * Story 4.1: 누적 토큰 사용량 표시
 * Story 4.4: 시간 범위 필터 지원 추가
 * Displays cumulative token usage statistics with provider breakdown
 */
export default function TokenStatsCard({
  range = 'all',
  start,
  end,
}: TokenStatsCardProps) {
  // Subtask 2.1: React Query로 /api/tokens/stats 데이터 페칭
  // Subtask 3.4: API 호출 시 쿼리 파라미터 전달
  const { data, isLoading, error } = useQuery<TokenStats>({
    queryKey: ['tokenStats', range, start, end],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (range) params.set('range', range);
      if (start) params.set('start', start);
      if (end) params.set('end', end);

      const response = await fetch(`/api/tokens/stats?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch token stats');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5분 캐싱 (Task 3.3에서 요구)
  });

  // Subtask 2.5: Skeleton 로딩 상태 처리
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-32 mb-4"></div>
          <div className="h-12 bg-gray-200 rounded w-48 mb-4"></div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-red-500">데이터를 불러오는데 실패했습니다.</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* AC #1: 대시보드 상단에 큰 숫자로 총 토큰 표시 */}
      <h2 className="text-sm text-gray-500 mb-2">총 토큰 사용량</h2>

      {/* Subtask 2.2: 큰 숫자 표시 (text-4xl, font-bold) */}
      {/* Subtask 2.3: toLocaleString() 사용하여 1,000 단위 콤마 표시 */}
      {/* AC #2: 1,000 단위 콤마 (예: 1,234,567) */}
      <p className="text-4xl font-bold text-gray-900 mb-4">
        {data.totalTokens.toLocaleString()}
      </p>

      {/* Subtask 2.4: 서비스별 사용량 목록 (provider, totalTokens) */}
      {/* AC #3: 서비스별 사용량 (OpenAI: X, Anthropic: Y) */}
      <div className="space-y-2 mb-4">
        {data.byProvider.map((provider) => (
          <div
            key={provider.provider}
            className="flex justify-between items-center text-sm"
          >
            <span className="text-gray-600">{provider.provider}:</span>
            <span className="font-semibold text-gray-900">
              {provider.totalTokens.toLocaleString()}
            </span>
          </div>
        ))}
      </div>

      {/* 예상 비용 표시 */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500">예상 비용:</span>
          <span className="font-semibold text-gray-900">
            ${parseFloat(data.totalCost).toFixed(4)}
          </span>
        </div>
      </div>
    </div>
  );
}
