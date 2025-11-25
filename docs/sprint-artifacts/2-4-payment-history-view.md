# Story 2.4: 결제 내역 조회

Status: done

## Story

As a **결제한 사용자**,
I want **내 결제 내역을 조회하고**,
so that **결제 정보를 확인할 수 있다**.

## Acceptance Criteria

1. **구독 정보 섹션 추가**: 프로필 화면에 "구독 정보" 섹션 표시
2. **구독 상태 표시**: 현재 subscriptionTier 표시 (FREE_TRIAL, LIFETIME)
3. **결제 날짜 표시**: paidAt 필드 값을 사용자 친화적 형식으로 표시
4. **결제 금액 표시**: 결제 금액 $1 표시

## Tasks / Subtasks

### Task 1: 프로필 페이지 구독 정보 섹션 추가 (AC: #1)
- [ ] `app/profile/page.tsx` 수정 또는 생성
  - [ ] getServerSession으로 사용자 인증 확인
  - [ ] Prisma로 User 정보 조회 (subscriptionTier, paidAt 포함)
  - [ ] "구독 정보" 섹션 UI 컴포넌트 추가
  - [ ] 기존 프로필 레이아웃에 통합

### Task 2: 구독 상태 표시 로직 (AC: #2)
- [ ] subscriptionTier 값에 따른 표시 로직 구현
  - [ ] FREE_TRIAL → "무료 체험" 배지 (orange theme)
  - [ ] LIFETIME → "평생 이용권" 배지 (green theme)
  - [ ] PREMIUM → "프리미엄" (선택적, 향후 확장)
  - [ ] ENTERPRISE → "엔터프라이즈" (선택적, 향후 확장)
- [ ] Tailwind CSS로 구독 상태 배지 스타일링

### Task 3: 결제 날짜 표시 (AC: #3)
- [ ] paidAt 필드 포맷팅
  - [ ] paidAt이 null인 경우: "결제 내역 없음" 표시
  - [ ] paidAt이 있는 경우: YYYY-MM-DD HH:mm 형식으로 표시
  - [ ] 한국어 로케일 적용 (예: "2025년 11월 25일 14:30")
- [ ] date-fns 또는 Intl.DateTimeFormat 사용

### Task 4: 결제 금액 표시 (AC: #4)
- [ ] 결제 금액 하드코딩 또는 동적 계산
  - [ ] LIFETIME tier → "$1" 표시
  - [ ] 향후 확장 대비: User 모델에 paidAmount 필드 추가 고려 (선택적)
- [ ] 통화 형식 적용 (예: "$1.00 USD")

### Task 5: 프로필 페이지 레이아웃 통합 (AC: #1)
- [ ] 기존 프로필 정보와 조화로운 디자인
  - [ ] 카드 형태 레이아웃
  - [ ] 섹션 제목: "구독 정보" 또는 "Subscription"
  - [ ] 정보 항목 리스트:
    - [ ] 구독 플랜
    - [ ] 구독 상태
    - [ ] 결제 날짜
    - [ ] 결제 금액
- [ ] 반응형 디자인 (모바일/태블릿/데스크톱)

### Task 6: 통합 테스트 작성 (AC: #1-4)
- [ ] `__tests__/integration/users/payment-history.test.ts` 생성
  - [ ] **Test: Profile page displays subscription info section**
  - [ ] **Test: FREE_TRIAL tier shows correct badge**
  - [ ] **Test: LIFETIME tier shows correct badge with payment date**
  - [ ] **Test: paidAt null → shows "no payment history"**
  - [ ] **Test: paidAt exists → shows formatted date**
  - [ ] **Test: Payment amount displays correctly**
  - [ ] **Test: Unauthenticated user redirected to login**
- [ ] Mock Prisma User.findUnique with different scenarios

### Task 7: E2E 테스트 작성 (선택적)
- [ ] `__tests__/e2e/profile-subscription.spec.ts` 생성 (Playwright)
  - [ ] **Test: Navigate to profile page → Subscription info visible**
  - [ ] **Test: LIFETIME user sees payment date and amount**

## Dev Notes

### 기술 스택 및 아키텍처

- **Framework**: Next.js 14 (App Router, Server Components)
- **Database**: PostgreSQL (Supabase), Prisma ORM
- **Authentication**: NextAuth.js v4 (getServerSession)
- **UI Components**: Tailwind CSS
- **Date Formatting**: date-fns or Intl.DateTimeFormat

### 프로필 페이지 위치

**Expected File:**
- `app/profile/page.tsx` - User profile page (may need to create)
- Alternative: `app/dashboard/profile/page.tsx` or `app/settings/page.tsx`

**Component Structure:**
```tsx
<ProfilePage>
  <ProfileHeader />
  <PersonalInfo />
  <SubscriptionInfo /> {/* NEW SECTION */}
    - Subscription Tier Badge
    - Payment Date
    - Payment Amount
  <AccountActions />
</ProfilePage>
```

### Learnings from Previous Story

**From Story 2-3-stripe-payment-integration (Status: done)**

