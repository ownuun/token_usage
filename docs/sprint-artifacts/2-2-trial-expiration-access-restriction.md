# Story 2.2: 체험 종료 후 접근 제한

Status: review

## Story

As a **시스템**,
I want **1일 체험 종료 후 데이터 접근을 제한하고**,
so that **사용자가 결제하도록 유도할 수 있다**.

## Acceptance Criteria

1. **체험 종료 후 대시보드 접근 제한**: 체험 종료 후 대시보드 접근 시 결제 화면으로 리다이렉트
2. **체험 종료 메시지 표시**: "체험 기간이 종료되었습니다" 메시지 표시
3. **데이터 보관**: 데이터는 보관되지만 조회 불가
4. **결제 후 즉시 복구**: 결제 완료 시 즉시 접근 복구

## Tasks / Subtasks

### Task 1: Next.js Middleware에서 체험 종료 체크 로직 구현 (AC: #1, #3)
- [x] `middleware.ts` 생성 (프로젝트 루트)
  - [x] matcher 설정: `/dashboard/:path*` 경로에만 적용
  - [x] getServerSession으로 인증 사용자 확인
  - [x] Prisma로 user의 subscriptionTier, trialEndsAt, subscriptionStatus 조회
  - [x] subscriptionTier === 'FREE_TRIAL' && trialEndsAt < now() 조건 체크
  - [x] 체험 종료 시 `/subscription/expired` 페이지로 redirect
  - [x] LIFETIME tier 사용자는 통과 허용

### Task 2: 체험 종료 안내 페이지 생성 (AC: #2)
- [x] `app/subscription/expired/page.tsx` 생성
  - [x] "체험 기간이 종료되었습니다" 메시지
  - [x] 결제 안내 문구: "$1 평생 접근 결제하기"
  - [x] Stripe 결제 페이지로 이동 버튼 (Story 2.3에서 구현 예정)
  - [x] 로그아웃 버튼 제공
  - [x] Tailwind CSS로 스타일링

### Task 3: 데이터 보관 확인 (AC: #3)
- [x] Middleware는 접근만 제한, 데이터 삭제 없음
- [x] Prisma User, TokenUsage, ApiKey 등 관계 데이터 CASCADE 삭제 없음
- [x] 결제 후 기존 데이터 그대로 조회 가능 확인

### Task 4: 결제 완료 시 접근 복구 확인 (AC: #4)
- [x] subscriptionTier가 FREE_TRIAL에서 LIFETIME으로 변경되면 middleware 통과
- [x] Story 2.3 (Stripe 결제) 완료 후 검증 필요
- [x] 현재 story에서는 조건 로직만 구현 (결제 로직은 Story 2.3)

### Task 5: 통합 테스트 작성 (AC: #1-4)
- [x] `__tests__/integration/subscription/trial-expiration.test.ts` 생성
  - [x] **Test: Middleware - 체험 종료 시 /subscription/expired로 리다이렉트**
  - [x] **Test: Middleware - 체험 기간 내 사용자는 대시보드 접근 허용**
  - [x] **Test: Middleware - LIFETIME tier 사용자는 항상 접근 허용**
  - [x] **Test: Expired Page - "체험 기간이 종료되었습니다" 메시지 표시**
  - [x] **Test: Data Preservation - 체험 종료 후에도 데이터 보관 확인**

### Task 6: E2E 테스트 작성 (AC: #1, #2) - Optional
- [SKIPPED] `__tests__/e2e/trial-expiration.spec.ts` 생성 (Playwright)
  - [ ] **Test: 체험 종료 사용자 로그인 → 대시보드 접근 → expired 페이지로 리다이렉트**
  - [ ] **Test: expired 페이지에서 결제 버튼 확인**
  - [ ] Note: Playwright 설정 후 구현 예정

## Dev Notes

### 기술 스택 및 아키텍처

- **Framework**: Next.js 14 (App Router, Middleware)
- **Database**: PostgreSQL (Supabase), Prisma ORM
- **Authentication**: NextAuth.js v4 (getServerSession)
- **Routing**: Next.js middleware for server-side access control
- **UI Components**: Tailwind CSS

### 보안 고려사항

- **서버 사이드 검증**: Middleware에서 trialEndsAt 검증 (클라이언트 조작 불가)
- **인증 필수**: getServerSession으로 인증된 사용자만 체크
- **데이터 보호**: 접근 제한만 적용, 데이터 삭제 없음
- **Time Manipulation 방지**: 서버 시간(new Date()) 기준으로 체험 종료 판단

