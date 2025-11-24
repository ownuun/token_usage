# LifeToken - Epic & Story Breakdown

**프로젝트:** LifeToken
**작성자:** BMad
**날짜:** 2025-11-21
**버전:** 1.0

---

## Epic 개요

LifeToken MVP를 **9개 Epic**으로 분해했습니다. 각 Epic은 독립적으로 배포 가능한 기능 단위이며, 여러 User Story로 구성됩니다.

**총 Epic:** 9개
**총 Story:** 52개 (기존 40개 + 상세 추적 12개)
**우선순위:** P0 (필수) / P1 (중요) / P2 (선택)

**핵심 변경사항:**
- ✨ **Epic 3A (신규)**: 상세 요청 추적 - 프롬프트/응답 전체 기록
- 🔄 **Epic 3 (수정)**: AI 서비스 연동 - Claude/GPT/Gemini 지원, SDK 래퍼
- 📊 **Epic 4 (확장)**: 대시보드에 요청 타임라인 및 프로젝트별 분석 추가

---

## Epic 1: 사용자 인증 및 계정 관리

**목표:** 사용자가 안전하게 가입하고 로그인하며 계정을 관리할 수 있다

**FR 매핑:** FR1-FR6
**우선순위:** P0 (MVP 필수)
**의존성:** 없음

### Story 1.1: 이메일 회원가입

**As a** 신규 사용자
**I want to** 이메일과 비밀번호로 계정을 생성하고
**So that** LifeToken을 사용할 수 있다

**Acceptance Criteria:**
- [ ] 이메일 형식 검증 (@ 포함, 유효한 도메인)
- [ ] 비밀번호 강도 검증 (최소 8자, 영문+숫자 조합)
- [ ] 중복 이메일 체크 및 오류 표시
- [ ] 비밀번호 bcrypt 해싱 (cost factor: 12)
- [ ] 회원가입 완료 후 자동 로그인
- [ ] 무료 체험 1일 자동 설정

**Technical Notes:**
- NextAuth.js Credentials Provider 사용
- Prisma User 모델 생성
- trialEndsAt = now() + 1day

---

### Story 1.2: 이메일 로그인

**As a** 기존 사용자
**I want to** 이메일과 비밀번호로 로그인하고
**So that** 내 대시보드에 접근할 수 있다

**Acceptance Criteria:**
- [ ] 이메일/비밀번호 검증
- [ ] 로그인 실패 시 명확한 오류 메시지
- [ ] JWT 토큰 생성 (24시간 만료)
- [ ] 로그인 성공 시 대시보드로 리다이렉트
- [ ] lastLoginAt 업데이트

**Technical Notes:**
- NextAuth signIn 함수
- Secure HTTP-only 쿠키

---

### Story 1.3: 비밀번호 재설정

**As a** 비밀번호를 잊어버린 사용자
**I want to** 이메일을 통해 비밀번호를 재설정하고
**So that** 다시 로그인할 수 있다

**Acceptance Criteria:**
- [ ] 이메일 입력 화면
- [ ] 재설정 링크 이메일 전송
- [ ] 토큰 유효성 검증 (1시간 만료)
- [ ] 새 비밀번호 설정
- [ ] 비밀번호 변경 완료 후 로그인 화면으로

**Technical Notes:**
- 재설정 토큰 생성 및 DB 저장
- 이메일 서비스 통합 (Resend 또는 SendGrid)

---

### Story 1.4: 프로필 관리

**As a** 사용자
**I want to** 내 프로필 정보(이름, 직종)를 수정하고
**So that** 정확한 벤치마킹을 받을 수 있다

**Acceptance Criteria:**
- [ ] 프로필 화면에서 이름, 직종 수정 가능
- [ ] 직종 드롭다운 (개발자, 작가, 마케터, 디자이너 등)
- [ ] 저장 버튼 클릭 시 DB 업데이트
- [ ] 성공 알림 표시

**Technical Notes:**
- /api/users/me PATCH 엔드포인트
- Optimistic UI 업데이트

---

### Story 1.5: 계정 삭제

**As a** 사용자
**I want to** 내 계정을 삭제하고
**So that** 모든 데이터를 제거할 수 있다

