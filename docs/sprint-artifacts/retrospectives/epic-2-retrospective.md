# Epic 2 Retrospective: 구독 및 결제

**Epic:** Epic 2 - 구독 및 결제  
**완료일:** 2025-11-21 (추정)  
**참여자:** Development Team  
**코드 검증일:** 2025-11-25

---

## 1. Epic 개요

### 목표
사용자가 $1 평생 결제를 완료하고 구독 상태를 관리할 수 있다

### 완료된 스토리
- ✅ Story 2.1: 무료 체험 시작 (4/4 AC 완료)
- ✅ Story 2.2: 체험 종료 후 접근 제한 (4/4 AC 완료)
- ✅ Story 2.3: Stripe 결제 통합 (6/6 AC 완료)
- ✅ Story 2.4: 결제 내역 조회 (4/4 AC 완료)

---

## 2. Acceptance Criteria 달성 현황

### Story 2.1: 무료 체험 시작
✅ **AC #1:** 회원가입 시 subscriptionTier = FREE_TRIAL
- 구현: `app/api/auth/signup/route.ts:55-56`

✅ **AC #2:** trialEndsAt = now() + 1day
- 구현: `app/api/auth/signup/route.ts:58-60`

✅ **AC #3:** 대시보드에 "무료 체험 중" 배지 표시
- 구현: `app/dashboard/page.tsx:36-43`
- 주황색 배지, "무료 체험 중" 텍스트 표시

✅ **AC #4:** 남은 시간 표시 (예: "23시간 남음")
- 구현: `app/dashboard/TrialTimeRemaining.tsx:23-26`
- 실시간 카운트다운 (1분마다 업데이트)
- 형식: "X시간 Y분 남음"

### Story 2.2: 체험 종료 후 접근 제한
✅ **AC #1:** 체험 종료 후 대시보드 접근 시 결제 화면으로 리다이렉트
- 구현: `middleware.ts:31-38`
- `/subscription/expired`로 리다이렉트

✅ **AC #2:** "체험 기간이 종료되었습니다" 메시지
- 구현: `app/subscription/expired/page.tsx:52-56`

✅ **AC #3:** 데이터는 보관되지만 조회 불가
- 구현: Middleware에서 접근 차단, DB 데이터는 유지

✅ **AC #4:** 결제 완료 시 즉시 접근 복구
- 구현: `app/api/subscription/webhook/route.ts:60-67`
- Stripe webhook으로 subscriptionTier 업데이트

### Story 2.3: Stripe 결제 통합
✅ **AC #1:** "평생 접근 $1 결제" 버튼
- 구현: `app/subscription/expired/page.tsx:139`

✅ **AC #2:** Stripe Checkout 세션 생성
- 구현: `app/api/subscription/checkout/route.ts:23-43`

✅ **AC #3:** Stripe 호스팅 결제 페이지로 리다이렉트
- 구현: `app/subscription/expired/page.tsx:36`

✅ **AC #4:** 결제 성공 시 subscriptionTier = LIFETIME 업데이트
- 구현: `app/api/subscription/webhook/route.ts:60`

✅ **AC #5:** paidAt 타임스탬프 저장
- 구현: `app/api/subscription/webhook/route.ts:61`

✅ **AC #6:** 성공 페이지로 리다이렉트
- 구현: Checkout session의 `success_url`

### Story 2.4: 결제 내역 조회
✅ **AC #1:** 프로필 화면에 "구독 정보" 섹션
- 구현: `app/profile/page.tsx:79-108`

✅ **AC #2:** 구독 상태 표시 (FREE_TRIAL / LIFETIME)
- 구현: `app/profile/page.tsx:84-90`
- 배지 형태로 표시 (색상 구분)

✅ **AC #3:** 결제 날짜 표시 (paidAt)
- 구현: `app/profile/page.tsx:99-102`
- 한국어 날짜 포맷

✅ **AC #4:** 결제 금액 표시 ($1)
- 구현: `app/profile/page.tsx:104-107`

---

## 3. 잘된 점 (What Went Well)

### 3.1 기술적 성공
1. **모든 AC 100% 달성**
   - 18개 AC 모두 구현 완료
   - 스토리별 요구사항 정확히 이행

2. **실시간 카운트다운**
   - `TrialTimeRemaining.tsx`로 클라이언트 사이드 타이머 구현
   - 1분마다 자동 업데이트
   - "X시간 Y분 남음" 형식으로 직관적 표시

3. **Stripe Webhook 안정성**
   - 서명 검증으로 보안 확보
   - Idempotent 처리 (중복 이벤트 대응)

4. **Edge Runtime 호환**
   - Middleware에서 JWT로 빠른 체험 만료 체크
   - Prisma 없이 토큰 데이터 활용