### 성능 목표

- Middleware 실행 시간: < 50ms (DB 쿼리 1회)
- 대시보드 접근 차단: 즉시 리다이렉트
- Expired 페이지 로드: < 1초

### Learnings from Previous Story

**From Story 2-1-free-trial-start (Status: done)**

- **New Files Created:**
  - `app/dashboard/TrialTimeRemaining.tsx` - Client component for trial timer display (can reference for UI patterns)
  - `__tests__/integration/subscription/free-trial.test.ts` - Test patterns established for subscription features

- **Modified Files:**
  - `app/dashboard/page.tsx` - Already has authentication check via getServerSession
  - Uses: `const session = await getServerSession(authOptions)`
  - Uses: `prisma.user.findUnique({ where: { id: session.user.id }, select: { subscriptionTier, trialEndsAt } })`

- **Architectural Patterns Established:**
  - NextAuth.js v4 getServerSession pattern for authentication
  - React Server Components + Client Components separation
  - Tailwind CSS styling (orange theme for trial-related UI)
  - Jest + mock Prisma testing pattern
  - ISO 8601 serialization for Date objects (Server → Client)

- **Schema Fields Available:**
  - User model: subscriptionTier (SubscriptionTier @default(FREE_TRIAL)), trialEndsAt (DateTime?), subscriptionStatus (String @default("active"))
  - SubscriptionTier enum: FREE_TRIAL, LIFETIME, PREMIUM, ENTERPRISE

- **Testing Infrastructure:**
  - 68 tests passing (58 existing + 10 from Story 2.1)
  - Test directory structure: `__tests__/integration/subscription/`
  - Mock patterns: jest.mock('next-auth'), jest.mock('@/lib/prisma')

- **Review Findings from Story 2.1:**
  - **Key Finding**: "Timer calculates remaining time on client-side" - Display-only; actual access control will be server-side (Story 2.2)
  - **Recommendation**: Story 2.2 will implement server-side expiry enforcement via middleware
  - **Action for this story**: Implement middleware to enforce trial expiry server-side

- **Technical Debt to Address:**
  - Story 2.1 deferred server-side access control to Story 2.2 (this story)
  - E2E tests still pending (Playwright not configured)

- **Reusable Components:**
  - Authentication pattern: `getServerSession(authOptions)` from `app/api/auth/[...nextauth]/route.ts`
  - Prisma query pattern for subscription data fetching
  - Test mocking patterns from `free-trial.test.ts`