**Acceptance Criteria:**
- [ ] 계정 삭제 확인 다이얼로그
- [ ] "정말 삭제하시겠습니까?" 메시지
- [ ] 삭제 확인 후 모든 관련 데이터 삭제 (CASCADE)
- [ ] 로그아웃 및 홈페이지로 리다이렉트

**Technical Notes:**
- GDPR 준수
- Prisma onDelete: Cascade

---

## Epic 2: 구독 및 결제

**목표:** 사용자가 $1 평생 결제를 완료하고 구독 상태를 관리할 수 있다

**FR 매핑:** FR7-FR12
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 1

### Story 2.1: 무료 체험 시작

**As a** 신규 사용자
**I want to** 회원가입 시 자동으로 1일 무료 체험을 시작하고
**So that** 결제 전에 제품을 체험할 수 있다

**Acceptance Criteria:**
- [ ] 회원가입 시 subscriptionTier = FREE_TRIAL
- [ ] trialEndsAt = now() + 1day
- [ ] 대시보드에 "무료 체험 중" 배지 표시
- [ ] 남은 시간 표시 (예: "23시간 남음")

**Technical Notes:**
- User 모델 subscriptionTier 필드
- 클라이언트 사이드 타이머

---

### Story 2.2: 체험 종료 후 접근 제한

**As a** 시스템
**I want to** 1일 체험 종료 후 데이터 접근을 제한하고
**So that** 사용자가 결제하도록 유도할 수 있다

**Acceptance Criteria:**
- [ ] 체험 종료 후 대시보드 접근 시 결제 화면으로 리다이렉트
- [ ] "체험 기간이 종료되었습니다" 메시지
- [ ] 데이터는 보관되지만 조회 불가
- [ ] 결제 완료 시 즉시 접근 복구

**Technical Notes:**
- Middleware에서 subscriptionStatus 체크
- trialEndsAt < now() 조건

---

### Story 2.3: Stripe 결제 통합

**As a** 사용자
**I want to** Stripe을 통해 $1을 결제하고
**So that** 평생 접근 권한을 얻을 수 있다

**Acceptance Criteria:**
- [ ] "평생 접근 $1 결제" 버튼
- [ ] Stripe Checkout 세션 생성
- [ ] Stripe 호스팅 결제 페이지로 리다이렉트
- [ ] 결제 성공 시 subscriptionTier = LIFETIME으로 업데이트
- [ ] paidAt 타임스탬프 저장
- [ ] 성공 페이지로 리다이렉트

**Technical Notes:**
- Stripe SDK
- /api/subscription/checkout POST
- Webhook /api/subscription/webhook

---

### Story 2.4: 결제 내역 조회

**As a** 결제한 사용자
**I want to** 내 결제 내역을 조회하고
**So that** 결제 정보를 확인할 수 있다

**Acceptance Criteria:**
- [ ] 프로필 화면에 "구독 정보" 섹션
- [ ] 구독 상태 표시 (FREE_TRIAL / LIFETIME)
- [ ] 결제 날짜 표시 (paidAt)
- [ ] 결제 금액 표시 ($1)

**Technical Notes:**
- Stripe 영수증 링크 (선택적)

---

## Epic 3: AI 서비스 연동 및 SDK

**목표:** 사용자가 Claude/GPT/Gemini API 키를 등록하고 LifeToken SDK를 통해 실시간 추적할 수 있다

**FR 매핑:** FR13-FR20
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 1, Epic 2

### Story 3.1: API 키 등록 (다중 서비스)

**As a** 사용자
**I want to** Claude, GPT, Gemini API 키를 등록하고
**So that** 내 토큰 사용량을 추적할 수 있다

**Acceptance Criteria:**
- [ ] "AI 서비스 연결" 화면
- [ ] Claude (Anthropic) API 키 입력 필드
- [ ] GPT (OpenAI) API 키 입력 필드
- [ ] Gemini (Google AI) API 키 입력 필드
- [ ] 각 서비스별 별칭(Nickname) 입력 가능
- [ ] 저장 버튼 클릭 시 AES-256 암호화하여 DB 저장
- [ ] 성공 알림 표시

