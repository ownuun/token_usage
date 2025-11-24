# Product Brief: LifeToken

**Date:** 2025-11-21
**Author:** BMad
**Context:** Business/Enterprise

---

## Executive Summary

**LifeToken**은 AI를 사용하는 모든 사람을 위한 **종합 토큰 사용량 추적 및 분석 플랫폼**입니다.

**핵심 가치 제안:**
- **$1 평생 결제**: 단 한 번의 결제로 평생 모든 AI 서비스 사용량 추적
- **올인원 대시보드**: OpenAI, Anthropic 등 여러 AI 서비스를 한 곳에서 통합 관리
- **4가지 핵심 기능**: 개인 인사이트, 팀 투명성, 성과 측정, 비용 관리
- **글로벌 벤치마킹**: 직종별, 지역별 비교를 통한 AI 활용 최적화

**타겟:** AI를 사용하는 모든 개인, 팀, 조직

**차별화:** 단순 추적을 넘어 맥락 분석, 팀 협업, 벤치마킹, 성과 측정을 통합한 유일한 플랫폼

**비즈니스 모델:** 초저가 평생 라이센스 ($1) - 대규모 사용자 확보 후 프리미엄/엔터프라이즈 플랜 추가

---

## Core Vision

### Problem Statement

AI 시대에 토큰 사용량은 업무 생산성과 AI 활용 역량의 핵심 지표가 되었습니다. 하지만 현재:

1. **개인 차원**: AI를 얼마나 사용하는지, 어디에 쓰는지 추적할 방법이 없음
2. **팀 차원**: 팀원들의 AI 활용도와 성과를 객관적으로 측정하기 어려움
3. **비교 기준 부재**: 같은 직종/역할에서 본인이 얼마나 효율적으로 AI를 쓰는지 알 수 없음
4. **사용 맥락 불투명**: 토큰이 어떤 작업에 어떻게 쓰였는지 분석 불가능

팀 내에서 AI 사용을 성과로 측정하고, 투명하게 공유하며, 효율적 활용 패턴을 발견해야 하는 니즈가 증가하고 있습니다.

### Proposed Solution

LifeToken은 **AI 토큰 사용의 모든 정보를 담은 종합 대시보드**입니다.

**핵심 접근:**
- **1달러 평생 결제**: 한 번 결제로 평생 추적
- **자동 연동**: 여러 AI 서비스 (GPT, Claude 등) 통합
- **실시간 대시보드**: 모든 토큰 사용 정보를 한눈에
- **다차원 분석**: 개인/팀/직종/지역/글로벌 관점

**제공 가치:**
1. **개인 인사이트**: 내 AI 활용 효율성 분석
2. **팀 투명성**: 팀원들의 사용 패턴 공유
3. **성과 측정**: AI 사용량 기반 객관적 성과 지표
4. **비용 관리**: 실시간 비용 추적 및 예측

### Key Differentiators

**vs 기존 AI 서비스 자체 대시보드:**
- ✅ 여러 AI 서비스 통합 (OpenAI, Anthropic, 기타)
- ✅ 팀 단위 분석 및 벤치마킹
- ✅ 직종/역할별 비교 데이터
- ✅ 초저가 평생 모델 ($1)

**vs 단순 사용량 추적 도구:**
- ✅ 단순 숫자가 아닌 맥락 분석 (어디에, 어떻게)
- ✅ 팀 협업 기능 (상호 확인, 투명성)
- ✅ 글로벌 벤치마크 데이터
- ✅ 성과 측정 프레임워크

---

## Target Users

### Primary Users

**모든 AI 사용자 - Universal AI Users**

LifeToken은 AI를 사용하는 모든 사람을 위한 플랫폼입니다:

**개인 사용자:**
- 프리랜서, 개발자, 작가, 디자이너
- 자신의 AI 활용 패턴과 효율성을 이해하고 싶은 사람
- 동료들과 비교하여 학습하고 싶은 사람

**팀 구성원:**
- 스타트업, 중소기업, 대기업의 팀 멤버
- 팀 내 AI 사용을 투명하게 공유하고 협업하고 싶은 사람
- AI 활용을 통한 성과를 객관적으로 증명하고 싶은 사람

**팀 리더/관리자:**
- 팀의 AI 활용도를 파악하고 최적화하고 싶은 리더
- AI 비용을 관리하고 ROI를 측정해야 하는 관리자
- 팀원들의 AI 활용 역량을 육성하고 싶은 사람

**공통 니즈:**
- 여러 AI 서비스를 한 곳에서 추적
- 사용 패턴 분석 및 인사이트
- 벤치마킹을 통한 학습과 개선
- 저렴한 비용 ($1 평생)

