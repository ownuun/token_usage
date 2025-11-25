'use client';

import { useQuery } from '@tanstack/react-query';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface TokenStats {
  totalTokens: number;
  totalCost: string;
  byProvider: Array<{
    provider: string;
    totalTokens: number;
    cost: string;
  }>;
}

interface ChartData {
  name: string;
  value: number;
  [key: string]: any; // Index signature for Recharts compatibility
}

// Subtask 1.4: 색상 맵 정의
const COLORS: Record<string, string> = {
  OPENAI: '#3B82F6', // Tailwind blue-500
  CLAUDE: '#F97316', // Tailwind orange-500
  GEMINI: '#10B981', // Tailwind green-500
};

// Subtask 3.3: ServiceRatioChart에 range, start, end props 추가
interface ServiceRatioChartProps {
  range?: string;
  start?: string | null;
  end?: string | null;
}

/**
 * ServiceRatioChart Component
 * Story 4.3: 서비스별 사용 비율 차트
 * Story 4.4: 시간 범위 필터 지원 추가
 * Displays provider usage distribution as a pie chart
 */
export default function ServiceRatioChart({
  range = 'all',
  start,
  end,
}: ServiceRatioChartProps) {
  // Subtask 1.2: /api/tokens/stats API 재사용하여 byProvider 데이터 페칭
  // Subtask 3.4: API 호출 시 쿼리 파라미터 전달
  const { data, isLoading, error } = useQuery<TokenStats>({
    queryKey: ['tokenStats', range, start, end], // TokenStatsCard와 캐시 공유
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
    staleTime: 5 * 60 * 1000, // 5분 캐싱
  });

  // Subtask 1.9: Skeleton 로딩 상태
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-48 mb-4"></div>
          <div className="h-80 bg-gray-200 rounded"></div>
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

  // Subtask 1.10: 빈 데이터 처리
  if (!data || !data.byProvider || data.byProvider.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">서비스별 사용 비율</h2>
        <p className="text-gray-500">데이터가 없습니다.</p>
      </div>
    );
  }

  // Subtask 1.3: 파이 차트 데이터 포맷 변환 (name, value)
  const chartData: ChartData[] = data.byProvider.map((p) => ({
    name: p.provider,
    value: p.totalTokens,
  }));

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* AC #1, #4: 파이 차트 with 레전드 및 퍼센트 표시 */}
      <h2 className="text-lg font-semibold mb-4">서비스별 사용 비율</h2>

      {/* Subtask 1.5: PieChart with Cell 컴포넌트 구현 */}
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            // Subtask 1.6: label prop으로 퍼센트 표시
            label={({ name, percent }) =>
              `${name}: ${((percent || 0) * 100).toFixed(1)}%`
            }
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
            ))}
          </Pie>
          {/* Subtask 1.7: Tooltip 설정 (toLocaleString 포맷) */}
          <Tooltip
            formatter={(value: number) => [value.toLocaleString(), '토큰']}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>

      {/* Subtask 1.8: 커스텀 레전드 구현 (색상 원 + 이름 + 퍼센트 + 토큰 수) */}
      <div className="mt-4 space-y-2">
        {chartData.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: COLORS[item.name] }}
              />
              <span className="text-sm text-gray-600">{item.name}</span>
            </div>
            <span className="text-sm font-semibold">
              {((item.value / total) * 100).toFixed(1)}% (
              {item.value.toLocaleString()})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
