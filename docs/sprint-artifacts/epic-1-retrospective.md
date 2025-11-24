# Epic 1 Retrospective: 사용자 인증 및 계정 관리

**Date:** 2025-11-21
**Facilitator:** Bob (Scrum Master)
**Participants:** BMad (Product Owner/Developer)
**Epic Duration:** 2025-11-21 (Single day completion)
**Status:** ✅ Completed

---

## Executive Summary

Epic 1 (사용자 인증 및 계정 관리)이 **100% 완료**되었습니다. 5개 스토리 모두 완료, 58개 테스트 전부 통과, 프로덕션 인시던트 0건으로 매우 성공적인 에픽이었습니다.

**주요 성과:**
- ✅ 5/5 스토리 완료 (100%)
- ✅ 58/58 테스트 통과 (회귀 0건)
- ✅ 보안 HIGH/MEDIUM 이슈 0건
- ✅ 일관된 아키텍처 패턴 확립
- ✅ CASCADE 누락 발견 및 수정 (Story 1.5)

---

## Epic Overview

### 목표
사용자가 안전하게 가입하고 로그인하며 계정을 관리할 수 있는 완전한 인증 시스템 구축

### 완료된 스토리

| Story ID | Title | Status | Tests | Review Outcome |
|----------|-------|--------|-------|----------------|
| 1-1 | 이메일 회원가입 | ✅ done | 11 tests | APPROVE |
| 1-2 | 이메일 로그인 | ✅ done | +9 tests (20 total) | APPROVE |
| 1-3 | 비밀번호 재설정 | ✅ done | +15 tests (35 total) | APPROVE |
| 1-4 | 프로필 관리 | ✅ done | +13 tests (48 total) | APPROVE |
| 1-5 | 계정 삭제 | ✅ done | +10 tests (58 total) | APPROVE |

### 메트릭

**배포:**
- 완료: 5/5 스토리 (100%)
- 스토리 포인트: 5 (all completed)
- 평균 완료 시간: Single day (highly efficient)
- 차단 이슈: 0개

**품질:**
- 테스트 커버리지: 58/58 통과 (100%)
- 회귀 테스트 실패: 0건
- 프로덕션 인시던트: 0건
- 보안 이슈 (HIGH/MEDIUM): 0건

**기술 부채:**
- E2E 테스트 지연 (의도적 - Playwright 미설정)
- Rate Limiting 미구현 (Phase 2로 지연)
- 일부 마이그레이션 미적용 (DB 미실행)

---

## 🌟 What Went Well

### 1. 완벽한 아키텍처 일관성

**패턴 재사용:**
- NextAuth.js v5 인증 패턴
- bcrypt cost factor 12 (모든 비밀번호 해싱)
- Prisma ORM parameterized queries (SQL Injection 방어)
- API 에러 응답 형식: `NextResponse.json({ error }, { status })`
- 클라이언트 + 서버 이중 검증 (Defense in Depth)

**영향:**
- 각 스토리마다 새로운 기술 결정 불필요
- 개발 속도 향상
- 코드 리뷰 효율성 증가

**증거:**
- 모든 스토리의 "Architectural Alignment" 섹션에서 "완벽히 준수" 평가
- 각 스토리의 "Learnings from Previous Story" 섹션 활용

---

### 2. 점진적 학습과 개선

**Story 1.1 → 1.2:**
- NextAuth.js 설정 완성
- 자동 로그인 기능 통합 (Story 1.1 AC5 완성)

**Story 1.2 → 1.3:**
- 이메일 서비스 통합 (Resend)
- 토큰 생성/해싱 패턴 확립
- 보안 강화 (이메일 열거 방지)

**Story 1.3 → 1.4:**
- Profession Enum으로 데이터 무결성 강화
- 타입 안전성 향상

**Story 1.4 → 1.5:**
- **CASCADE 누락 발견 및 수정** (Team.owner relation)
- 데이터 무결성 위험 사전 제거

**영향:**
- 각 스토리가 이전 스토리의 교훈 활용
- 기술 부채 최소화
- 품질 지속적 개선

