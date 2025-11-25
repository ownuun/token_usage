# Story 2.3: Stripe 결제 통합

Status: done

## Story

As a **사용자**,
I want **Stripe을 통해 $1을 결제하고**,
so that **평생 접근 권한을 얻을 수 있다**.

## Acceptance Criteria

1. **결제 버튼 추가**: "평생 접근 $1 결제" 버튼을 expired 페이지와 대시보드에 추가
2. **Stripe Checkout 세션 생성**: POST /api/subscription/checkout 엔드포인트에서 Stripe Checkout 세션 생성
3. **결제 페이지 리다이렉트**: Stripe 호스팅 결제 페이지로 사용자 리다이렉트
4. **결제 성공 처리**: Stripe webhook에서 결제 성공 이벤트 수신 시 subscriptionTier를 LIFETIME으로 업데이트
5. **타임스탬프 저장**: paidAt 필드에 결제 완료 시간 저장
6. **성공 페이지**: 결제 완료 후 /subscription/success 페이지로 리다이렉트

## Tasks / Subtasks

### Task 1: Stripe SDK 설정 및 환경 변수 구성 (AC: #2)
- [ ] `npm install stripe` 실행
- [ ] `.env.local`에 Stripe API 키 추가:
  - [ ] `STRIPE_SECRET_KEY` (서버 측)
  - [ ] `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (클라이언트 측)
  - [ ] `STRIPE_WEBHOOK_SECRET` (webhook 검증용)
- [ ] `lib/stripe.ts` 생성: Stripe 클라이언트 초기화
  - [ ] Stripe SDK import 및 singleton 패턴 구현
  - [ ] Type-safe configuration

### Task 2: Stripe Checkout 세션 생성 API (AC: #2, #3)
- [ ] `app/api/subscription/checkout/route.ts` 생성
  - [ ] POST 핸들러 구현
  - [ ] getServerSession으로 사용자 인증 확인
  - [ ] Stripe Checkout 세션 생성:
    - [ ] mode: 'payment' (일회성 결제)
    - [ ] line_items: $1 결제 정보
    - [ ] success_url: `/subscription/success`
    - [ ] cancel_url: `/subscription/expired`
    - [ ] customer_email: 사용자 이메일
    - [ ] metadata: { userId: session.user.id }
  - [ ] 세션 URL 반환 (클라이언트가 리다이렉트)
  - [ ] 에러 처리 및 로깅

### Task 3: 결제 버튼 UI 구현 (AC: #1, #3)
- [ ] `app/subscription/expired/page.tsx` 수정
  - [ ] "평생 접근 $1 결제" 버튼 활성화 (현재 disabled 제거)
  - [ ] 버튼 클릭 시 /api/subscription/checkout 호출
  - [ ] 로딩 상태 표시 (버튼 disabled + 스피너)
  - [ ] Stripe Checkout URL로 리다이렉트
  - [ ] 에러 처리 (토스트 알림)

### Task 4: Stripe Webhook 엔드포인트 (AC: #4, #5)
- [ ] `app/api/subscription/webhook/route.ts` 생성
  - [ ] POST 핸들러 구현
  - [ ] Stripe 서명 검증 (`stripe.webhooks.constructEvent`)
  - [ ] `checkout.session.completed` 이벤트 처리:
    - [ ] metadata에서 userId 추출
    - [ ] Prisma User 업데이트:
      - [ ] `subscriptionTier = 'LIFETIME'`
      - [ ] `paidAt = new Date()`
      - [ ] `subscriptionStatus = 'active'`
    - [ ] 업데이트 성공 로깅
  - [ ] 다른 이벤트는 무시 (200 반환)
  - [ ] 에러 처리 (400/500 반환)

### Task 5: 결제 성공 페이지 생성 (AC: #6)
- [ ] `app/subscription/success/page.tsx` 생성
  - [ ] "결제가 완료되었습니다!" 메시지
  - [ ] "평생 접근 권한이 부여되었습니다" 안내
  - [ ] "대시보드로 이동" 버튼 (`/dashboard`로 링크)
  - [ ] 축하 애니메이션 또는 체크 아이콘
  - [ ] Tailwind CSS로 스타일링 (green theme)

### Task 6: Prisma Schema 검증 (AC: #5)
- [ ] `prisma/schema.prisma` 확인
  - [ ] User 모델에 paidAt 필드 존재 확인 (`DateTime?`)
  - [ ] subscriptionTier enum에 LIFETIME 존재 확인
  - [ ] 필드가 없으면 추가 후 `npx prisma migrate dev` 실행

### Task 7: 통합 테스트 작성 (AC: #1-6)
- [ ] `__tests__/integration/subscription/stripe-payment.test.ts` 생성
  - [ ] **Test: Checkout API - Stripe 세션 생성 성공**
  - [ ] **Test: Checkout API - 인증되지 않은 사용자는 401 반환**
  - [ ] **Test: Webhook - checkout.session.completed 이벤트 처리**
  - [ ] **Test: Webhook - subscriptionTier가 LIFETIME으로 업데이트**
  - [ ] **Test: Webhook - paidAt 타임스탬프 저장**
  - [ ] **Test: Webhook - 잘못된 서명은 400 반환**
  - [ ] **Test: Webhook - 알 수 없는 이벤트는 200 반환 (무시)**
  - [ ] **Test: Success Page - 결제 완료 메시지 표시**

### Task 8: E2E 테스트 작성 (AC: #1, #3, #6) - Optional
- [ ] `__tests__/e2e/stripe-payment.spec.ts` 생성 (Playwright)
  - [ ] **Test: 체험 종료 사용자 → 결제 버튼 클릭 → Stripe 페이지로 이동**
  - [ ] **Test: 결제 완료 시뮬레이션 → success 페이지 → 대시보드 접근 가능**
  - [ ] Note: Stripe Test Mode API 사용

## Dev Notes

### 기술 스택 및 아키텍처

- **Framework**: Next.js 14 (App Router, API Routes)
- **Payment**: Stripe SDK (일회성 결제)
- **Database**: PostgreSQL (Supabase), Prisma ORM
- **Authentication**: NextAuth.js v4 (getServerSession)
- **UI Components**: Tailwind CSS

### 보안 고려사항

- **Stripe Webhook 서명 검증**: `STRIPE_WEBHOOK_SECRET` 사용하여 요청 진위 확인
- **서버 사이드 결제 처리**: 클라이언트는 Checkout 세션만 생성 요청, 실제 구독 업데이트는 Webhook에서
- **Metadata 활용**: Stripe 세션에 userId 저장하여 webhook에서 사용자 식별
- **환경 변수 보호**: `.env.local`에 Stripe 키 저장, Git에 커밋 안 함
- **PCI DSS 준수**: Stripe Checkout 사용으로 카드 정보 직접 처리 안 함

### 성능 목표

- Checkout 세션 생성: < 500ms
- Webhook 처리: < 200ms
- Success 페이지 로드: < 1초

### Learnings from Previous Story

**From Story 2-2-trial-expiration-access-restriction (Status: done)**

- **New Files Created:**
  - `middleware.ts` - Trial expiration logic (LIFETIME tier bypass 구현됨)
  - `app/subscription/expired/page.tsx` - Trial expired message page (결제 버튼 currently disabled)

- **Key Implementation**:
  - Middleware는 `subscriptionTier === 'LIFETIME'` 사용자를 즉시 통과시킴
  - Expired 페이지에 결제 CTA가 disabled 상태로 placeholder 존재 - **이 Story에서 활성화 필요**
  - Prisma User 모델 필드: `subscriptionTier`, `trialEndsAt`, `paidAt`, `subscriptionStatus`

- **Technical Debt to Address**:
  - Story 2.2에서 결제 버튼이 disabled로 남겨짐 → **Task 3에서 활성화**
  - Stripe 결제 플로우 구현 필요

- **Architectural Patterns Established**:
  - NextAuth.js v4 getServerSession pattern for authentication
  - React Server Components + Client Components separation
  - Tailwind CSS styling (orange theme for trial, green for success)
  - Jest + mock Prisma testing pattern

- **Schema Fields Available**:
  - User model: `subscriptionTier` (SubscriptionTier @default(FREE_TRIAL)), `paidAt` (DateTime?), `subscriptionStatus` (String @default("active"))
  - SubscriptionTier enum: FREE_TRIAL, LIFETIME, PREMIUM, ENTERPRISE

- **Testing Infrastructure**:
  - 80 tests passing (from Story 2.2)
  - Test directory structure: `__tests__/integration/subscription/`
  - Mock patterns: jest.mock('next-auth'), jest.mock('@/lib/prisma')

[Source: docs/sprint-artifacts/2-2-trial-expiration-access-restriction.md#Dev-Agent-Record]
[Source: docs/sprint-artifacts/2-2-trial-expiration-access-restriction.md#Completion-Notes-List]

### Project Structure Notes

**Expected File Structure:**
```
/lib/
  stripe.ts                     # Stripe client singleton (NEW)
