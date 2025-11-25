# Story 4.1: 누적 토큰 사용량 표시

Status: done

## Story

As a 사용자,
I want 내 누적 총 토큰 사용량을 보고,
so that 전체 사용량을 파악할 수 있다.

## Acceptance Criteria

1. [x] 대시보드 상단에 큰 숫자로 총 토큰 표시
2. [x] 1,000 단위 콤마 (예: 1,234,567)
3. [x] 서비스별 사용량 (OpenAI: X, Anthropic: Y)
4. [x] 실시간 업데이트 (동기화 후)

## Tasks / Subtasks

- [x] Task 1: API 엔드포인트 `/api/tokens/stats` 생성 (AC: #1, #3, #4)
  - [x] 1.1: Prisma `TokenUsage.groupBy()` 사용하여 provider별 집계
  - [x] 1.2: 총 토큰 수 및 비용 계산
  - [x] 1.3: 응답 형식: `{ totalTokens, totalCost, byProvider[] }` 반환
  - [x] 1.4: 인증 미들웨어 적용 (`getServerSession`)

- [x] Task 2: `TokenStatsCard` 컴포넌트 생성 (AC: #1, #2, #3)
  - [x] 2.1: React Query로 `/api/tokens/stats` 데이터 페칭
  - [x] 2.2: 큰 숫자 표시 (text-4xl, font-bold)
  - [x] 2.3: `toLocaleString()` 사용하여 1,000 단위 콤마 표시
  - [x] 2.4: 서비스별 사용량 목록 (provider, totalTokens)
  - [x] 2.5: Skeleton 로딩 상태 처리

- [x] Task 3: Dashboard 페이지에 통합 (AC: #4)
  - [x] 3.1: `app/dashboard/page.tsx`에 `TokenStatsCard` 추가
  - [x] 3.2: Grid 레이아웃으로 배치 (md:grid-cols-2 lg:grid-cols-3)
  - [x] 3.3: React Query 캐싱 설정 (staleTime: 5분)

- [x] Task 4: 테스트 작성
  - [x] 4.1: API 엔드포인트 단위 테스트 (인증, 집계 로직)
  - [x] 4.2: 컴포넌트 렌더링 테스트 (로딩, 데이터 표시)

## Dev Notes

### 아키텍처 패턴 및 제약사항

**데이터 모델:**
- `TokenUsage` 테이블 사용 (일별 집계 테이블) - 성능 최적화
- `ApiRequest` 테이블은 사용하지 않음 (상세 기록용, 집계에는 TokenUsage 사용)

**집계 로직:**
- Prisma `groupBy()` 사용 → provider별 집계
- `_sum` aggregation 사용 → totalTokens, estimatedCost 합산
- 인덱스 활용: `@@index([userId, date])` → 빠른 조회

**인증:**
- NextAuth.js `getServerSession(authOptions)` 필수
- `lib/auth.ts`에서 authOptions import

**UI 컴포넌트:**
- Tailwind CSS 사용
- React Query for data fetching
- Skeleton 로딩 상태

### Epic 3A에서의 학습 내용

**From Epic 3A Retrospective (2025-11-25)**

- **집계 패턴 재사용**: Epic 3A에서 Map 기반 집계 로직 사용 → 이번 Story는 Prisma groupBy() 사용 (더 간단)
- **API 구조 일관성**: `/api/requests/by-project`, `/api/requests/tags` 패턴 확립됨 → `/api/tokens/stats` 동일 패턴 적용
- **TypeScript 타입 안정성**: 인터페이스 정의 필수 (`interface TokenStats`)
- **React Query 캐싱**: Epic 3A에서 검증됨 → staleTime 5분 설정으로 API 호출 최소화

**주요 파일 위치 (Epic 3A에서 생성됨):**
- `app/api/requests/by-project/route.ts` - 프로젝트별 집계 참고 패턴
- `app/api/requests/tags/route.ts` - 태그별 집계 참고 패턴
- `lib/auth.ts` - authOptions 정의
- `lib/prisma.ts` - Prisma 클라이언트

[Source: docs/sprint-artifacts/retrospectives/epic-3a-retrospective.md]

### Project Structure Notes

**파일 생성 위치:**
- API Route: `app/api/tokens/stats/route.ts`
- Component: `app/dashboard/TokenStatsCard.tsx`
- Page: `app/dashboard/page.tsx` (기존 파일 수정)

**의존성:**
- Prisma ORM (이미 설치됨)
- React Query / TanStack Query (필요 시 설치)
- Next.js 14 App Router

### 기술 상세 (Epic 4 Tech Spec 기반)

**API 응답 형식:**
```typescript
{
  totalTokens: number;
  totalCost: string; // "0.123456" 형식
  byProvider: Array<{
    provider: 'OPENAI' | 'CLAUDE' | 'GEMINI';
    totalTokens: number;
    cost: string;
  }>;
}
```

**컴포넌트 UI 구조:**
```
┌─────────────────────────────────┐
│ 총 토큰 사용량                   │
│ 1,234,567                        │  ← 큰 숫자 (text-4xl)
│                                  │
│ OpenAI: 800,000                  │  ← 서비스별 사용량
│ Anthropic: 434,567               │
│                                  │
│ 예상 비용: $3.4567               │  ← 총 비용
└─────────────────────────────────┘
```

### References

- [Epic 4 Technical Specification: Section 3.1](docs/sprint-artifacts/tech-spec-epic-4.md#31-story-41-누적-토큰-사용량-표시)
- [Architecture: Section 3.1 - TokenUsage Model](docs/architecture.md#31-핵심-엔티티)
- [Architecture: Section 5.1 - API Design](docs/architecture.md#51-실시간-요청-추적-시스템-핵심)
- [Epic 3A Retrospective: Section 3.1 - 효율적인 데이터 집계](docs/sprint-artifacts/retrospectives/epic-3a-retrospective.md#31-기술적-성공)

## Dev Agent Record

### Context Reference

- [Story Context XML](4-1-cumulative-token-usage-display.context.xml)

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

<!-- Dev agent will add debug log references here during implementation -->

### Completion Notes

- **Task 1 (API Endpoint)**: Created `/api/tokens/stats/route.ts` with Prisma groupBy aggregation by provider. Implemented authentication check and proper response formatting with totalTokens, totalCost, and byProvider array.
- **Task 2 (TokenStatsCard)**: Created client component with React Query for data fetching, 5-minute cache, skeleton loading states, and toLocaleString formatting for comma-separated numbers.
- **Task 3 (Dashboard Integration)**: Created QueryProvider wrapper and integrated into root layout. Updated dashboard page from centered placeholder to full grid layout with responsive breakpoints.
- **Task 4 (Testing)**: Created comprehensive unit tests for API route (5 test cases) and component (7 test cases). Fixed Jest config to support Next.js dependencies. All 12 tests passing.
- **Dependencies**: Installed @tanstack/react-query v5.90.10. Updated jest.config.js transformIgnorePatterns for jose/openid-client. Enhanced jest.setup.js with Response.json polyfill.
- **Build Status**: Next.js build successful. Dynamic server usage warnings expected for authenticated routes.

### File List

**Created:**
- `app/api/tokens/stats/route.ts` - API endpoint for token statistics aggregation
- `app/dashboard/TokenStatsCard.tsx` - Client component displaying token stats
- `app/providers/QueryProvider.tsx` - React Query provider wrapper
- `app/api/tokens/stats/route.test.ts` - API route unit tests (5 tests)
- `app/dashboard/TokenStatsCard.test.tsx` - Component unit tests (7 tests)

**Modified:**
- `app/layout.tsx` - Added QueryProvider wrapper
- `app/dashboard/page.tsx` - Complete dashboard redesign with grid layout and TokenStatsCard integration
- `jest.config.js` - Updated transformIgnorePatterns for next-auth dependencies
- `jest.setup.js` - Added Response.json static method polyfill
- `package.json` - Added @tanstack/react-query dependency
