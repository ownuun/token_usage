# Story 4.2: 일별/월별 사용량 그래프

Status: done

## Story

As a 사용자,
I want 일별 및 월별 토큰 사용량을 그래프로 보고,
so that 시간에 따른 사용 추이를 시각적으로 파악할 수 있다.

## Acceptance Criteria

1. [x] 일별 사용량 라인 차트 (최근 30일)
2. [x] 월별 사용량 바 차트 (최근 12개월)
3. [x] X축: 날짜, Y축: 토큰 수
4. [x] 호버 시 정확한 수치 툴팁

## Tasks / Subtasks

- [x] Task 1: API 엔드포인트 `/api/tokens/usage` 생성 (AC: #1, #2, #3)
  - [x] 1.1: Query parameter 처리 (`range=30days|12months`)
  - [x] 1.2: Prisma `TokenUsage.findMany()` - date 범위 필터
  - [x] 1.3: 일별/월별 그룹화 로직 (`date-fns` 사용)
  - [x] 1.4: 응답 형식: `{ data: Array<{ date, totalTokens, cost }>, range }` 반환
  - [x] 1.5: 인증 미들웨어 적용 (`getServerSession`)

- [x] Task 2: `UsageChart` 컴포넌트 생성 (AC: #1, #2, #3, #4)
  - [x] 2.1: Recharts 라이브러리 설치 및 설정
  - [x] 2.2: React Query로 `/api/tokens/usage` 데이터 페칭
  - [x] 2.3: `range` prop 기반 Chart 전환 (LineChart/BarChart)
  - [x] 2.4: XAxis (날짜), YAxis (토큰 수 - K 단위 포맷)
  - [x] 2.5: Tooltip 설정 (toLocaleString, 날짜 레이블)
  - [x] 2.6: Skeleton 로딩 상태
  - [x] 2.7: ResponsiveContainer (높이 320px)

- [x] Task 3: Dashboard 페이지에 통합 (AC: #1, #2)
  - [x] 3.1: `app/dashboard/page.tsx`에 `UsageChart` 2개 추가
  - [x] 3.2: 첫 번째 차트: `<UsageChart range="30days" />`
  - [x] 3.3: 두 번째 차트: `<UsageChart range="12months" />`
  - [x] 3.4: Grid 레이아웃 확장 (기존 TokenStatsCard 아래 배치)

- [x] Task 4: 테스트 작성
  - [x] 4.1: API 엔드포인트 단위 테스트 (인증, 날짜 범위, 그룹화 로직)
  - [x] 4.2: 컴포넌트 렌더링 테스트 (차트 전환, 툴팁, 데이터 표시)

## Dev Notes

### 이전 Story에서의 학습 내용

**From Story 4.1 (Status: done)**

- **React Query Provider 설정 완료**: `app/providers/QueryProvider.tsx` 생성됨, 5분 캐싱 설정 적용
- **Dashboard 레이아웃**: Grid 레이아웃 (md:grid-cols-2 lg:grid-cols-3) 확립됨
- **API 패턴**: `/api/tokens/stats`와 동일한 인증 및 응답 패턴 재사용
- **Testing Setup**: Jest 설정 완료 (jose/openid-client 지원, Response.json polyfill)
- **UI 스타일**: Tailwind CSS, bg-white rounded-lg shadow p-6 카드 스타일 확립

**새로운 파일 및 서비스:**
- `app/providers/QueryProvider.tsx` - React Query context (재사용)
- `app/dashboard/TokenStatsCard.tsx` - 통계 카드 컴포넌트 (참고용)
- `app/api/tokens/stats/route.ts` - 집계 API 패턴 (참고용)

**기술 부채:**
- 없음 - Story 4.1 완전히 완료됨

[Source: docs/sprint-artifacts/4-1-cumulative-token-usage-display.md#Dev-Agent-Record]

### 아키텍처 패턴 및 제약사항

**데이터 모델:**
- `TokenUsage` 테이블 사용 (일별 집계 테이블)
- `date` 필드: `DateTime @db.Date` 타입
- 인덱스: `@@index([userId, date])` 활용 → 빠른 범위 쿼리

**날짜 처리:**
- **date-fns 라이브러리** 사용
  - `subDays(date, 30)` - 30일 전 날짜 계산
  - `subMonths(date, 12)` - 12개월 전 날짜 계산
  - `format(date, 'yyyy-MM-dd')` - 일별 그룹화 키
  - `format(date, 'yyyy-MM')` - 월별 그룹화 키

**그룹화 로직:**
- 일별 (30days): `TokenUsage` 레코드를 `yyyy-MM-dd` 키로 그룹화
- 월별 (12months): `TokenUsage` 레코드를 `yyyy-MM` 키로 그룹화
- `reduce()` 사용하여 `totalTokens` 및 `cost` 합산

**인증:**
- NextAuth.js `getServerSession(authOptions)` 필수
- `lib/auth.ts`에서 authOptions import

**UI 컴포넌트:**
- **Recharts** 라이브러리 사용
  - `LineChart` + `Line` - 일별 사용량 (추세 강조)
  - `BarChart` + `Bar` - 월별 사용량 (비교 강조)
  - `ResponsiveContainer` - 반응형 크기 조절
  - `Tooltip` - 호버 시 상세 정보
- Tailwind CSS 스타일
- React Query 캐싱 (5분 staleTime)

### Project Structure Notes

**파일 생성 위치:**
- API Route: `app/api/tokens/usage/route.ts`
- Component: `app/dashboard/UsageChart.tsx`
- Page: `app/dashboard/page.tsx` (기존 파일 수정)

**의존성:**
- Recharts (설치 필요): `npm install recharts`
- date-fns (설치 필요): `npm install date-fns`
- Prisma ORM (이미 설치됨)
- React Query / TanStack Query (이미 설치됨 - Story 4.1)
- Next.js 14 App Router

**재사용 가능한 기존 파일:**
- `app/providers/QueryProvider.tsx` - 이미 생성됨
- `lib/auth.ts` - authOptions
- `lib/prisma.ts` - Prisma 클라이언트

### 기술 상세 (Epic 4 Tech Spec 기반)

**API 응답 형식:**
```typescript
{
  data: Array<{
    date: string;        // "2025-01-15" 또는 "2025-01"
    totalTokens: number;
    cost: number;
  }>;
  range: '30days' | '12months';
}
```

**컴포넌트 UI 구조:**
```
┌─────────────────────────────────────────────────────┐
│ 일별 사용량 (최근 30일)                              │
│                                                      │
│    토큰 수                                          │
│     ↑                                               │
│  150K│        ╱╲                                     │
│  100K│      ╱    ╲      ╱╲                          │
│   50K│    ╱        ╲  ╱    ╲                        │
│     0└────────────────────────→ 날짜               │
│       01-01  01-08  01-15  01-22  01-30            │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ 월별 사용량 (최근 12개월)                            │
│                                                      │
│    토큰 수                                          │
│     ↑                                               │
│  500K│  ▐█▌           ▐█▌                           │
│  250K│  ▐█▌ ▐█▌ ▐█▌ ▐█▌                            │
│     0└────────────────────────→ 월                 │
│       2024-02  2024-05  2024-08  2024-11  2025-01  │
└─────────────────────────────────────────────────────┘
```

**Recharts 설정 예시:**
```tsx
<ResponsiveContainer width="100%" height={320}>
  <LineChart data={data.data}>
    <CartesianGrid strokeDasharray="3 3" />
    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
    <YAxis
      tick={{ fontSize: 12 }}
      tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
    />
    <Tooltip
      formatter={(value: number) => [value.toLocaleString(), '토큰']}
      labelFormatter={(label) => `날짜: ${label}`}
    />
    <Legend />
    <Line
      type="monotone"
      dataKey="totalTokens"
      stroke="#8884d8"
      name="토큰 수"
    />
  </LineChart>
</ResponsiveContainer>
```

### References

- [Epic 4 Technical Specification: Section 3.2](docs/sprint-artifacts/tech-spec-epic-4.md#32-story-42-일별월별-사용량-그래프)
- [Architecture: Section 3.1 - TokenUsage Model](docs/architecture.md#31-핵심-엔티티)
- [Architecture: Section 5.1 - API Design](docs/architecture.md#51-실시간-요청-추적-시스템-핵심)
- [Story 4.1: Completion Notes](docs/sprint-artifacts/4-1-cumulative-token-usage-display.md#Completion-Notes)

## Dev Agent Record

### Context Reference

- [Story Context XML](4-2-daily-monthly-usage-graphs.context.xml)

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

<!-- Dev agent will add debug log references here during implementation -->

### Completion Notes

**Status**: ✅ All tasks completed successfully

**Implementation Summary**:
- Task 1 (API Endpoint): Created `/api/tokens/usage` with date range filtering (30days/12months), date grouping logic (daily/monthly), and authentication middleware
- Task 2 (UsageChart Component): Implemented responsive chart component with dynamic switching between LineChart (daily) and BarChart (monthly), including skeleton loading and error states
- Task 3 (Dashboard Integration): Added both chart instances to dashboard page with responsive grid layout
- Task 4 (Tests): Created comprehensive unit tests for both API route (9 tests) and component (13 tests) - all passing

**Dependencies Installed**:
- `recharts` ^2.x.x - Chart library for visualization
- `date-fns` ^3.x.x - Date manipulation and formatting

**Key Implementation Details**:
- API uses Prisma `TokenUsage.findMany()` with indexed date range queries for performance
- Date grouping implemented with `reduce()` and `date-fns` format functions
- Chart component uses React Query with 5-minute staleTime for caching
- Responsive design: charts stack on mobile, side-by-side on large screens
- Y-axis displays tokens in K format (e.g., 50000 → 50K)
- Tooltip shows exact values with toLocaleString formatting

**Build Status**: ✅ Production build successful (no errors)
**Test Results**: ✅ 22/22 tests passing

**Technical Notes**:
- Recharts SVG rendering is limited in JSDOM test environment, so component tests validate ResponsiveContainer presence instead of full SVG structure
- API route tests use mocked NextRequest objects (with url property) to avoid jest.setup.js Request polyfill conflicts
- All acceptance criteria met:
  - ✅ AC #1: 일별 사용량 라인 차트 (최근 30일)
  - ✅ AC #2: 월별 사용량 바 차트 (최근 12개월)
  - ✅ AC #3: X축: 날짜, Y축: 토큰 수
  - ✅ AC #4: 호버 시 정확한 수치 툴팁

### File List

**Created Files**:
1. `app/api/tokens/usage/route.ts` - API endpoint for time-series usage data
2. `app/api/tokens/usage/route.test.ts` - API endpoint tests (9 tests)
3. `app/dashboard/UsageChart.tsx` - Chart component with LineChart/BarChart
4. `app/dashboard/UsageChart.test.tsx` - Component tests (13 tests)

**Modified Files**:
1. `app/dashboard/page.tsx` - Added UsageChart integration with responsive grid
2. `package.json` - Added recharts and date-fns dependencies
3. `docs/sprint-artifacts/sprint-status.yaml` - Updated story status to in-progress
4. `docs/sprint-artifacts/4-2-daily-monthly-usage-graphs.md` - This file (completion notes)