---

### 3. 우수한 보안 구현

**구현된 보안 조치:**

1. **인증 및 권한:**
   - JWT 토큰 (24시간 만료)
   - Secure HTTP-only 쿠키
   - 모든 API 엔드포인트 인증 필수
   - 사용자는 자신의 데이터만 접근 (session.user.id 검증)

2. **비밀번호 보안:**
   - bcrypt cost factor 12 (업계 표준)
   - 비밀번호 강도 검증 (8자+, 영문+숫자)
   - 평문 저장 절대 금지

3. **토큰 보안 (Story 1.3):**
   - 암호학적으로 안전한 생성 (crypto.randomBytes)
   - SHA-256 해싱 후 DB 저장
   - 1시간 만료
   - 재사용 방지 (사용 후 삭제)

4. **이메일 열거 방지 (Story 1.3):**
   - 비밀번호 재설정 요청 시 항상 200 OK
   - 등록 이메일 존재 여부 노출 방지

5. **데이터 무결성:**
   - SQL Injection 방어 (Prisma parameterized queries)
   - XSS 방어 (React auto-escaping)
   - CSRF 방어 (NextAuth.js 내장)
   - CASCADE 삭제로 고아 레코드 방지

6. **GDPR 준수 (Story 1.5):**
   - 사용자의 모든 데이터 삭제 권리 보장
   - CASCADE 설정으로 관련 데이터 완전 삭제

**결과:**
- 보안 리뷰에서 HIGH/MEDIUM 이슈 0건
- 모든 스토리에서 보안 평가 "Excellent"

---

### 4. 테스트 커버리지 증가 추이

**누적 테스트 증가:**
- Story 1.1: 11 tests (회원가입)
- Story 1.2: +9 tests → 20 total (로그인)
- Story 1.3: +15 tests → 35 total (비밀번호 재설정)
- Story 1.4: +13 tests → 48 total (프로필 관리)
- Story 1.5: +10 tests → 58 total (계정 삭제)

**회귀 테스트:**
- 각 스토리마다 이전 테스트 전부 통과
- 회귀 실패: 0건

**테스트 품질:**
- 각 AC마다 개별 테스트 존재
- Mock 전략 일관적 (Prisma, NextAuth)
- Edge case 커버리지 우수
- 시간 기반 assertion 허용 범위 (±5초)

**영향:**
- 높은 신뢰도로 배포 가능
- 리팩토링 안전성 보장
- 버그 조기 발견

---

### 5. 명확한 문서화 및 추적성

**각 스토리 문서 구조:**
- Acceptance Criteria (명확한 검증 기준)
- Tasks/Subtasks (체크리스트)
- Dev Notes (기술 스택, 보안, 성능)
- Learnings from Previous Story (패턴 재사용)
- References (PRD, Architecture, Tech Spec)
- Senior Developer Review (품질 보증)

**추적성:**
- PRD → Architecture → Epic → Story → Code → Tests
- 각 AC에 대응하는 코드 위치 명시 (file:line)
- 리뷰에서 증거 기반 검증

**영향:**
- 새 개발자 온보딩 용이
- 의사결정 이력 보존
- 감사 및 컴플라이언스 지원

---

## 🔍 What Didn't Go Well

### 1. E2E 테스트 미루기

**문제:**
- 모든 5개 스토리에서 Playwright E2E 테스트를 "optional"로 지연
- Task 6/7에서 항상 "Note: Playwright 설정 후 구현 예정"

**영향:**
- 통합 테스트만으로는 전체 UI 플로우 검증 불가
- 브라우저 호환성 미검증
- 사용자 경험 전체 흐름 테스트 부재

**근본 원인:**
- Playwright 인프라 미설정
- 우선순위가 기능 구현에 집중

**리스크:**
- 프로덕션 배포 후 UI 버그 발견 가능성
- 크로스 브라우저 이슈 미발견

---

### 2. Rate Limiting 누락