### 3.2 UX 성공
1. **명확한 피드백**
   - 체험 중: 주황색 배지 + 남은 시간 표시
   - 체험 만료: 경고 메시지 + 데이터 보관 안내
   - 결제 후: 즉시 접근 가능

2. **에러 처리**
   - 결제 실패 시 사용자 친화적 메시지
   - 로딩 상태 표시

---

## 4. 개선이 필요한 점 (What Could Be Improved)

### 4.1 기술적 개선사항
1. **체험 만료 사전 알림 없음**
   - 현재: 만료 시점에만 차단
   - 개선: 12시간 전, 1시간 전 이메일 알림 (Epic 8에서 처리)

2. **Stripe Checkout 영어로만 표시**
   - 현재: locale 설정 없음
   - 개선: `locale: 'ko'` 추가 필요
   - 파일: `app/api/subscription/checkout/route.ts`

3. **결제 실패 로깅 부족**
   - 현재: 콘솔 로그만 남김
   - 개선: 실패 원인 DB 저장 및 모니터링

### 4.2 비즈니스 개선사항
1. **환불 정책 미정의**
   - $1 결제이지만 환불 프로세스 없음
   - 개선: 환불 정책 문서화 및 수동 처리 가이드

2. **영수증 다운로드 기능 없음**
   - 프로필에 결제 정보 표시만 함
   - 개선: Stripe 영수증 링크 추가

---

## 5. 배운 점 (Lessons Learned)

### 5.1 기술
1. **AC 기반 개발의 중요성**
   - AC를 명확히 정의하여 100% 달성 가능
   - 코드 리뷰 시 AC 체크리스트로 검증

2. **클라이언트 타이머 구현**
   - `setInterval`로 주기적 업데이트
   - Cleanup으로 메모리 누수 방지

3. **Stripe Webhook rawBody**
   - Next.js에서 bodyParser 비활성화 필요
   - 서명 검증 시 원본 body 필수

### 5.2 프로세스
1. **회고 시 실제 코드 확인 필수**
   - 추측이 아닌 코드 기반 회고
   - AC 달성률 정확히 측정 가능

---

## 6. 액션 아이템 (Action Items)

### 우선순위 높음
1. **Stripe Checkout 한국어 설정**
   - 담당: Backend
   - 파일: `app/api/subscription/checkout/route.ts`
   - 변경: `locale: 'ko'` 추가

### 우선순위 중간
2. **체험 만료 알림 시스템**
   - 담당: Full Stack
   - Epic: Epic 8 (알림 시스템)
   - 내용: 12시간 전, 1시간 전 이메일 발송

3. **Stripe 영수증 링크 추가**
   - 담당: Frontend
   - 파일: `app/profile/page.tsx`
   - 내용: 결제 섹션에 영수증 다운로드 버튼

### 우선순위 낮음
4. **결제 실패 로깅**
   - 담당: Backend
   - 내용: 실패 이벤트 DB 저장

5. **환불 정책 문서화**
   - 담당: PM
   - 내용: 환불 정책 및 처리 가이드

---

## 7. 다음 Epic에 미치는 영향

**Epic 4 (개인 대시보드) 고려사항:**
1. 대시보드에 구독 상태 카드 추가
2. LIFETIME 사용자는 "평생 이용권" 배지 표시
3. 결제 내역 최근 트랜잭션 표시

**Epic 8 (알림) 고려사항:**
1. 체험 만료 12시간 전 이메일
2. 체험 만료 1시간 전 이메일
3. Resend로 트랜잭션 이메일 발송

---

## 8. 메트릭 (Metrics)

### 개발 지표
- **AC 달성률:** 18/18 (100%)
- **완료된 스토리:** 4/4 (100%)
- **발견된 버그:** 1 (Stripe API 버전 불일치, 해결됨)

### 품질 지표
- **빌드 성공:** ✅
- **TypeScript 에러:** 0
- **보안 이슈:** 0

---

## 9. 회고 요약

Epic 2는 모든 AC를 100% 달성하며 성공적으로 완료되었습니다. 특히 실시간 카운트다운과 Stripe 통합이 완벽하게 작동하며, 사용자가 원활하게 결제를 완료할 수 있습니다.

**핵심 성과:**
- 18개 AC 모두 완료
- Stripe 결제 플로우 완성
- 실시간 체험 시간 표시

**개선 과제:**
- Stripe Checkout 한국어 설정 (간단)
- 체험 만료 사전 알림 (Epic 8)
- 영수증 다운로드 기능

---

**작성일:** 2025-11-25  
**코드 검증:** 완료  
**다음 회고 예정:** Epic 3 완료 후 (optional)