**Technical Notes:**
- /api/api-keys POST
- crypto.createCipheriv (AES-256-GCM)
- ApiKey 모델 (provider: CLAUDE | OPENAI | GEMINI)

---

### Story 3.2: API 키 검증

**As a** 시스템
**I want to** 등록된 API 키의 유효성을 검증하고
**So that** 잘못된 키로 인한 동기화 실패를 방지할 수 있다

**Acceptance Criteria:**
- [ ] API 키 저장 시 자동 검증
- [ ] OpenAI: /v1/models 엔드포인트 호출
- [ ] Anthropic: /v1/messages 테스트 호출
- [ ] 유효하지 않은 키는 저장 거부
- [ ] 명확한 오류 메시지

**Technical Notes:**
- OpenAI SDK
- Anthropic SDK
- Try-catch error handling

---

### Story 3.3: API 키 관리

**As a** 사용자
**I want to** 등록된 API 키를 수정하거나 삭제하고
**So that** 변경된 키를 업데이트할 수 있다

**Acceptance Criteria:**
- [ ] API 키 목록 화면
- [ ] 키는 마스킹 처리 (sk-***...)
- [ ] 수정 버튼: 새 키 입력 및 재검증
- [ ] 삭제 버튼: 확인 후 삭제
- [ ] isActive 토글 (활성화/비활성화)

**Technical Notes:**
- /api/api-keys/:id PATCH
- /api/api-keys/:id DELETE

---

### Story 3.4: LifeToken SDK 개발

**As a** 개발자
**I want to** LifeToken SDK를 사용하여 AI 요청을 보내고
**So that** 모든 요청이 자동으로 추적된다

**Acceptance Criteria:**
- [ ] @lifetoken/sdk npm 패키지 생성
- [ ] Claude, OpenAI, Gemini 클라이언트 래퍼 구현
- [ ] 원본 API 호출 후 LifeToken 서버에 자동 전송
- [ ] 프로젝트 태그, 커스텀 태그 지원
- [ ] 비동기 전송 (원본 API 응답 지연 없음)
- [ ] 에러 핸들링 (추적 실패해도 원본 응답 반환)

**Technical Notes:**
- TypeScript
- 원본 SDK 래핑 (Anthropic SDK, OpenAI SDK, Google AI SDK)
- POST /api/requests

---

### Story 3.5: Claude Code 플러그인 개발

**As a** Claude Code 사용자
**I want to** Claude Code에 LifeToken 플러그인을 설치하고
**So that** 코딩 세션이 자동으로 추적된다

**Acceptance Criteria:**
- [ ] Claude Code 플러그인 패키지 생성
- [ ] onRequestComplete 훅 구현
- [ ] 프로젝트명 자동 감지
- [ ] 세션 ID 자동 생성
- [ ] LifeToken 서버에 자동 전송
- [ ] 설정 UI (tracking key 입력)

**Technical Notes:**
- Claude Code Plugin API
- POST /api/requests (source: "claude-code")

---

### Story 3.6: 사용자 추적 키 발급

**As a** 사용자
**I want to** LifeToken 추적 키를 발급받고
**So that** SDK/플러그인에서 사용할 수 있다

**Acceptance Criteria:**
- [ ] 프로필 화면에 "추적 키" 섹션
- [ ] "새 키 생성" 버튼
- [ ] 생성된 키 표시 (복사 가능)
- [ ] 키 재생성 기능
- [ ] 키 비활성화 기능

**Technical Notes:**
- TrackingKey 모델 (userId, key, isActive)
- JWT 토큰 생성

---

## Epic 3A: 상세 요청 추적 (핵심 신규 기능)

**목표:** 모든 AI 요청의 프롬프트/응답을 상세하게 기록하고 검색/조회할 수 있다

**FR 매핑:** FR21-FR30
**우선순위:** P0 (MVP 핵심)
**의존성:** Epic 3

### Story 3A.1: 요청 기록 API

**As a** SDK/플러그인
**I want to** AI 요청 상세 정보를 LifeToken에 전송하고
**So that** 사용자가 나중에 조회할 수 있다