- **New Files Created:**
  - `lib/stripe.ts` - Stripe client (reusable for future payment operations)
  - `app/api/subscription/checkout/route.ts` - Checkout session API
  - `app/api/subscription/webhook/route.ts` - Webhook handler
  - `app/subscription/success/page.tsx` - Success page pattern for payment flows

- **Schema Fields Available:**
  - User model: `subscriptionTier` (SubscriptionTier enum), `paidAt` (DateTime?), `subscriptionStatus` (String)
  - SubscriptionTier enum values: FREE_TRIAL, LIFETIME, PREMIUM, ENTERPRISE

- **Key Technical Decisions:**
  - Server-side authentication with getServerSession pattern
  - Client components for interactive UI, Server components for data fetching
  - Tailwind CSS for styling (green theme for success, orange for trial)

- **Testing Patterns:**
  - Jest + mock Prisma for integration tests
  - Mock NextAuth getServerSession for authenticated routes
  - 89 tests passing - maintain this standard

- **UI Patterns Established:**
  - Card-based layout with border and shadow
  - Status badges with color coding (orange/green)
  - Responsive design with max-width constraints
  - Clear section headers and spacing

[Source: docs/sprint-artifacts/2-3-stripe-payment-integration.md#Completion-Notes-List]

### Project Structure Notes

**Expected File Locations:**
```
/app/
  /profile/
    page.tsx                  # Profile page with subscription section (NEW or MODIFY)
  /api/
    /auth/
      /[...nextauth]/
        route.ts              # authOptions export (REUSE)
/lib/
  prisma.ts                   # Prisma Client singleton (REUSE)
/__tests__/
  /integration/
    /users/
      payment-history.test.ts # Integration tests (NEW)
  /e2e/
    profile-subscription.spec.ts # E2E tests (optional)
```

### References

**Epics:**
- [Source: docs/epics.md#Story 2.4: 결제 내역 조회]
- [Source: docs/epics.md#Epic 2 → Story 2.4 → Acceptance Criteria: 프로필 화면 구독 정보 섹션 / 구독 상태 표시 / 결제 날짜 표시 / 결제 금액 표시]

**Architecture:**
- [Source: docs/architecture.md#데이터-모델 → User 모델 → subscriptionTier, paidAt, subscriptionStatus]

**Previous Story Patterns:**
- [Source: docs/sprint-artifacts/2-3-stripe-payment-integration.md#Completion-Notes-List → UI patterns, testing patterns, schema fields]

### Testing Strategy

**Test Levels:**
1. **Unit Tests**: Date formatting, tier badge rendering logic
2. **Integration Tests**: Profile page data fetching + rendering
3. **E2E Tests**: Full user flow (optional)

**Coverage Target**: 80%+

**Test Scenarios:**
- User with paidAt null (FREE_TRIAL user)
- User with paidAt (LIFETIME user)
- Unauthenticated access (redirect to login)
- Date formatting edge cases
- Subscription tier badge rendering

## Dev Agent Record

### Context Reference

<!-- Path(s) to story context XML will be added here by context workflow -->

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

### Completion Notes List

**Implementation Completed:**
- ✅ All 4 Acceptance Criteria met
- ✅ Profile page extended with subscription info section
- ✅ Subscription tier badges implemented with color coding
- ✅ Payment date formatting with Korean locale
- ✅ Payment amount display for paid users
- ✅ Upgrade CTA for free trial users
- ✅ 12 integration tests written and passing
- ✅ All 101 tests passing across entire codebase

**Key Technical Decisions:**
1. Extended existing profile page rather than creating new subscription page
2. Used Intl.DateTimeFormat for localized date formatting
3. Implemented tier badge color system (orange/green/blue/purple)
4. Added conditional upgrade CTA for FREE_TRIAL users
5. Two-card layout: Profile info + Subscription info

**UI Implementation:**
- Card-based layout with consistent styling
- Subscription tier badges with appropriate color themes
- Korean locale date formatting (2025년 11월 25일 오후 2:30)
- Responsive design with max-width-2xl constraint
- Payment amount displayed only for paid users

**Testing:**
- 12 new integration tests for payment history display
- Tests cover: data fetching, tier display, date formatting, authentication
- All tests use proper mocking (next-auth, prisma, navigation)
- Tests verify all 4 ACs comprehensively

**Data Flow:**
1. getServerSession → Authenticate user
2. Prisma findUnique → Fetch user with subscription fields
3. Server component → Format data and render
4. Conditional rendering based on subscriptionTier and paidAt

### File List

**Modified Files:**
- `app/profile/page.tsx` - Extended with subscription info section
  - Added subscriptionTier, paidAt, subscriptionStatus to Prisma query
  - Implemented getTierBadge() helper function
  - Implemented formatPaymentDate() helper function
  - Added subscription info card UI
  - Added conditional upgrade CTA

**New Files Created:**
- `__tests__/integration/users/payment-history.test.ts` - Integration tests (12 tests)

**Files Referenced:**
- `prisma/schema.prisma` - User model subscription fields
- `app/profile/ProfileForm.tsx` - Existing profile form component
- `app/profile/DeleteAccountDialog.tsx` - Existing delete account dialog

---

**Change Log:**
- 2025-11-25: Story drafted by create-story workflow
- 2025-11-25: Story implemented and completed (Status: drafted → done)

---