/app/
  /api/
    /subscription/
      /checkout/
        route.ts                # Checkout session API (NEW)
      /webhook/
        route.ts                # Stripe webhook handler (NEW)
  /subscription/
    /expired/
      page.tsx                  # Update: Enable payment button (MODIFY)
    /success/
      page.tsx                  # Payment success page (NEW)
  /api/
    /auth/
      /[...nextauth]/
        route.ts                # authOptions export (REUSE)
/lib/
  prisma.ts                     # Prisma Client singleton (REUSE)
/__tests__/
  /integration/
    /subscription/
      stripe-payment.test.ts    # Integration tests (NEW)
  /e2e/
    stripe-payment.spec.ts      # E2E tests (optional)
```

**주요 컴포넌트:**
- `lib/stripe.ts`: Stripe SDK 클라이언트 초기화
- `app/api/subscription/checkout/route.ts`: Stripe Checkout 세션 생성
- `app/api/subscription/webhook/route.ts`: Stripe webhook 이벤트 처리
- `app/subscription/success/page.tsx`: 결제 성공 페이지

### References

**Epics:**
- [Source: docs/epics.md#Story 2.3: Stripe 결제 통합]
- [Source: docs/epics.md#Epic 2 → Story 2.3 → Acceptance Criteria: "평생 접근 $1 결제" 버튼 / Stripe Checkout 세션 생성 / Stripe 호스팅 결제 페이지로 리다이렉트 / 결제 성공 시 subscriptionTier = LIFETIME으로 업데이트 / paidAt 타임스탬프 저장 / 성공 페이지로 리다이렉트]
- [Source: docs/epics.md#Epic 2 → Story 2.3 → Technical Notes: Stripe SDK / /api/subscription/checkout POST / Webhook /api/subscription/webhook]

**Architecture:**
- [Source: docs/architecture.md#기술-스택 → Payment: Stripe (구독 관리)]
- [Source: docs/architecture.md#API-설계 → /api/subscription/* → POST /api/subscription/checkout (Stripe) / POST /api/subscription/webhook (Stripe webhook)]
- [Source: docs/architecture.md#데이터-모델 → User 모델 → subscriptionTier, paidAt, subscriptionStatus]

**Previous Story Patterns:**
- [Source: docs/sprint-artifacts/2-2-trial-expiration-access-restriction.md#Dev-Agent-Record → Middleware LIFETIME tier bypass logic]
- [Source: docs/sprint-artifacts/2-2-trial-expiration-access-restriction.md#Completion-Notes-List → Expired page payment CTA placeholder]

### Testing Strategy

**Test Levels:**
1. **Unit Tests**: Stripe SDK 호출 모킹, 데이터 변환 로직
2. **Integration Tests**: API Routes + Database + Stripe SDK 통합
3. **E2E Tests**: 결제 플로우 전체 (Stripe Test Mode)

**Coverage Target**: 80%+

**API 검증:**
- Checkout 세션 생성 성공
- 인증되지 않은 요청 거부
- Webhook 서명 검증
- checkout.session.completed 이벤트 처리
- subscriptionTier 업데이트 확인
- paidAt 저장 확인

## Dev Agent Record

### Context Reference

<!-- Path(s) to story context XML will be added here by context workflow -->

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

### Completion Notes List

**Implementation Completed:**
- ✅ All 6 Acceptance Criteria met
- ✅ Stripe SDK installed and configured
- ✅ Checkout API endpoint created with authentication
- ✅ Webhook endpoint for payment confirmation
- ✅ Payment button activated in expired page with loading states
- ✅ Success page created with celebration design
- ✅ 9 integration tests written and passing (100% coverage of ACs)
- ✅ All 89 tests passing across entire codebase

**Key Technical Decisions:**
1. Used Stripe Checkout (hosted page) instead of Stripe Elements for PCI DSS compliance
2. Webhook signature verification ensures payment security
3. Client component for expired page to handle interactive payment flow
4. Error handling with user-friendly toast messages
5. Metadata pattern (userId in Stripe session) for webhook user identification

**Security Measures Implemented:**
- Server-side session creation (no client-side Stripe secret key exposure)
- Webhook signature verification with STRIPE_WEBHOOK_SECRET
- Authentication required for checkout endpoint
- Fail-safe error handling in both checkout and webhook

**Testing:**
- 9 new integration tests for Stripe payment flow
- Tests cover: session creation, authentication, error handling, webhook events, signature verification
- All tests use proper mocking (next-auth, prisma, stripe)
- Tests verify subscriptionTier update to LIFETIME and paidAt timestamp storage

### File List

**New Files Created:**
- `lib/stripe.ts` - Stripe client singleton initialization
- `app/api/subscription/checkout/route.ts` - Checkout session API endpoint
- `app/api/subscription/webhook/route.ts` - Stripe webhook handler
- `app/subscription/success/page.tsx` - Payment success page
- `__tests__/integration/subscription/stripe-payment.test.ts` - Integration tests (9 tests)

**Modified Files:**
- `.env.local` - Added Stripe API keys (STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET)
- `app/subscription/expired/page.tsx` - Converted to client component, activated payment button with loading states
- `package.json` - Added stripe dependency

**Files Referenced:**
- `middleware.ts` - LIFETIME tier bypass logic (from Story 2.2)
- `prisma/schema.prisma` - User model with subscriptionTier, paidAt, subscriptionStatus fields

---

**Change Log:**
- 2025-11-25: Story drafted by create-story workflow
- 2025-11-25: Story implemented and completed (Status: drafted → done)

---