**Acceptance Criteria:**
- [ ] POST /api/requests 엔드포인트
- [ ] 프롬프트/응답 암호화 저장
- [ ] 메타데이터 저장 (모델, 토큰, 비용, 태그)
- [ ] ApiRequest 모델에 저장
- [ ] TokenUsage 집계 테이블도 업데이트 (비동기)
- [ ] 인증 (tracking key 검증)

**Technical Notes:**
- AES-256-GCM 암호화
- Prisma transaction
- Background job for aggregation

---

### Story 3A.2: 요청 내역 타임라인

**As a** 사용자
**I want to** 내 AI 요청 내역을 시간순으로 보고
**So that** 언제 무엇을 물어봤는지 확인할 수 있다

**Acceptance Criteria:**
- [ ] 타임라인 뷰 화면
- [ ] 시간순 정렬 (최신순)
- [ ] 각 요청: 시간, 모델, 프롬프트 미리보기, 토큰 수
- [ ] 무한 스크롤 또는 페이지네이션
- [ ] 클릭 시 상세 모달

**Technical Notes:**
- GET /api/requests?page=1&limit=20
- 프롬프트 미리보기: 첫 100자

---

### Story 3A.3: 요청 상세 조회

**As a** 사용자
**I want to** 특정 요청의 전체 프롬프트와 응답을 보고
**So that** 과거 대화를 확인할 수 있다

**Acceptance Criteria:**
- [ ] 상세 모달 또는 페이지
- [ ] 전체 프롬프트 표시
- [ ] 전체 응답 표시
- [ ] 메타데이터 (모델, 토큰, 비용, 시간)
- [ ] 태그 표시
- [ ] 복사 버튼 (프롬프트/응답 각각)

**Technical Notes:**
- GET /api/requests/:id
- 암호화된 내용 복호화 후 표시

---

### Story 3A.4: 프롬프트 검색

**As a** 사용자
**I want to** 프롬프트 내용으로 검색하고
**So that** 특정 대화를 빠르게 찾을 수 있다

**Acceptance Criteria:**
- [ ] 검색 바 UI
- [ ] 키워드 입력 시 실시간 검색
- [ ] 프롬프트 내용 전문 검색
- [ ] 검색 결과 하이라이팅
- [ ] 날짜 범위 필터
- [ ] 모델 필터

**Technical Notes:**
- GET /api/requests/search?q=keyword
- PostgreSQL full-text search 또는 LIKE

---

### Story 3A.5: 프로젝트별 그룹화

**As a** 사용자
**I want to** 프로젝트별로 사용량을 보고
**So that** 어떤 프로젝트에 토큰을 많이 썼는지 알 수 있다

**Acceptance Criteria:**
- [ ] 프로젝트 탭 또는 필터
- [ ] 프로젝트별 총 토큰 수
- [ ] 프로젝트별 총 비용
- [ ] 프로젝트별 요청 개수
- [ ] 클릭 시 해당 프로젝트 요청만 표시

**Technical Notes:**
- GET /api/requests/by-project
- GROUP BY projectTag

---

### Story 3A.6: 태그 관리

**As a** 사용자
**I want to** 요청에 커스텀 태그를 추가하고
**So that** 나중에 태그로 필터링할 수 있다

**Acceptance Criteria:**
- [ ] 요청 상세 화면에서 태그 추가/삭제
- [ ] 자동완성 (기존 태그 제안)
- [ ] 태그 클릭 시 해당 태그 요청만 필터링
- [ ] 태그별 통계 (사용 빈도)

**Technical Notes:**
- PATCH /api/requests/:id (customTags 업데이트)
- Array field in Prisma

---

## Epic 4: 개인 대시보드 & 분석 (확장)

**목표:** 사용자가 자신의 토큰 사용량을 시각화하고 분석할 수 있다

**FR 매핑:** FR22-FR30
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 3

### Story 4.1: 누적 토큰 사용량 표시

**As a** 사용자
**I want to** 내 누적 총 토큰 사용량을 보고
**So that** 전체 사용량을 파악할 수 있다