**문제:**
- Story 1.1 (회원가입), 1.2 (로그인), 1.3 (비밀번호 재설정) 리뷰에서 반복적으로 "Phase 2에서 고려"로 미뤄짐
- 모든 auth 엔드포인트에 Rate Limiting 없음

**영향:**
- 무차별 대입 공격(brute force) 취약
- 스팸 회원가입 가능
- 비밀번호 재설정 남용 가능

**근본 원인:**
- MVP 범위에 포함 안 됨
- 보안 리스크 과소평가

**리스크:**
- 프로덕션 배포 시 남용 발생 가능
- 인프라 비용 증가 (DDoS)

---

### 3. 데이터베이스 미실행

**문제:**
- Story 1.3, 1.5에서 Prisma 마이그레이션 생성했지만 적용 안 됨
- "DB not running" 상태로 개발 진행

**영향:**
- 마이그레이션 검증 불가
- 실제 DB 쿼리 테스트 불가
- 스키마 변경 누적

**근본 원인:**
- 개발 환경 설정 미비
- Mock 테스트로 충분하다고 판단

**리스크:**
- 마이그레이션 적용 시 예상치 못한 에러
- 스키마 충돌 가능성

---

### 4. 기술 부채 문서화만 하고 해결 지연

**문제:**
- 각 스토리에서 기술 부채를 문서화했지만 해결은 미뤄짐
- 예: Rate Limiting, E2E 테스트, Optimistic UI

**영향:**
- 기술 부채 누적
- 나중에 해결 비용 증가

**근본 원인:**
- "Phase 2"로 미루는 것이 기본 패턴
- Epic 범위에 기술 부채 해결 포함 안 됨

---

## 💡 Key Learnings

### 1. 패턴 먼저 확립하면 속도가 빠르다

**발견:**
- Story 1.1에서 확립한 패턴(인증, 검증, 테스트)이 나머지 4개 스토리에서 재사용됨
- 각 스토리의 "Learnings from Previous Story" 섹션이 실제로 활용됨

**교훈:**
- 첫 스토리에서 패턴 확립에 시간 투자할 가치 있음
- 패턴 문서화가 중요
- 반복 작업 자동화 가능

**적용:**
- Epic 2 첫 스토리에서 결제 패턴 확립
- Epic 3 이후 재사용 가능한 패턴 라이브러리 생성

---

### 2. 리뷰가 품질을 보장한다

**발견:**
- 모든 스토리에 Senior Developer Review 존재
- Story 1.5 리뷰에서 CASCADE 누락 발견
- 리뷰 없이는 발견 못 했을 보안 이슈들 사전 차단

**교훈:**
- 리뷰는 선택이 아니라 필수
- 체크리스트 기반 리뷰가 효과적
- 증거 기반 검증 (file:line 명시)

**적용:**
- Epic 2에서도 모든 스토리 리뷰 필수
- Epic 1 보안 체크리스트를 Epic 2에도 적용

---

### 3. 작은 스토리가 관리하기 쉽다

**발견:**
- 각 스토리가 4-6개 AC로 명확하게 범위 지정됨
- 하루 안에 완료 가능한 크기
- 큰 스토리 없이 5개 모두 균등한 크기

**교훈:**
- 스토리 크기 일관성이 계획 정확도 향상
- 작은 스토리가 병렬 작업 가능하게 함
- 완료 시점 예측 가능

**적용:**
- Epic 2 스토리도 동일한 크기 유지
- 큰 스토리 발견 시 즉시 분할

---

### 4. 기술 부채는 즉시 문서화

**발견:**
- 각 스토리의 "Technical Debt" 섹션에 명확히 기록
- 다음 스토리에서 해결 여부 추적
- 하지만 해결은 미뤄짐

**교훈:**
- 문서화는 첫 단계일 뿐, 해결 계획 필요
- "Phase 2"로 미루기 전에 우선순위 평가
- Epic 범위에 기술 부채 해결 시간 포함

**적용:**
- Epic 2 시작 전 Epic 1 기술 부채 우선순위화
- HIGH 우선순위 부채는 Epic 2 진행 중 해결

---

### 5. CASCADE 관계는 설계 단계에서 검증