---

## MVP Scope

### Core Features

**MVP 핵심 기능 (반드시 필요):**

1. **사용자 계정 & 결제**
   - 1달러 평생 결제 (Stripe)
   - 간단한 회원가입/로그인

2. **AI 서비스 연동**
   - OpenAI API 연동 (GPT 사용량 추적)
   - Anthropic API 연동 (Claude 사용량 추적)
   - API 키 등록 및 자동 동기화

3. **개인 대시보드**
   - 누적 토큰 사용량 (전체, 서비스별)
   - 일별/월별 사용 그래프
   - 서비스별 사용 비율
   - 예상 비용 계산

4. **기본 벤치마킹**
   - 직종 선택 (개발자, 작가, 마케터 등)
   - 같은 직종 평균과 비교
   - 상위 몇 %인지 표시

5. **팀 기능 (기본)**
   - 팀 생성 및 초대
   - 팀원 사용량 목록 보기
   - 팀 전체 통계

### Future Vision Features

**Phase 2 - 고급 분석:**
- 지역별 통계 (국가/도시별 사용 패턴)
- AI 사용 맥락 자동 분류 (코딩, 글쓰기, 분석, 이미지 생성 등)
- 사용 트렌드 예측 및 인사이트
- 개인화된 AI 활용 추천

**Phase 3 - 팀 고도화:**
- 프로젝트별 토큰 사용 추적
- 역할별 사용량 분석
- 팀 성과 리포트 자동 생성
- 예산 관리 및 알림

**Phase 4 - 확장 기능:**
- 더 많은 AI 서비스 연동 (Google AI, Cohere, 로컬 LLM 등)
- API 제공 (다른 도구에서 LifeToken 데이터 활용)
- 주간/월간 사용량 리포트 이메일
- 모바일 앱

**Phase 5 - 엔터프라이즈:**
- SSO (Single Sign-On)
- 고급 권한 관리
- 컴플라이언스 리포트
- 커스텀 대시보드

### Out of Scope for MVP

**MVP에서 제외:**
- ❌ 실시간 토큰 추적 (일 1회 동기화로 충분)
- ❌ AI 모델별 상세 분석 (서비스 레벨로 충분)
- ❌ 사용 패턴 자동 분류 (수동 카테고리로 시작)
- ❌ 모바일 앱 (웹 반응형으로 시작)
- ❌ 고급 권한 관리 (기본 팀 기능만)

---

## Technical Preferences

**기술 스택 (이미 선택됨):**

**Frontend:**
- Next.js 14+ (App Router)
- React
- TypeScript
- Tailwind CSS

**Backend:**
- Next.js API Routes
- PostgreSQL (데이터베이스)
- Prisma (ORM)

**인증:**
- NextAuth.js

**결제:**
- Stripe ($1 평생 결제)

**배포:**
- Vercel (Frontend + API)
- Supabase 또는 Railway (PostgreSQL)

**AI API 연동:**
- OpenAI API
- Anthropic API

---

## Success Metrics

**MVP 성공 지표:**

1. **사용자 획득**
   - 첫 100명 사용자 확보
   - 결제 전환율 > 70% (무료 가입 → $1 결제)

2. **활성 사용**
   - 주간 활성 사용자(WAU) > 60%
   - 평균 세션 시간 > 3분

3. **핵심 기능 사용**
   - API 키 등록률 > 80%
   - 팀 생성률 > 30%
   - 벤치마킹 조회율 > 50%

4. **사용자 만족**
   - NPS (Net Promoter Score) > 40
   - 긍정 피드백 비율 > 70%

### MVP Success Criteria

**MVP 출시 준비 기준:**
- ✅ 2개 AI 서비스 연동 작동 (OpenAI, Anthropic)
- ✅ 결제 시스템 완전 작동
- ✅ 개인 대시보드 모든 차트 표시
- ✅ 팀 기능 정상 작동
- ✅ 10명 베타 테스터 피드백 반영
- ✅ 모바일 반응형 완성

---

## Next Steps

**After Product Brief Approval:**

1. **PRD Development** - Create detailed Product Requirements Document
2. **UX Design** - Design user interface and experience flows
3. **Architecture** - Define technical architecture and system design
4. **Epic & Story Creation** - Break down into deliverable increments
5. **Implementation** - Begin development sprint

**Immediate Actions:**

- Review and validate Product Brief with stakeholders
- Confirm MVP scope priorities
- Finalize technical stack decisions
- Schedule PRD kickoff session

---

**Document Status:** Draft for Review
**Next Workflow:** PRD (Product Requirements Document)
**Approval Required:** Yes