**Acceptance Criteria:**
- [ ] 대시보드 상단에 큰 숫자로 총 토큰 표시
- [ ] 1,000 단위 콤마 (예: 1,234,567)
- [ ] 서비스별 사용량 (OpenAI: X, Anthropic: Y)
- [ ] 실시간 업데이트 (동기화 후)

**Technical Notes:**
- /api/tokens/stats GET
- SUM(totalTokens) 집계

---

### Story 4.2: 일별/월별 사용량 그래프

**As a** 사용자
**I want to** 일별 및 월별 토큰 사용량 그래프를 보고
**So that** 사용 패턴을 이해할 수 있다

**Acceptance Criteria:**
- [ ] 일별 사용량 라인 차트 (최근 30일)
- [ ] 월별 사용량 바 차트 (최근 12개월)
- [ ] X축: 날짜, Y축: 토큰 수
- [ ] 호버 시 정확한 수치 툴팁

**Technical Notes:**
- Recharts 또는 Chart.js
- /api/tokens/usage?range=30days

---

### Story 4.3: 서비스별 사용 비율 차트

**As a** 사용자
**I want to** OpenAI vs Anthropic 사용 비율을 파이 차트로 보고
**So that** 어느 서비스를 더 많이 쓰는지 알 수 있다

**Acceptance Criteria:**
- [ ] 파이 차트 또는 도넛 차트
- [ ] OpenAI: X% (색상: 파랑)
- [ ] Anthropic: Y% (색상: 오렌지)
- [ ] 레전드 및 퍼센트 표시

**Technical Notes:**
- Recharts PieChart

---

### Story 4.4: 시간 범위 필터

**As a** 사용자
**I want to** 시간 범위를 선택하여 데이터를 필터링하고
**So that** 특정 기간의 사용량을 분석할 수 있다

**Acceptance Criteria:**
- [ ] 드롭다운: 오늘 / 이번 주 / 이번 달 / 전체 / 커스텀
- [ ] 커스텀: 날짜 범위 선택기
- [ ] 선택 시 모든 차트 업데이트
- [ ] URL 쿼리 파라미터에 범위 반영

**Technical Notes:**
- React state management
- date-fns startOfWeek, startOfMonth

---

### Story 4.5: 예상 비용 계산

**As a** 사용자
**I want to** 토큰 사용량을 기반으로 예상 비용을 보고
**So that** 실제 지출을 추정할 수 있다

**Acceptance Criteria:**
- [ ] 대시보드에 "예상 비용" 카드
- [ ] OpenAI 비용: 토큰 * 단가
- [ ] Anthropic 비용: 토큰 * 단가
- [ ] 총 비용 표시 (USD)
- [ ] 단가 정보 출처 명시

**Technical Notes:**
- estimatedCost 필드 (TokenUsage)
- 모델별 단가 테이블

---

### Story 4.6: 데이터 내보내기

**As a** 사용자
**I want to** 내 토큰 사용 데이터를 CSV 또는 JSON으로 내보내고
**So that** 외부에서 분석할 수 있다

**Acceptance Criteria:**
- [ ] "데이터 내보내기" 버튼
- [ ] 형식 선택: CSV 또는 JSON
- [ ] 다운로드 트리거
- [ ] 파일명: lifetoken-export-YYYY-MM-DD.csv

**Technical Notes:**
- /api/tokens/export GET
- csv-stringify 라이브러리

---

## Epic 5: 벤치마킹

**목표:** 사용자가 자신의 사용량을 같은 직종과 비교하고 순위를 확인할 수 있다

**FR 매핑:** FR31-FR36
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 4

### Story 5.1: 직종 선택

**As a** 사용자
**I want to** 프로필에서 직종을 선택하고
**So that** 같은 직종과 비교할 수 있다

**Acceptance Criteria:**
- [ ] 프로필 화면에 직종 드롭다운
- [ ] 옵션: 개발자, 작가, 마케터, 디자이너, PM, 기타
- [ ] 저장 시 User.profession 업데이트

**Technical Notes:**
- 직종 Enum 정의
- /api/users/me PATCH

---

### Story 5.2: 벤치마킹 통계 계산