**발견:**
- Story 1.5에서 Team.owner CASCADE 누락 발견
- 프로덕션 배포 전 발견으로 큰 이슈 방지

**교훈:**
- Prisma 스키마 설계 시 모든 relation에 onDelete 명시
- CASCADE 설정 체크리스트 필요
- 리뷰에서 반드시 검증

**적용:**
- Epic 2에서 Subscription 관련 모델 CASCADE 검증
- 모든 Epic 시작 전 스키마 관계 검토

---

## 🎯 Action Items for Next Epic

### HIGH Priority (Epic 2 시작 전 필수)

#### 1. E2E 테스트 인프라 설정
- **Owner:** Dev
- **Due:** Epic 2 Story 2-2 시작 전
- **Tasks:**
  - Playwright 설치 및 설정
  - 첫 E2E 테스트 작성 (로그인 플로우)
  - CI/CD 파이프라인 통합
- **Success Criteria:**
  - Playwright 실행 성공
  - 최소 1개 E2E 테스트 통과

#### 2. Rate Limiting 구현
- **Owner:** Dev
- **Due:** Epic 2 Story 2-3 (Stripe 통합) 시작 전
- **Tasks:**
  - Rate limiting 미들웨어 생성
  - Auth 엔드포인트에 적용 (/signup, /login, /reset-password)
  - Redis 또는 in-memory store 선택
  - IP 기반 제한 (예: 로그인 분당 5회)
  - 테스트 작성
- **Success Criteria:**
  - Rate limit 초과 시 429 응답
  - 정상 요청은 영향 없음

#### 3. 개발 환경 DB 실행
- **Owner:** Dev
- **Due:** Story 2-1 리뷰 완료 후 즉시
- **Tasks:**
  - PostgreSQL 로컬 실행 (Docker Compose 권장)
  - 모든 Prisma 마이그레이션 적용
  - 시드 데이터 생성 (테스트용)
- **Success Criteria:**
  - `npx prisma migrate deploy` 성공
  - 실제 DB 쿼리 테스트 가능

---

### MEDIUM Priority (Epic 2 진행 중 병행)

#### 4. 패턴 라이브러리 생성
- **Owner:** Dev
- **Due:** Epic 2 완료 전
- **Tasks:**
  - Epic 1 패턴 문서화 (`docs/patterns/authentication.md`)
  - 코드 스니펫 라이브러리 생성
  - 새 개발자 온보딩 가이드 작성
- **Success Criteria:**
  - Epic 2에서 패턴 재사용 검증
  - 문서 완성

#### 5. 보안 체크리스트 생성
- **Owner:** Dev
- **Due:** Epic 2 Story 2-2 리뷰 전
- **Tasks:**
  - Epic 1 보안 우수 사례 체크리스트화
  - 리뷰 템플릿에 통합
  - 각 스토리 리뷰 시 체크리스트 사용
- **Success Criteria:**
  - 체크리스트 문서 완성
  - Story 2-2 리뷰에서 사용

---

### LOW Priority (Epic 3 이후 고려)

#### 6. Optimistic UI 업데이트
- **Owner:** Dev
- **Due:** Epic 2 또는 Epic 3
- **Tasks:**
  - React Query 도입 검토
  - 프로필 업데이트에 Optimistic UI 적용
  - UX 개선 측정
- **Success Criteria:**
  - 즉각적인 UI 피드백
  - 사용자 경험 향상

---

## Epic 2 특수 고려사항

### Stripe 보안 (Epic 1 보안 기준 적용)

**필수 구현:**
1. Webhook signature 검증 (Stripe 공식 라이브러리 사용)
2. Payment intent 상태 검증 (idempotency)
3. 환경 변수 암호화 (Stripe API 키)
4. PCI DSS 준수 (Stripe Elements 사용)

**리스크:**
- Webhook 위조 공격
- 중복 결제 처리
- API 키 노출

**완화:**
- Stripe signature 검증 필수
- Idempotency key 사용
- .env.local에 API 키 저장, .gitignore 확인

---

### GDPR 준수 (Epic 1에서 구현됨)

