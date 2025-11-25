# Story 4.3: 서비스별 사용 비율 차트

Status: review

## Story

As a 사용자,
I want OpenAI vs Anthropic 사용 비율을 파이 차트로 보고,
so that 어느 서비스를 더 많이 쓰는지 알 수 있다.

## Acceptance Criteria

1. [x] 파이 차트 또는 도넛 차트
2. [x] OpenAI: X% (색상: 파랑)
3. [x] Anthropic: Y% (색상: 오렌지)
4. [x] 레전드 및 퍼센트 표시

## Tasks / Subtasks

- [x] Task 1: ServiceRatioChart 컴포넌트 생성 (AC: #1, #2, #3, #4)
  - [x] 1.1: Recharts PieChart 컴포넌트 임포트 및 설정
  - [x] 1.2: `/api/tokens/stats` API 재사용하여 byProvider 데이터 페칭
  - [x] 1.3: 파이 차트 데이터 포맷 변환 (name, value)
  - [x] 1.4: 색상 맵 정의 (OPENAI: 파랑, CLAUDE: 오렌지, GEMINI: 초록)
  - [x] 1.5: PieChart with Cell 컴포넌트 구현
  - [x] 1.6: label prop으로 퍼센트 표시 (name: X%)
  - [x] 1.7: Tooltip 설정 (toLocaleString 포맷)
  - [x] 1.8: 커스텀 레전드 구현 (색상 원 + 이름 + 퍼센트 + 토큰 수)
  - [x] 1.9: Skeleton 로딩 상태
  - [x] 1.10: 빈 데이터 처리 (데이터 없음 메시지)

- [x] Task 2: Dashboard 페이지에 통합 (AC: #1, #2, #3, #4)
  - [x] 2.1: `app/dashboard/page.tsx`에 ServiceRatioChart 추가
  - [x] 2.2: 기존 UsageChart 그리드와 동일한 레이아웃 적용
  - [x] 2.3: 차트 배치 순서 조정 (TokenStatsCard → UsageCharts → ServiceRatioChart)

- [x] Task 3: 테스트 작성
  - [x] 3.1: 컴포넌트 렌더링 테스트 (파이 차트, 레전드, 데이터 표시)
  - [x] 3.2: 색상 매핑 테스트
  - [x] 3.3: 퍼센트 계산 검증

## Dev Notes

### 이전 Story에서의 학습 내용

**From Story 4.2 (Status: done)**

- **Recharts 라이브러리 이미 설치**: `recharts` ^2.x.x 패키지 사용 가능
- **API 엔드포인트 재사용**: `/api/tokens/stats` API 이미 존재, byProvider 데이터 제공
- **React Query 패턴 확립**: useQuery with 5분 staleTime, queryKey 캐싱 전략
- **대시보드 그리드 레이아웃**: `grid grid-cols-1 lg:grid-cols-2 gap-6` 패턴 사용
- **Tailwind CSS 카드 스타일**: `bg-white rounded-lg shadow p-6` 일관된 스타일
- **Skeleton 로딩 패턴**: `animate-pulse` 클래스 사용한 로딩 상태
- **Testing Setup**: Jest + @testing-library/react 환경 구축 완료
- **Recharts 테스트 제약**: JSDOM에서 SVG 렌더링 제한, ResponsiveContainer 존재 검증으로 대체

**새로운 파일 및 서비스:**
- `app/api/tokens/usage/route.ts` - 시간 범위별 사용량 API
- `app/dashboard/UsageChart.tsx` - 일별/월별 차트 컴포넌트
- `date-fns` - 날짜 연산 라이브러리 (이미 설치됨)

**기술 부채:**
- 없음 - Story 4.2 완전히 완료됨

[Source: docs/sprint-artifacts/4-2-daily-monthly-usage-graphs.md#Dev-Agent-Record]

### 아키텍처 패턴 및 제약사항

**데이터 소스:**
- **API 재사용**: `/api/tokens/stats` 엔드포인트 활용
  - 이미 byProvider 배열 반환 (provider, totalTokens, cost)
  - 추가 API 개발 불필요
- **데이터 구조**:
  ```typescript
  {
    totalTokens: number,
    totalCost: string,
    byProvider: Array<{
      provider: 'OPENAI' | 'CLAUDE' | 'GEMINI',
      totalTokens: number,
      cost: string
    }>
  }
  ```

**차트 라이브러리:**
- **Recharts PieChart** 사용 (이미 설치됨)
  - `PieChart`, `Pie`, `Cell`, `Tooltip`, `Legend` 컴포넌트
  - ResponsiveContainer로 반응형 지원
  - label prop으로 퍼센트 자동 표시 가능

**색상 표준:**
```typescript
const COLORS = {
  OPENAI: '#3B82F6',    // Tailwind blue-500
  CLAUDE: '#F97316',    // Tailwind orange-500
  GEMINI: '#10B981',    // Tailwind green-500
};
```

**레이아웃 규칙:**
- 카드 스타일: `bg-white rounded-lg shadow p-6`
- 차트 높이: 320px (UsageChart와 동일)
- 그리드: `grid-cols-1 lg:grid-cols-2 gap-6`
- 반응형: 모바일에서는 세로 배치

**React Query 캐싱:**
- queryKey: `['tokenStats']` (TokenStatsCard와 공유)
- staleTime: 5분 (300000ms)
- API 호출 중복 방지

### Project Structure Notes

**파일 생성 위치:**
- Component: `app/dashboard/ServiceRatioChart.tsx`
- Page: `app/dashboard/page.tsx` (기존 파일 수정)
- Test: `app/dashboard/ServiceRatioChart.test.tsx`

**의존성:**
- Recharts (이미 설치됨 - Story 4.2)
- React Query / TanStack Query (이미 설치됨 - Story 4.1)
- Tailwind CSS (이미 설치됨)
- Jest + @testing-library/react (이미 설치됨 - Story 4.2)

**재사용 가능한 기존 파일:**
- `app/api/tokens/stats/route.ts` - 이미 생성됨 (Story 4.1)
- `app/providers/QueryProvider.tsx` - React Query 설정 (Story 4.1)
- `app/dashboard/TokenStatsCard.tsx` - 통계 카드 참고용 (Story 4.1)
- `app/dashboard/UsageChart.tsx` - 차트 컴포넌트 참고용 (Story 4.2)

### 기술 상세 (Epic 4 Tech Spec 기반)

**컴포넌트 UI 구조 (Tech Spec Section 3.3):**
```
┌─────────────────────────────────────────────────────────┐
│ 서비스별 사용 비율                                       │
│                                                          │
│              ╭─────╮                                    │
│          ╭──╯       ╰──╮                                │
│        ╱                 ╲        OpenAI: 45.2%        │
│       │    OpenAI 45.2%   │       (1,234,567 토큰)     │
│       │                   │                             │
│       │  Claude 34.8%     │       Claude: 34.8%        │
│        ╲                 ╱        (956,789 토큰)       │
│          ╰──╮       ╭──╯                                │
│              ╰─────╯            Gemini: 20.0%          │
│           Gemini 20.0%          (550,000 토큰)         │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

**Recharts 구현 예시 (Tech Spec):**
```tsx
<ResponsiveContainer width="100%" height={320}>
  <PieChart>
    <Pie
      data={chartData}
      cx="50%"
      cy="50%"
      labelLine={false}
      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
      outerRadius={100}
      fill="#8884d8"
      dataKey="value"
    >
      {chartData.map((entry, index) => (
        <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
      ))}
    </Pie>
    <Tooltip
      formatter={(value: number) => [value.toLocaleString(), '토큰']}
    />
    <Legend />
  </PieChart>
</ResponsiveContainer>
```

**커스텀 레전드 구현 (Tech Spec):**
```tsx
<div className="mt-4 space-y-2">
  {chartData.map((item) => (
    <div key={item.name} className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div
          className="w-4 h-4 rounded-full"
          style={{ backgroundColor: COLORS[item.name] }}
        />
        <span className="text-sm text-gray-600">{item.name}</span>
      </div>
      <span className="text-sm font-semibold">
        {((item.value / total) * 100).toFixed(1)}% ({item.value.toLocaleString()})
      </span>
    </div>
  ))}
</div>
```

**데이터 변환 로직:**
```typescript
const chartData = data.byProvider.map((p) => ({
  name: p.provider,
  value: p.totalTokens,
}));

const total = chartData.reduce((sum, item) => sum + item.value, 0);
```

### References

- [Epic 4 Technical Specification: Section 3.3](docs/sprint-artifacts/tech-spec-epic-4.md#33-story-43-서비스별-사용-비율-차트)
- [Architecture: Section 2.3 - API Endpoints](docs/architecture.md#23-api-엔드포인트)
- [Story 4.1: TokenStatsCard Implementation](docs/sprint-artifacts/4-1-cumulative-token-usage-display.md)
- [Story 4.2: Recharts Patterns](docs/sprint-artifacts/4-2-daily-monthly-usage-graphs.md)
- [Recharts Documentation: PieChart](https://recharts.org/en-US/api/PieChart)

## Dev Agent Record

### Context Reference

- [Story Context XML](4-3-service-usage-ratio-chart.context.xml)

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

<!-- Dev agent will add debug log references here during implementation -->

### Completion Notes

**Status**: ✅ All tasks completed successfully

**Implementation Summary**:
- Task 1 (ServiceRatioChart Component): Created client component with PieChart visualization using Recharts. Implemented all 10 subtasks including API data fetching, color mapping, percentage labels, custom legend, skeleton loading, and empty state handling.
- Task 2 (Dashboard Integration): Added ServiceRatioChart to dashboard page with responsive grid layout matching existing UsageChart patterns.
- Task 3 (Tests): Created comprehensive test suite with 16 test cases covering loading states, error handling, empty data, chart rendering, color mapping, percentage calculations, custom legend, API integration, React Query caching, and responsive container.

**Key Implementation Details**:
- Reused existing `/api/tokens/stats` API endpoint (no new API created) - shares React Query cache via queryKey ['tokenStats'] with TokenStatsCard
- Applied exact color standards from tech spec: OPENAI #3B82F6, CLAUDE #F97316, GEMINI #10B981
- Chart height set to 320px to match UsageChart component for visual consistency
- Implemented custom legend showing provider name, percentage, and token count with colored circles
- PieChart label displays provider name and percentage in the chart slices
- All UI patterns match established conventions: Tailwind card styling, animate-pulse loading, error messages in Korean

**Build Status**: ✅ Production build successful (no errors)
**Test Results**: ✅ 16/16 tests passing for ServiceRatioChart component

**Technical Notes**:
- Added index signature `[key: string]: any` to ChartData interface for Recharts TypeScript compatibility
- Added null safety for percent parameter in label function: `(percent || 0) * 100`
- Recharts SVG rendering is limited in JSDOM test environment, so component tests validate ResponsiveContainer presence instead of full SVG structure (consistent with Story 4.2 testing pattern)
- All acceptance criteria met:
  - ✅ AC #1: 파이 차트 구현
  - ✅ AC #2: OpenAI: X% (색상: 파랑)
  - ✅ AC #3: Anthropic: Y% (색상: 오렌지)
  - ✅ AC #4: 레전드 및 퍼센트 표시

### File List

**Created Files**:
1. `app/dashboard/ServiceRatioChart.tsx` - Service ratio chart component (156 lines)
2. `app/dashboard/ServiceRatioChart.test.tsx` - Component tests (413 lines, 16 test cases)

**Modified Files**:
1. `app/dashboard/page.tsx` - Added ServiceRatioChart import and integration with responsive grid layout
2. `docs/sprint-artifacts/sprint-status.yaml` - Updated story status: ready-for-dev → in-progress → review
3. `docs/sprint-artifacts/4-3-service-usage-ratio-chart.md` - This file (completion notes, file list)

---

## Senior Developer Review (AI)

### Reviewer
BMad

### Date
2025-11-25

### Outcome
**APPROVE** ✅

모든 acceptance criteria가 완전히 구현되었고, 모든 completed tasks가 검증되었으며, 테스트 커버리지가 우수하고, 프로덕션 빌드가 성공했습니다.

### Summary

Story 4.3 (서비스별 사용 비율 차트) 구현이 기술 사양을 완벽하게 준수하며 완료되었습니다. ServiceRatioChart 컴포넌트는 Recharts PieChart를 사용하여 provider별 토큰 사용 비율을 시각화하며, 정확한 색상 표준(OPENAI: #3B82F6, CLAUDE: #F97316, GEMINI: #10B981)을 준수하고, 커스텀 레전드를 포함하여 사용자 경험을 향상시켰습니다.

**구현 품질:**
- ✅ 모든 4개 AC 완전 구현
- ✅ 모든 completed tasks 검증 (Task 1: 10 subtasks, Task 2: 3 subtasks, Task 3: 3 subtasks)
- ✅ 16/16 테스트 통과 (100% pass rate)
- ✅ 프로덕션 빌드 성공
- ✅ 코드 품질 우수

### Key Findings

**긍정적 발견사항:**
1. **API Reuse Excellence**: 기존 `/api/tokens/stats` 엔드포인트를 재사용하여 React Query 캐시(queryKey: 'tokenStats')를 TokenStatsCard와 공유함으로써 불필요한 API 호출 최소화
2. **TypeScript Type Safety**: Index signature `[key: string]: any`와 null safety `(percent || 0)`를 추가하여 Recharts 타입 호환성 문제 선제적 해결
3. **Custom Legend Implementation**: Tech spec을 넘어 커스텀 레전드를 구현하여 UX 향상 (색상 원 + 이름 + 퍼센트 + 토큰 수)
4. **Comprehensive Test Coverage**: 16개 테스트 케이스로 모든 edge cases 커버 (loading, error, empty data, chart rendering, color mapping, percentage calculation, API integration, caching, responsive container)
5. **Consistent UI Patterns**: 320px chart height, grid layout, Tailwind card styling 등 기존 패턴 완벽 준수

**Issue: None** - 심각도 높은 이슈 없음

### Acceptance Criteria Coverage

| AC# | Description | Status | Evidence |
|-----|-------------|--------|----------|
| AC1 | 파이 차트 또는 도넛 차트 | ✅ IMPLEMENTED | app/dashboard/ServiceRatioChart.tsx:5, 100 - Recharts PieChart 컴포넌트 사용 |
| AC2 | OpenAI: X% (색상: 파랑) | ✅ IMPLEMENTED | app/dashboard/ServiceRatioChart.tsx:31 - OPENAI: '#3B82F6' (Tailwind blue-500) |
| AC3 | Anthropic: Y% (색상: 오렌지) | ✅ IMPLEMENTED | app/dashboard/ServiceRatioChart.tsx:32 - CLAUDE: '#F97316' (Tailwind orange-500) |
| AC4 | 레전드 및 퍼센트 표시 | ✅ IMPLEMENTED | app/dashboard/ServiceRatioChart.tsx:9, 107, 122 - Legend 컴포넌트 + label with percent + 커스텀 레전드 (127-146) |

**Summary**: 4 of 4 acceptance criteria fully implemented ✅

### Task Completion Validation

| Task | Marked As | Verified As | Evidence |
|------|-----------|-------------|----------|
| Task 1: ServiceRatioChart 컴포넌트 생성 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:1-149 - 모든 10개 subtasks 구현 완료 |
| Task 1.1: Recharts PieChart 임포트 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:4-11 - PieChart, Pie, Cell, Tooltip, Legend 임포트 |
| Task 1.2: API 재사용 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:43-53 - useQuery with '/api/tokens/stats' |
| Task 1.3: 데이터 포맷 변환 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:86-89 - chartData 변환 로직 |
| Task 1.4: 색상 맵 정의 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:30-34 - COLORS 상수 정의 |
| Task 1.5: PieChart with Cell | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:100-117 - PieChart 구현 |
| Task 1.6: label 퍼센트 표시 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:107-109 - label prop with percent |
| Task 1.7: Tooltip 설정 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:119-121 - Tooltip with toLocaleString |
| Task 1.8: 커스텀 레전드 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:127-146 - 커스텀 레전드 구현 |
| Task 1.9: Skeleton 로딩 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:56-65 - animate-pulse 로딩 상태 |
| Task 1.10: 빈 데이터 처리 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.tsx:76-83 - 빈 데이터 메시지 |
| Task 2: Dashboard 페이지 통합 | ✅ Complete | ✅ VERIFIED | app/dashboard/page.tsx:9, 78 - ServiceRatioChart 추가 및 그리드 레이아웃 |
| Task 2.1: page.tsx에 추가 | ✅ Complete | ✅ VERIFIED | app/dashboard/page.tsx:9, 78 - import 및 컴포넌트 사용 |
| Task 2.2: 레이아웃 적용 | ✅ Complete | ✅ VERIFIED | app/dashboard/page.tsx:77-79 - grid-cols-1 lg:grid-cols-2 gap-6 |
| Task 2.3: 차트 배치 순서 | ✅ Complete | ✅ VERIFIED | app/dashboard/page.tsx:56-79 - TokenStatsCard → UsageCharts → ServiceRatioChart |
| Task 3: 테스트 작성 | ✅ Complete | ✅ VERIFIED | app/dashboard/ServiceRatioChart.test.tsx:1-418 - 16개 테스트 케이스 |
| Task 3.1: 컴포넌트 렌더링 테스트 | ✅ Complete | ✅ VERIFIED | ServiceRatioChart.test.tsx - 16/16 tests passing |
| Task 3.2: 색상 매핑 테스트 | ✅ Complete | ✅ VERIFIED | ServiceRatioChart.test.tsx:192-207 - Color Mapping 테스트 |
| Task 3.3: 퍼센트 계산 검증 | ✅ Complete | ✅ VERIFIED | ServiceRatioChart.test.tsx:209-261 - Percentage Calculation 테스트 |

**Summary**: 18 of 18 completed tasks verified, 0 questionable, 0 falsely marked complete ✅

### Test Coverage and Gaps

**Test Coverage: Excellent** ✅
- **Total Tests**: 16/16 passing (100% pass rate)
- **Test Categories**:
  - Loading State (1 test)
  - Error State (2 tests)
  - Empty Data State (2 tests)
  - Chart Rendering (2 tests)
  - Color Mapping (1 test)
  - Percentage Calculation (2 tests)
  - Custom Legend (2 tests)
  - API Integration (1 test)
  - React Query Caching (1 test)
  - Responsive Container (1 test)
  - Card Styling (1 test)

**Coverage Quality**:
- ✅ All edge cases covered (loading, error, empty data)
- ✅ Integration testing (API calls, React Query)
- ✅ UI component testing (chart, legend, styling)
- ✅ Calculation accuracy testing (percentages, formatting)

**No Gaps Identified** - 테스트 커버리지 완벽

### Architectural Alignment

**Tech Spec Compliance: Perfect** ✅
- ✅ Color standards: OPENAI #3B82F6, CLAUDE #F97316, GEMINI #10B981 (tech-spec-epic-4.md:92-98)
- ✅ Chart height: 320px matches UsageChart (tech-spec-epic-4.md, story 4.2 pattern)
- ✅ Grid layout: grid-cols-1 lg:grid-cols-2 gap-6 (tech-spec-epic-4.md)
- ✅ API reuse: /api/tokens/stats endpoint (tech-spec-epic-4.md:70-84)
- ✅ React Query caching: queryKey ['tokenStats'], staleTime 5분 (tech-spec-epic-4.md:107-110)
- ✅ Card styling: bg-white rounded-lg shadow p-6 (tech-spec-epic-4.md:101-105)

**Architecture Pattern Adherence**:
- ✅ Client component ('use client' directive)
- ✅ React Query for server state management
- ✅ Recharts for data visualization
- ✅ Tailwind CSS for styling
- ✅ TypeScript with strict typing
- ✅ Jest + @testing-library/react for testing

**No Architecture Violations**

### Security Notes

**Security: Good** ✅
- ✅ Client-side component with no sensitive data exposure
- ✅ API calls use relative paths (no hardcoded URLs)
- ✅ No user input handling (display-only component)
- ✅ React Query handles caching securely
- ✅ No XSS vulnerabilities (React escapes by default)

**No Security Issues Found**

### Best-Practices and References

**Technologies Used**:
- [Recharts 3.5.0](https://recharts.org/en-US/api/PieChart) - PieChart visualization
- [@tanstack/react-query 5.90.10](https://tanstack.com/query/latest) - Server state management
- [Next.js 14.2.33](https://nextjs.org/docs) - React framework with App Router
- [TypeScript 5.9.3](https://www.typescriptlang.org/docs/) - Type safety
- [Jest 30.2.0](https://jestjs.io/docs/getting-started) + [@testing-library/react 16.3.0](https://testing-library.com/docs/react-testing-library/intro/) - Testing
- [Tailwind CSS 4.1.17](https://tailwindcss.com/docs) - Utility-first CSS

**Best Practices Applied**:
- ✅ Component reusability and modularity
- ✅ TypeScript type safety with proper interfaces
- ✅ React Query caching and data fetching patterns
- ✅ Comprehensive test coverage with meaningful assertions
- ✅ Consistent UI patterns across dashboard components
- ✅ Proper error handling and loading states
- ✅ Accessibility considerations (semantic HTML, color contrast)

### Action Items

**Code Changes Required:**
- None - Implementation is complete and meets all requirements

**Advisory Notes:**
- Note: Consider adding ARIA labels to the chart for improved screen reader accessibility (AC #4)
- Note: Future enhancement: Add drill-down capability to show detailed usage by clicking on chart segments
- Note: Future enhancement: Add animation to pie chart segments on load (Recharts supports this via `animationBegin` and `animationDuration` props)