**As a** 시스템
**I want to** 매일 새벽 3시에 직종별 벤치마킹 통계를 계산하고
**So that** 사용자가 비교 데이터를 볼 수 있다

**Acceptance Criteria:**
- [ ] Vercel Cron (0 3 * * *)
- [ ] 각 직종별 평균, 중앙값, P90 계산
- [ ] BenchmarkStat 모델에 Upsert
- [ ] 월별로 저장 (YYYY-MM)

**Technical Notes:**
- /api/cron/update-benchmarks
- SQL 집계 쿼리

---

### Story 5.3: 직종 평균 비교

**As a** 사용자
**I want to** 내 사용량과 직종 평균을 비교하고
**So that** 내가 평균 대비 어디에 있는지 알 수 있다

**Acceptance Criteria:**
- [ ] 대시보드에 "벤치마킹" 카드
- [ ] 내 사용량 vs 직종 평균 비교 바
- [ ] "평균보다 X% 많이 사용" 또는 "평균보다 X% 적게 사용"

**Technical Notes:**
- /api/benchmarking/stats GET
- BenchmarkStat 조회

---

### Story 5.4: 순위 표시

**As a** 사용자
**I want to** 내가 같은 직종에서 상위 몇 %인지 확인하고
**So that** 내 상대적 위치를 알 수 있다

**Acceptance Criteria:**
- [ ] "상위 X% 사용자" 배지
- [ ] Percentile 계산 (내 사용량 / 전체 분포)
- [ ] 시각적 표시 (프로그레스 바 또는 게이지)

**Technical Notes:**
- Percentile 계산 로직
- P90, Median 활용

---

## Epic 6: 팀 관리

**목표:** 사용자가 팀을 생성하고 팀원을 초대하며 팀을 관리할 수 있다

**FR 매핑:** FR37-FR46
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 1

### Story 6.1: 팀 생성

**As a** 사용자
**I want to** 새로운 팀을 생성하고
**So that** 팀원들과 사용량을 공유할 수 있다

**Acceptance Criteria:**
- [ ] "새 팀 만들기" 버튼
- [ ] 팀 이름 입력 모달
- [ ] 저장 시 Team 모델 생성
- [ ] ownerId = 현재 사용자
- [ ] 팀 목록에 표시

**Technical Notes:**
- /api/teams POST
- Team 모델

---

### Story 6.2: 팀원 초대

**As a** 팀 오너
**I want to** 이메일로 팀원을 초대하고
**So that** 팀에 멤버를 추가할 수 있다

**Acceptance Criteria:**
- [ ] 팀 상세 화면에 "팀원 초대" 버튼
- [ ] 이메일 입력 모달
- [ ] 초대 이메일 발송
- [ ] 초대 링크 클릭 시 팀 가입

**Technical Notes:**
- /api/teams/:id/invite POST
- TeamMember 모델
- 이메일 서비스

---

### Story 6.3: 팀 목록 조회

**As a** 사용자
**I want to** 내가 속한 모든 팀 목록을 보고
**So that** 팀을 전환할 수 있다

**Acceptance Criteria:**
- [ ] 상단 네비게이션에 팀 드롭다운
- [ ] 내가 속한 팀 목록 표시
- [ ] 팀 이름 클릭 시 해당 팀 대시보드로 전환

**Technical Notes:**
- /api/teams GET
- TeamMember.userId 조인

---

### Story 6.4: 팀 전환

**As a** 사용자
**I want to** 개인 뷰와 팀 뷰를 전환하고
**So that** 각 팀의 데이터를 볼 수 있다

**Acceptance Criteria:**
- [ ] 팀 선택 시 URL 변경 (/teams/:id)
- [ ] 팀 대시보드 표시
- [ ] 팀 전체 사용량 및 통계 표시

**Technical Notes:**
- Next.js routing
- teamId state management

---

### Story 6.5: 팀원 제거

**As a** 팀 오너
**I want to** 팀원을 제거하고
**So that** 더 이상 팀 데이터에 접근하지 못하게 할 수 있다

**Acceptance Criteria:**
- [ ] 팀원 목록에 "제거" 버튼 (오너만 표시)
- [ ] 확인 다이얼로그
- [ ] 제거 시 TeamMember 삭제