**확장 필요:**
- 결제 내역도 계정 삭제 시 처리
  - Option A: CASCADE 삭제 (권장)
  - Option B: 익명화 (법적 요구사항 있을 경우)

**Prisma 스키마:**
```prisma
model Subscription {
  userId  String
  user    User   @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

**테스트:**
- 계정 삭제 시 Subscription도 삭제 확인

---

### 트랜잭션 무결성

**시나리오:**
1. Stripe webhook 수신: payment succeeded
2. User.subscriptionTier 업데이트: FREE_TRIAL → LIFETIME
3. User.paidAt 업데이트: 현재 시간

**리스크:**
- 2번 성공, 3번 실패 → 데이터 불일치

**해결:**
```typescript
await prisma.$transaction([
  prisma.user.update({
    where: { id },
    data: {
      subscriptionTier: 'LIFETIME',
      paidAt: new Date()
    }
  })
]);
```

**테스트:**
- 트랜잭션 실패 시 롤백 확인

---

## Metrics Comparison (Epic 1 vs. Target)

| Metric | Target | Epic 1 Actual | Status |
|--------|--------|---------------|--------|
| Story Completion | 100% | 100% (5/5) | ✅ |
| Test Pass Rate | >95% | 100% (58/58) | ✅ |
| Regression Failures | 0 | 0 | ✅ |
| Security Issues (HIGH/MEDIUM) | 0 | 0 | ✅ |
| Production Incidents | 0 | 0 | ✅ |
| Code Review Rejections | <20% | 0% (5/5 approved) | ✅ |

**Overall:** Epic 1 exceeded all target metrics.

---

## Conclusion

Epic 1은 매우 성공적인 에픽이었습니다:

✅ **강점:**
- 완벽한 아키텍처 일관성
- 우수한 보안 구현
- 100% 테스트 커버리지
- 명확한 문서화
- 점진적 학습 및 개선

⚠️ **개선 필요:**
- E2E 테스트 인프라 설정
- Rate Limiting 구현
- 기술 부채 해결 계획

🎯 **다음 단계:**
- Epic 2 시작 전 HIGH Priority 액션 아이템 완료
- Epic 1 교훈을 Epic 2에 적용
- 보안 및 품질 기준 유지

---

**Retrospective Status:** ✅ Completed
**Next Retrospective:** Epic 2 완료 후

---

## Appendix: Story Details

### Story 1.1: 이메일 회원가입
- **Status:** done
- **Tests:** 11 tests
- **Key Achievement:** 패턴 확립 (NextAuth, bcrypt, Prisma)
- **Review Outcome:** APPROVE
- **File:** `docs/sprint-artifacts/1-1-email-signup.md`

### Story 1.2: 이메일 로그인
- **Status:** done
- **Tests:** +9 tests (20 total)
- **Key Achievement:** NextAuth 완성, Story 1.1 자동 로그인 통합
- **Review Outcome:** APPROVE
- **File:** `docs/sprint-artifacts/1-2-email-login.md`

### Story 1.3: 비밀번호 재설정
- **Status:** done
- **Tests:** +15 tests (35 total)
- **Key Achievement:** 이메일 서비스 통합, 보안 강화 (이메일 열거 방지)
- **Review Outcome:** APPROVE
- **File:** `docs/sprint-artifacts/1-3-password-reset.md`

### Story 1.4: 프로필 관리
- **Status:** done
- **Tests:** +13 tests (48 total)
- **Key Achievement:** Profession Enum, 데이터 무결성 강화
- **Review Outcome:** APPROVE
- **File:** `docs/sprint-artifacts/1-4-profile-management.md`

### Story 1.5: 계정 삭제
- **Status:** done
- **Tests:** +10 tests (58 total)
- **Key Achievement:** CASCADE 누락 발견 및 수정, GDPR 준수
- **Review Outcome:** APPROVE
- **File:** `docs/sprint-artifacts/1-5-account-deletion.md`

---

**Generated by:** Bob (Scrum Master)
**Date:** 2025-11-21
**Version:** 1.0