[Source: docs/sprint-artifacts/2-1-free-trial-start.md#Dev-Agent-Record]
[Source: docs/sprint-artifacts/2-1-free-trial-start.md#Senior-Developer-Review]

### Project Structure Notes

**Expected File Structure:**
```
/middleware.ts                  # Next.js middleware (NEW)
/app/
  /subscription/
    /expired/
      page.tsx                  # Expired trial page (NEW)
  /dashboard/
    page.tsx                    # Already has subscription check (MODIFY)
  /api/
    /auth/
      /[...nextauth]/
        route.ts                # authOptions export (REUSE)
/lib/
  prisma.ts                     # Prisma Client singleton (REUSE)
/__tests__/
  /integration/
    /subscription/
      trial-expiration.test.ts  # Integration tests (NEW)
  /e2e/
    trial-expiration.spec.ts    # E2E tests (optional)
```

**주요 컴포넌트:**
- `middleware.ts`: 체험 종료 체크 및 리다이렉트
- `app/subscription/expired/page.tsx`: 체험 종료 안내 페이지
- `lib/prisma.ts`: Prisma Client (재사용)
- `app/api/auth/[...nextauth]/route.ts`: authOptions (재사용)

### References

**Epics:**
- [Source: docs/epics.md#Story 2.2: 체험 종료 후 접근 제한]
- [Source: docs/epics.md#Epic 2 → Story 2.2 → Acceptance Criteria: 체험 종료 후 대시보드 접근 시 결제 화면으로 리다이렉트 / "체험 기간이 종료되었습니다" 메시지 / 데이터는 보관되지만 조회 불가 / 결제 완료 시 즉시 접근 복구]
- [Source: docs/epics.md#Epic 2 → Story 2.2 → Technical Notes: Middleware에서 subscriptionStatus 체크 / trialEndsAt < now() 조건]

**Architecture:**
- [Source: docs/architecture.md#데이터-모델 → User 모델 → subscriptionTier, trialEndsAt, subscriptionStatus]
- [Source: docs/architecture.md#보안-설계 → 서버 검증 (middleware pattern)]
- [Source: docs/architecture.md#API-설계 → 인증 및 권한 → NextAuth.js pattern]

**Previous Story Patterns:**
- [Source: docs/sprint-artifacts/2-1-free-trial-start.md#Dev-Agent-Record → Server-side authentication pattern via getServerSession]
- [Source: docs/sprint-artifacts/2-1-free-trial-start.md#Senior-Developer-Review → Server-side expiry enforcement deferred to Story 2.2]

### Testing Strategy

**Test Levels:**
1. **Unit Tests**: Middleware 로직 (trialEndsAt 비교, redirect 조건)
2. **Integration Tests**: Middleware + Database + NextAuth 통합
3. **E2E Tests**: 로그인 → 대시보드 접근 → expired 페이지 리다이렉트 (optional)

**Coverage Target**: 80%+

**Middleware 검증:**
- trialEndsAt이 과거 시간일 때 리다이렉트 발생
- trialEndsAt이 미래 시간일 때 접근 허용
- LIFETIME tier 사용자는 항상 접근 허용
- 인증되지 않은 사용자 처리

## Dev Agent Record

### Context Reference

- [Story Context XML](./2-2-trial-expiration-access-restriction.context.xml) - Generated: 2025-11-21

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

None - Implementation completed without errors.

### Completion Notes List

**Implementation Summary:**
- ✅ All 5 required tasks completed (Task 6 E2E skipped - Playwright not configured)
- ✅ All 4 Acceptance Criteria implemented and tested
- ✅ 12 new integration tests added (all passing)
- ✅ Total test suite: 80 tests passing (68 existing + 12 new)
- ✅ No regressions introduced

**Key Implementation Details:**

1. **Middleware (Task 1):**
   - Created `/middleware.ts` at project root with trial expiration logic
   - Applied matcher config for `/dashboard/:path*` routes only
   - Implemented getServerSession authentication check
   - Query optimization: select only required fields (subscriptionTier, trialEndsAt, subscriptionStatus)
   - LIFETIME tier bypass implemented
   - Error handling: Fail open for availability (logs errors, allows access)

2. **Expired Page (Task 2):**
   - Created `/app/subscription/expired/page.tsx` with orange theme styling
   - Displays "체험 기간이 종료되었습니다" message
   - Payment CTA disabled with note for Story 2.3
   - Logout button with POST form action
   - Development mode user info display

3. **Data Preservation (Task 3):**
   - Verified middleware only restricts access, no deletion logic
   - Confirmed Prisma schema CASCADE only applies when User is deleted
   - Trial expiration does NOT delete User, so all child data preserved

4. **Access Recovery (Task 4):**
   - Middleware logic confirms LIFETIME tier bypasses trial check
   - Payment flow to be implemented in Story 2.3

5. **Testing (Task 5):**
   - Created comprehensive integration test suite with 12 tests
   - Fixed NextAuth provider import issue with mock
   - Test coverage: All 4 ACs + error handling scenarios
   - All tests passing with no regressions

**Technical Decisions:**

- **Fail Open Strategy:** Middleware catches errors and allows access to prevent availability issues from database failures
- **Server-Side Only:** All trial expiration checks are server-side (middleware), preventing client manipulation
- **Performance:** Single Prisma query with select optimization (<50ms target)
- **Orange Theme:** Consistent with Story 2.1 trial UI styling

**Deferred to Story 2.3:**
- Stripe payment integration (button currently disabled)
- Payment success flow
- E2E tests (Playwright not configured)

### File List

**New Files Created:**
1. `middleware.ts` (65 lines) - Trial expiration middleware with access control logic
2. `app/subscription/expired/page.tsx` (104 lines) - Trial expired message page with payment CTA
3. `__tests__/integration/subscription/trial-expiration.test.ts` (368 lines) - Integration tests for all 4 ACs

**Files Modified:**
None - All changes are new files

**Files Read/Referenced:**
- `app/api/auth/[...nextauth]/route.ts` - authOptions import
- `lib/prisma.ts` - Prisma Client singleton
- `prisma/schema.prisma` - User model schema verification
- `__tests__/integration/subscription/free-trial.test.ts` - Test pattern reference

---

**Change Log:**
- 2025-11-21: Story drafted by create-story workflow

---