**Technical Notes:**
- /api/teams/:id/members/:userId DELETE
- 권한 검증 (오너만)

---

### Story 6.6: 팀 삭제

**As a** 팀 오너
**I want to** 팀을 삭제하고
**So that** 팀을 해체할 수 있다

**Acceptance Criteria:**
- [ ] 팀 설정에 "팀 삭제" 버튼
- [ ] 확인 다이얼로그 (팀 이름 입력 필요)
- [ ] 삭제 시 Team 및 TeamMember 모두 삭제 (CASCADE)

**Technical Notes:**
- /api/teams/:id DELETE
- Prisma onDelete: Cascade

---

## Epic 7: 팀 분석 & 투명성

**목표:** 팀원들이 서로의 사용량을 투명하게 확인하고 팀 통계를 볼 수 있다

**FR 매핑:** FR47-FR54
**우선순위:** P0 (MVP 필수)
**의존성:** Epic 6

### Story 7.1: 팀원 사용량 조회

**As a** 팀 멤버
**I want to** 같은 팀 내 모든 멤버의 토큰 사용량을 보고
**So that** 팀 내 투명성을 유지할 수 있다

**Acceptance Criteria:**
- [ ] 팀 대시보드에 팀원 목록
- [ ] 각 팀원의 총 토큰 사용량 표시
- [ ] 정렬 옵션 (이름, 사용량)

**Technical Notes:**
- /api/teams/:id/usage GET
- TeamMember JOIN User JOIN TokenUsage

---

### Story 7.2: 팀 전체 통계

**As a** 팀 멤버
**I want to** 팀 전체의 총 사용량, 평균, 순위를 보고
**So that** 팀 성과를 파악할 수 있다

**Acceptance Criteria:**
- [ ] 팀 대시보드 상단에 통계 카드
- [ ] 팀 총 토큰 사용량
- [ ] 팀 평균 사용량
- [ ] 팀 내 순위 (1위, 2위, 3위...)

**Technical Notes:**
- /api/teams/:id/stats GET
- SUM, AVG, RANK 집계

---

### Story 7.3: 팀원 상세 사용량

**As a** 팀 멤버
**I want to** 특정 팀원의 상세 사용량을 조회하고
**So that** 개별 사용 패턴을 이해할 수 있다

**Acceptance Criteria:**
- [ ] 팀원 이름 클릭 시 상세 화면
- [ ] 해당 팀원의 일별/월별 그래프
- [ ] 서비스별 사용 비율

**Technical Notes:**
- /api/teams/:id/members/:userId/usage GET

---

### Story 7.4: API 키 보안

**As a** 시스템
**I want to** 팀 내에서도 다른 멤버의 API 키를 절대 노출하지 않고
**So that** 보안을 유지할 수 있다

**Acceptance Criteria:**
- [ ] API 키는 항상 마스킹 (sk-***...)
- [ ] 본인의 키만 복호화 가능
- [ ] 팀원은 서로의 키를 볼 수 없음

**Technical Notes:**
- API response에서 encryptedKey 제외
- 권한 검증

---

## Epic 8: 알림 및 데이터 관리

**목표:** 사용자가 알림을 받고 데이터를 내보내거나 삭제할 수 있다

**FR 매핑:** FR55-FR62
**우선순위:** P1 (중요하지만 MVP 후순위)
**의존성:** Epic 1-7

### Story 8.1: 동기화 완료 알림

**As a** 사용자
**I want to** 토큰 동기화가 완료되면 알림을 받고
**So that** 최신 데이터를 확인할 수 있다

**Acceptance Criteria:**
- [ ] 동기화 완료 시 토스트 알림
- [ ] 알림 센터에 기록
- [ ] "3시간 전 동기화 완료" 표시

**Technical Notes:**
- React Toast 라이브러리
- Notification 모델 (선택적)

---

### Story 8.2: 팀 초대 알림

**As a** 사용자
**I want to** 팀 초대를 받으면 알림을 받고
**So that** 초대를 수락하거나 거절할 수 있다

