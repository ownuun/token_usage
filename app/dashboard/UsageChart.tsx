'use client';

import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface UsageData {
  date: string;
  totalTokens: number;
  cost: number;
}

interface UsageResponse {
  data: UsageData[];
  range: string;
}

// Subtask 3.2: UsageChart에 range, start, end props 추가
interface UsageChartProps {
  range?: '30days' | '12months' | 'today' | 'week' | 'month' | 'all' | 'custom';
  start?: string | null;
  end?: string | null;
}

/**
 * UsageChart Component
 * Story 4.2: 일별/월별 사용량 그래프
 * Story 4.4: 시간 범위 필터 지원 추가
 * Displays token usage over time with line chart (daily) or bar chart (monthly)
 */
export default function UsageChart({
  range = '30days',
  start,
  end,
}: UsageChartProps) {
  // Subtask 2.2: React Query로 /api/tokens/usage 데이터 페칭
  // Subtask 3.4: API 호출 시 쿼리 파라미터 전달
  const { data, isLoading, error } = useQuery<UsageResponse>({
    queryKey: ['tokenUsage', range, start, end],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (range) params.set('range', range);
      if (start) params.set('start', start);
      if (end) params.set('end', end);

      const response = await fetch(`/api/tokens/usage?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch token usage');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5분 캐싱
  });

  // Subtask 2.6: Skeleton 로딩 상태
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

  if (!data || !data.data || data.data.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">
          {range === '30days'
            ? '일별 사용량 (최근 30일)'
            : '월별 사용량 (최근 12개월)'}
        </h2>
        <p className="text-gray-500">데이터가 없습니다.</p>
      </div>
    );
  }

  // Subtask 2.3: range prop 기반 Chart 전환
  const ChartComponent = range === '30days' ? LineChart : BarChart;
  const DataComponent = range === '30days' ? Line : Bar;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">
        {range === '30days'
          ? '일별 사용량 (최근 30일)'
          : '월별 사용량 (최근 12개월)'}
      </h2>

      {/* Subtask 2.7: ResponsiveContainer (높이 320px) */}
      <ResponsiveContainer width="100%" height={320}>
        <ChartComponent data={data.data}>
          <CartesianGrid strokeDasharray="3 3" />

          {/* Subtask 2.4: XAxis (날짜) */}
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />

          {/* Subtask 2.4: YAxis (토큰 수 - K 단위 포맷) */}
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
          />

          {/* Subtask 2.5: Tooltip 설정 */}
          <Tooltip
            formatter={(value: number) => [value.toLocaleString(), '토큰']}
            labelFormatter={(label) => `날짜: ${label}`}
          />

          <Legend />

          <DataComponent
            type="monotone"
            dataKey="totalTokens"
            stroke="#8884d8"
            fill="#8884d8"
            name="토큰 수"
          />
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
}
