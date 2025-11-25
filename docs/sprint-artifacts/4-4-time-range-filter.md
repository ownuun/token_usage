# Story 4.4: 시간 범위 필터

Status: ready-for-dev

## Story

As a 사용자,
I want 시간 범위를 선택하여 데이터를 필터링하고,
so that 특정 기간의 사용량을 분석할 수 있다.

## Acceptance Criteria

1. [ ] 드롭다운 선택: 오늘 / 이번 주 / 이번 달 / 전체 / 커스텀
2. [ ] 커스텀 선택 시 날짜 범위 선택기 표시
3. [ ] 선택 시 모든 차트(TokenStatsCard, UsageChart, ServiceRatioChart) 업데이트
4. [ ] URL 쿼리 파라미터에 범위 반영 (새로고침 시 유지)

## Tasks / Subtasks

- [ ] Task 1: DateRangeFilter 컴포넌트 생성 (AC: #1, #2, #4)
  - [ ] 1.1: Next.js useRouter, useSearchParams 훅 임포트
  - [ ] 1.2: 드롭다운 select 구현 (오늘/이번 주/이번 달/전체/커스텀)
  - [ ] 1.3: URL 쿼리 파라미터 읽기 (range, start, end)
  - [ ] 1.4: handleRangeChange 함수 구현 (URL 업데이트)
  - [ ] 1.5: 커스텀 선택 시 DatePickerModal 표시 상태 관리
  - [ ] 1.6: Tailwind 카드 스타일 적용 (bg-white rounded-lg shadow p-4)

- [ ] Task 2: DatePickerModal 컴포넌트 생성 (AC: #2, #4)
  - [ ] 2.1: react-datepicker 라이브러리 설치 및 임포트
  - [ ] 2.2: 시작 날짜/종료 날짜 DatePicker 구현
  - [ ] 2.3: 확인/취소 버튼 구현
  - [ ] 2.4: date-fns format 함수로 날짜를 yyyy-MM-dd 형식 변환
  - [ ] 2.5: 확인 시 onConfirm 콜백 호출 (start, end 전달)
  - [ ] 2.6: Modal 오버레이 및 닫기 처리

- [ ] Task 3: 차트 컴포넌트 수정 (AC: #3, #4)
  - [ ] 3.1: TokenStatsCard에 range, start, end props 추가
  - [ ] 3.2: UsageChart에 range, start, end props 추가
  - [ ] 3.3: ServiceRatioChart에 range, start, end props 추가
  - [ ] 3.4: 각 컴포넌트에서 API 호출 시 쿼리 파라미터 전달
  - [ ] 3.5: props 기본값 설정 (range: 'all', start: null, end: null)

- [ ] Task 4: API 엔드포인트 수정 (AC: #3)
  - [ ] 4.1: `/api/tokens/stats` - range, start, end 파라미터 처리
  - [ ] 4.2: `/api/tokens/usage` - range, start, end 파라미터 처리
  - [ ] 4.3: date-fns 함수로 날짜 범위 계산 (startOfWeek, startOfMonth, subDays)
  - [ ] 4.4: Prisma where 절에 createdAt 필터 적용
  - [ ] 4.5: 날짜 파싱 및 검증 (invalid date 처리)

- [ ] Task 5: Dashboard 페이지 통합 (AC: #1, #2, #3, #4)
  - [ ] 5.1: `app/dashboard/page.tsx`에 DateRangeFilter 추가
  - [ ] 5.2: useSearchParams 훅으로 URL 파라미터 읽기
  - [ ] 5.3: range, start, end를 모든 차트 컴포넌트에 props 전달
  - [ ] 5.4: DateRangeFilter를 대시보드 상단에 배치

- [ ] Task 6: 테스트 작성
  - [ ] 6.1: DateRangeFilter 컴포넌트 테스트 (드롭다운, URL 업데이트)
  - [ ] 6.2: DatePickerModal 테스트 (날짜 선택, 확인/취소)
  - [ ] 6.3: API 엔드포인트 테스트 (range 파라미터 처리)
  - [ ] 6.4: 차트 컴포넌트 props 전달 테스트

## Dev Notes

### 이전 Story에서의 학습 내용

**From Story 4.3 (Status: review)**

- **New Files Created**:
  - `app/dashboard/ServiceRatioChart.tsx` - Service ratio pie chart component
  - `app/dashboard/ServiceRatioChart.test.tsx` - Comprehensive test suite (16 test cases)

- **Modified Files**:
  - `app/dashboard/page.tsx` - Dashboard integration pattern established

- **Established Patterns**:
  - **API Reuse**: Shared `/api/tokens/stats` endpoint via React Query cache with queryKey ['tokenStats']
  - **Chart Height Standard**: 320px for all charts (TokenStatsCard, UsageChart, ServiceRatioChart)
  - **Grid Layout**: `grid-cols-1 lg:grid-cols-2 gap-6` responsive pattern
  - **Card Styling**: `bg-white rounded-lg shadow p-6` consistent across components
  - **Loading States**: `animate-pulse` Tailwind animation
  - **Error Handling**: Korean error messages in red text

- **TypeScript Patterns**:
  - Index signatures for library compatibility: `[key: string]: any`
  - Null safety checks for optional parameters: `(percent || 0) * 100`

- **Testing Infrastructure**:
  - Jest + @testing-library/react fully configured
  - JSDOM limitations with SVG rendering - use ResponsiveContainer validation
  - Test pattern: Loading states → Error states → Empty data → Success cases

- **React Query Configuration**:
  - staleTime: 5 minutes (300000ms)
  - Query key caching for shared endpoints
  - Automatic refetch on window focus

- **Dependencies Available**:
  - Recharts ^2.x.x (PieChart, LineChart, BarChart)
  - date-fns (already installed from Story 4.2)
  - @tanstack/react-query (configured in QueryProvider)
  - Jest + @testing-library/react

- **No Technical Debt**: Story 4.3 fully complete, all tests passing

[Source: docs/sprint-artifacts/4-3-service-usage-ratio-chart.md#Dev-Agent-Record]

### 아키텍처 패턴 및 제약사항

**URL State Management:**
- **Next.js App Router**: `useSearchParams`, `useRouter` from `next/navigation`
- **Query Parameters**:
  - `range`: 'today' | 'week' | 'month' | 'all' | 'custom'
  - `start`: 'YYYY-MM-DD' (ISO date string)
  - `end`: 'YYYY-MM-DD' (ISO date string)
- **URL Pattern**: `/dashboard?range=week` or `/dashboard?range=custom&start=2025-01-01&end=2025-01-31`
- **State Persistence**: URL params persist on page refresh

**Date Calculation Library:**
- **date-fns** (already installed)
  - `startOfWeek(date)` - 이번 주 시작 계산
  - `startOfMonth(date)` - 이번 달 시작 계산
  - `subDays(date, days)` - N일 전 계산
  - `format(date, 'yyyy-MM-dd')` - ISO 날짜 문자열 변환
  - `parseISO(dateString)` - ISO 문자열을 Date 객체로 변환

**Date Picker Library:**
- **react-datepicker** (needs installation)
  - 사용법: `<DatePicker selected={startDate} onChange={setStartDate} />`
  - 스타일링: Tailwind CSS 커스텀 클래스 적용 가능
  - Locale: 한국어 지원 (`import { ko } from 'date-fns/locale'`)

**Component Architecture:**
```
DashboardPage (Server Component)
  └─ DateRangeFilter (Client Component)
       └─ DatePickerModal (Client Component - conditionally rendered)
  └─ TokenStatsCard (props: range, start, end)
  └─ UsageChart (props: range, start, end)
  └─ ServiceRatioChart (props: range, start, end)
```

**API Modifications:**
```typescript
// app/api/tokens/stats/route.ts
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = searchParams.get('range') || 'all';
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  // Calculate date range
  let dateFilter = {};
  if (range === 'today') {
    dateFilter = { gte: startOfDay(new Date()) };
  } else if (range === 'week') {
    dateFilter = { gte: startOfWeek(new Date()) };
  } else if (range === 'month') {
    dateFilter = { gte: startOfMonth(new Date()) };
  } else if (range === 'custom' && start && end) {
    dateFilter = { gte: parseISO(start), lte: parseISO(end) };
  }

  // Apply to Prisma query
  const stats = await prisma.tokenUsage.aggregate({
    where: {
      userId,
      createdAt: dateFilter
    },
    // ...
  });
}
```

**Props Interface Pattern:**
```typescript
interface DateRangeProps {
  range?: 'today' | 'week' | 'month' | 'all' | 'custom';
  start?: string | null;
  end?: string | null;
}

// Chart components accept these props
export default function TokenStatsCard({ range = 'all', start, end }: DateRangeProps) {
  // Construct API query with params
  const { data } = useQuery({
    queryKey: ['tokenStats', range, start, end],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('range', range);
      if (start) params.set('start', start);
      if (end) params.set('end', end);

      const response = await fetch(`/api/tokens/stats?${params.toString()}`);
      return response.json();
    },
  });
}
```

**Testing Strategy:**
- DateRangeFilter: 드롭다운 변경 시 URL 업데이트 확인
- DatePickerModal: 날짜 선택 및 포맷 변환 검증
- API Routes: range 파라미터별 필터링 동작 확인
- Integration: 차트 컴포넌트가 URL 파라미터 변경에 반응하는지 확인

### Project Structure Notes

**파일 생성 위치:**
- Component: `app/dashboard/DateRangeFilter.tsx`
- Component: `app/dashboard/DatePickerModal.tsx`
- Page: `app/dashboard/page.tsx` (기존 파일 수정)
- Test: `app/dashboard/DateRangeFilter.test.tsx`
- Test: `app/dashboard/DatePickerModal.test.tsx`
- API: `app/api/tokens/stats/route.ts` (기존 파일 수정)
- API: `app/api/tokens/usage/route.ts` (기존 파일 수정)

**의존성:**
- date-fns (이미 설치됨 - Story 4.2)
- react-datepicker (설치 필요: `npm install react-datepicker @types/react-datepicker`)
- Next.js 14 App Router (이미 사용 중)
- React Query / TanStack Query (이미 설치됨)
- Jest + @testing-library/react (이미 설치됨)

**수정 필요한 기존 파일:**
- `app/dashboard/TokenStatsCard.tsx` - props 추가, API 쿼리 수정
- `app/dashboard/UsageChart.tsx` - props 추가, API 쿼리 수정
- `app/dashboard/ServiceRatioChart.tsx` - props 추가, API 쿼리 수정
- `app/api/tokens/stats/route.ts` - range 파라미터 처리 로직 추가
- `app/api/tokens/usage/route.ts` - range 파라미터 처리 로직 추가

**재사용 가능한 기존 파일:**
- `app/providers/QueryProvider.tsx` - React Query 설정
- `app/dashboard/page.tsx` - Dashboard layout pattern

### 기술 상세 (Epic 4 Tech Spec 기반)

**UI Component Structure (Tech Spec Section 3.4):**
```
┌──────────────────────────────────────────────────┐
│ 기간 선택                                         │
│ ┌────────────────────────────────────────────┐  │
│ │ 오늘        ▼                               │  │
│ └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘

커스텀 선택 시:
┌──────────────────────────────────────────────────┐
│ 기간 선택: 커스텀 범위                             │
│                                                  │
│ ┌─────────────────┐  ┌─────────────────┐       │
│ │ 시작: 2025-01-01│  │ 종료: 2025-01-31│       │
│ └─────────────────┘  └─────────────────┘       │
│                                                  │
│     [ 취소 ]           [ 확인 ]                  │
└──────────────────────────────────────────────────┘
```

**DateRangeFilter Implementation (Tech Spec):**
```tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import DatePickerModal from './DatePickerModal';

export default function DateRangeFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRange = searchParams.get('range') || 'all';
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleRangeChange = (range: string) => {
    if (range === 'custom') {
      setShowDatePicker(true);
    } else {
      const params = new URLSearchParams(searchParams.toString());
      params.set('range', range);
      params.delete('start');
      params.delete('end');
      router.push(`/dashboard?${params.toString()}`);
    }
  };

  const handleCustomRange = (start: Date, end: Date) => {
    const params = new URLSearchParams();
    params.set('range', 'custom');
    params.set('start', format(start, 'yyyy-MM-dd'));
    params.set('end', format(end, 'yyyy-MM-dd'));
    router.push(`/dashboard?${params.toString()}`);
    setShowDatePicker(false);
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        기간 선택
      </label>
      <select
        value={currentRange}
        onChange={(e) => handleRangeChange(e.target.value)}
        className="w-full border rounded-md p-2"
      >
        <option value="today">오늘</option>
        <option value="week">이번 주</option>
        <option value="month">이번 달</option>
        <option value="all">전체</option>
        <option value="custom">커스텀 범위</option>
      </select>

      {showDatePicker && (
        <DatePickerModal
          onConfirm={handleCustomRange}
          onCancel={() => setShowDatePicker(false)}
        />
      )}
    </div>
  );
}
```

**DatePickerModal Implementation:**
```tsx
'use client';

import { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface DatePickerModalProps {
  onConfirm: (start: Date, end: Date) => void;
  onCancel: () => void;
}

export default function DatePickerModal({ onConfirm, onCancel }: DatePickerModalProps) {
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date());

  const handleConfirm = () => {
    if (startDate && endDate) {
      onConfirm(startDate, endDate);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-96">
        <h2 className="text-lg font-semibold mb-4">날짜 범위 선택</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">시작 날짜</label>
            <DatePicker
              selected={startDate}
              onChange={(date) => setStartDate(date!)}
              className="w-full border rounded-md p-2"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">종료 날짜</label>
            <DatePicker
              selected={endDate}
              onChange={(date) => setEndDate(date!)}
              className="w-full border rounded-md p-2"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 border rounded-md hover:bg-gray-100"
          >
            취소
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Dashboard Page Integration:**
```tsx
// app/dashboard/page.tsx
import { useSearchParams } from 'next/navigation';
import DateRangeFilter from './DateRangeFilter';
import TokenStatsCard from './TokenStatsCard';
import UsageChart from './UsageChart';
import ServiceRatioChart from './ServiceRatioChart';

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'all';
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  return (
    <div className="space-y-6">
      <DateRangeFilter />

      <TokenStatsCard range={range} start={start} end={end} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UsageChart range={range} start={start} end={end} />
        <ServiceRatioChart range={range} start={start} end={end} />
      </div>
    </div>
  );
}
```

### References

- [Epic 4 Technical Specification: Section 3.4](docs/sprint-artifacts/tech-spec-epic-4.md#34-story-44-시간-범위-필터)
- [Architecture: Section 2.3 - API Endpoints](docs/architecture.md#23-api-엔드포인트)
- [Story 4.1: TokenStatsCard Implementation](docs/sprint-artifacts/4-1-cumulative-token-usage-display.md)
- [Story 4.2: UsageChart Implementation](docs/sprint-artifacts/4-2-daily-monthly-usage-graphs.md)
- [Story 4.3: ServiceRatioChart Implementation](docs/sprint-artifacts/4-3-service-usage-ratio-chart.md)
- [Next.js Documentation: useSearchParams](https://nextjs.org/docs/app/api-reference/functions/use-search-params)
- [date-fns Documentation](https://date-fns.org/docs/Getting-Started)
- [react-datepicker Documentation](https://reactdatepicker.com/)

## Dev Agent Record

### Context Reference

- [Story Context XML](4-4-time-range-filter.context.xml)

### Agent Model Used

<!-- Agent model will be recorded during implementation -->

### Debug Log References

<!-- Dev agent will add debug log references here during implementation -->

### Completion Notes

<!-- Dev agent will add completion notes here after implementation -->

### File List

<!-- Dev agent will add file list here after implementation -->