**Acceptance Criteria:**
- [ ] 이메일 알림
- [ ] 앱 내 알림 (알림 센터)
- [ ] "수락" / "거절" 버튼

**Technical Notes:**
- 이메일 서비스
- Notification 모델

---

### Story 8.3: 체험 종료 알림

**As a** 무료 체험 사용자
**I want to** 체험 종료 24시간 전에 알림을 받고
**So that** 결제를 준비할 수 있다

**Acceptance Criteria:**
- [ ] Cron job (일일 1회)
- [ ] trialEndsAt < 24시간 체크
- [ ] 이메일 알림 발송
- [ ] "곧 체험이 종료됩니다. $1 결제하고 계속 사용하세요"

**Technical Notes:**
- /api/cron/trial-expiry-check

---

### Story 8.4: GDPR 데이터 삭제

**As a** 사용자
**I want to** 내 모든 데이터 삭제를 요청하고
**So that** GDPR 권리를 행사할 수 있다

**Acceptance Criteria:**
- [ ] 계정 설정에 "데이터 삭제 요청" 버튼
- [ ] 확인 다이얼로그
- [ ] 30일 이내 완전 삭제
- [ ] 삭제 확인 이메일

**Technical Notes:**
- Soft delete 또는 Hard delete
- 관리자 승인 프로세스 (선택적)

---

## Story 우선순위 요약

### P0 (MVP 필수) - 48 Stories
- Epic 1: 5개 (인증 및 계정)
- Epic 2: 4개 (구독 및 결제)
- Epic 3: 6개 (AI 서비스 연동 + SDK)
- **Epic 3A: 6개 (상세 요청 추적) ← 신규 핵심 기능**
- Epic 4: 6개 (개인 대시보드 + 타임라인)
- Epic 5: 4개 (벤치마킹)
- Epic 6: 6개 (팀 관리)
- Epic 7: 6개 (팀 분석 + 프로젝트별 투명성)
- Epic 8: 1개 (체험 종료 알림)

### P1 (중요) - 4 Stories
- Epic 8: 4개 (알림 및 데이터 관리)

---

## 구현 순서 제안 (수정)

**Sprint 1 (Week 1-2): 기반 인프라**
- Epic 1: 인증 및 계정 관리 (5 stories)
- Epic 2: 구독 및 결제 (4 stories)

**Sprint 2 (Week 3-4): SDK 및 추적 시스템 (핵심!)**
- Epic 3: AI 서비스 연동 (Story 3.1-3.3: API 키 관리)
- Epic 3: SDK 개발 (Story 3.4-3.6: SDK, 플러그인, 추적 키)
- Epic 3A: 요청 기록 API (Story 3A.1: 백엔드 인프라)

**Sprint 3 (Week 5-6): 상세 추적 UI**
- Epic 3A: 나머지 Story (3A.2-3A.6: 타임라인, 검색, 프로젝트)
- Epic 4: 개인 대시보드 기본 (Story 4.1-4.4: 그래프, 통계)

**Sprint 4 (Week 7-8): 대시보드 완성**
- Epic 4: 나머지 Story (4.5-4.6: 비용, 내보내기)
- Epic 5: 벤치마킹 (4 stories)

**Sprint 5 (Week 9-10): 팀 기능**
- Epic 6: 팀 관리 (6 stories)
- Epic 7: 팀 분석 (6 stories)

**Sprint 6 (Week 11-12): 완성 및 보완**
- Epic 8: 알림 및 데이터 관리 (4 stories)
- 버그 수정 및 성능 최적화
- Claude Code 플러그인 최종 테스트

---

**총 개발 기간:** 12주 (3개월) - 상세 추적 기능 추가로 4주 증가
**Core MVP 배포:** Sprint 3 완료 후 (6주차) - SDK + 상세 추적 동작
**Full MVP 배포:** Sprint 4 완료 후 (8주차) - 대시보드 완성
**Team Features:** Sprint 5 완료 후 (10주차)
**Full Release:** Sprint 6 완료 후 (12주차)

---

**Epic & Story 문서 버전:** 1.0
**다음 단계:** Sprint Planning 및 Implementation
**문의:** BMad
