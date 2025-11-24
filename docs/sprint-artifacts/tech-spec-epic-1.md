# Epic Technical Specification: 사용자 인증 및 계정 관리

Date: 2025-11-21
Author: BMad
Epic ID: 1
Status: Draft

---

## Overview

Epic 1은 LifeToken 플랫폼의 기반이 되는 사용자 인증 및 계정 관리 시스템을 구현합니다. 사용자는 이메일 기반으로 안전하게 회원가입하고, 로그인하며, 프로필을 관리하고, 필요시 비밀번호를 재설정하거나 계정을 삭제할 수 있습니다.

이 Epic은 PRD의 FR1-FR6을 충족하며, NextAuth.js v5를 활용한 JWT 기반 인증 시스템을 구축합니다. 모든 비밀번호는 bcrypt로 해싱되고(cost factor: 12), 세션은 24시간 만료되는 secure HTTP-only 쿠키로 관리됩니다.

## Objectives and Scope

**In Scope:**
- 이메일/비밀번호 기반 회원가입 (FR1)
- 이메일/비밀번호 로그인 (FR2)
- 비밀번호 재설정 (이메일 링크 방식) (FR3)
- 프로필 정보 수정 (이름, 직종) (FR4)
- 계정 삭제 (GDPR 준수) (FR5)
- 로그아웃 (FR6)
- 회원가입 시 무료 체험 1일 자동 설정
- lastLoginAt 타임스탬프 추적

**Out of Scope:**
- OAuth 소셜 로그인 (Google, GitHub 등) - Phase 2
- 2FA/MFA - Phase 2
- 이메일 인증 (verification) - MVP에서는 선택적
- 비밀번호 복잡도 UI 실시간 피드백 - 기본 검증만
- 계정 복구 (soft delete) - Hard delete만 구현

## System Architecture Alignment

**Architecture Components:**
- **User Model (Prisma)**: id, email, name, passwordHash, profession, subscriptionTier, trialEndsAt, createdAt, lastLoginAt
- **NextAuth.js v5**: Credentials Provider, JWT Strategy
- **API Routes**: /api/auth/signup, /api/auth/signin, /api/auth/signout, /api/auth/reset-password, /api/users/me (PATCH, DELETE)
- **Database**: PostgreSQL (Supabase), Prisma ORM

**Security Constraints:**
- bcrypt 해싱 (cost: 12)
- JWT 토큰 24시간 만료
- Secure HTTP-only 쿠키
- HTTPS 전용

**Performance Targets:**
- 회원가입 응답: < 1초
- 로그인 응답: < 500ms
- API 응답: < 500ms (NFR3)

---

## Detailed Design

### Services and Modules

| 서비스/모듈 | 책임 | 입력 | 출력 | 소유자 |
|-----------|-----|------|------|-------|
| AuthService | 인증 로직 (회원가입, 로그인, 비밀번호 검증) | 이메일, 비밀번호 | JWT 토큰, User 객체 | Backend |
| UserService | 사용자 CRUD 작업 | User ID, 업데이트 데이터 | User 객체 | Backend |
| PasswordResetService | 비밀번호 재설정 토큰 생성 및 검증 | 이메일, 재설정 토큰 | 성공/실패 | Backend |
| EmailService | 비밀번호 재설정 이메일 발송 | 이메일, 재설정 링크 | 전송 성공/실패 | Backend |
| NextAuth Provider | 세션 관리, JWT 발급 | Credentials | Session 객체 | NextAuth.js |

### Data Models and Contracts

**Prisma Schema (User):**

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  passwordHash  String
  profession    String?  // 직종 (벤치마킹용)

  subscriptionTier  SubscriptionTier @default(FREE_TRIAL)
  subscriptionStatus String @default("active")
  trialEndsAt   DateTime?
  paidAt        DateTime?

  createdAt     DateTime @default(now())
  lastLoginAt   DateTime?

  // Relations
  apiKeys       ApiKey[]
  tokenUsages   TokenUsage[]
  teamMemberships TeamMember[]
  ownedTeams    Team[]

  @@index([email])
}

enum SubscriptionTier {
  FREE_TRIAL
  LIFETIME
  PREMIUM
  ENTERPRISE
}
```

**PasswordResetToken (임시 저장 - DB 또는 Redis):**

```typescript
interface PasswordResetToken {
  userId: string;
  token: string; // 랜덤 생성 (crypto.randomBytes)
  expiresAt: Date; // 1시간 후
  createdAt: Date;
}
```

**API Contracts:**

**POST /api/auth/signup**
```typescript
// Request
{
  email: string;      // 유효한 이메일 형식
  password: string;   // 최소 8자, 영문+숫자
  name?: string;
}

// Response (200)
{
  user: {
    id: string;
    email: string;
    name: string | null;
    subscriptionTier: "FREE_TRIAL";
    trialEndsAt: Date;
  };
  token: string; // JWT
}

// Errors
400: "Invalid email format"
400: "Password must be at least 8 characters with letters and numbers"
409: "Email already exists"
```

**POST /api/auth/signin**
```typescript
// Request
{
  email: string;
  password: string;
}

// Response (200)
{
  user: {
    id: string;
    email: string;
    name: string | null;
  };
  token: string;
}

// Errors
401: "Invalid email or password"
```

**POST /api/auth/reset-password**
```typescript
// Step 1: Request reset
// POST /api/auth/reset-password/request
{
  email: string;
}
// Response: 200 (항상 성공 - 보안상 이메일 존재 여부 노출 안 함)

// Step 2: Verify token and set new password
// POST /api/auth/reset-password/confirm
{
  token: string;
  newPassword: string;
}
// Response: 200 or 400 "Invalid or expired token"
```

**PATCH /api/users/me**
```typescript
// Request
{
  name?: string;
  profession?: string; // "개발자" | "작가" | "마케터" | "디자이너" | "PM" | "기타"
}

// Response (200)
{
  user: User;
}
```

**DELETE /api/users/me**
```typescript
// Response (200)
{
  message: "Account deleted successfully"
}
// Side effect: CASCADE 삭제 (apiKeys, tokenUsages, teamMemberships)
```

### APIs and Interfaces

**NextAuth.js Configuration:**

```typescript
// /app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email }
        });

        if (!user || !user.passwordHash) {
          throw new Error("Invalid credentials");
        }

        const isValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );

        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        // Update lastLoginAt
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() }
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      }
    })
  ],
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours
  },
  cookies: {
    sessionToken: {
      name: "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production"
      }
    }
  },
  pages: {
    signIn: "/login",
    signOut: "/",
    error: "/login",
  }
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
```

**회원가입 API:**

```typescript
// /app/api/auth/signup/route.ts
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
  const { email, password, name } = await req.json();

  // Validation
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { error: "Invalid email format" },
      { status: 400 }
    );
  }

  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return Response.json(
      { error: "Password must be at least 8 characters with letters and numbers" },
      { status: 400 }
    );
  }

  // Check existing user
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return Response.json(
      { error: "Email already exists" },
      { status: 409 }
    );
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user with FREE_TRIAL
  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      subscriptionTier: "FREE_TRIAL",
      trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
    }
  });

  // Auto-login after signup (generate JWT via NextAuth)
  // ... (NextAuth signIn 호출)

  return Response.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      subscriptionTier: user.subscriptionTier,
      trialEndsAt: user.trialEndsAt,
    }
  });
}
```

### Workflows and Sequencing

**1. 회원가입 플로우:**

```
사용자 → [입력: 이메일, 비밀번호, 이름]
  ↓
Frontend 검증 (이메일 형식, 비밀번호 길이)
  ↓
POST /api/auth/signup
  ↓
Backend 검증 + 중복 체크
  ↓
bcrypt.hash(password, 12)
  ↓
Prisma User.create(subscriptionTier: FREE_TRIAL, trialEndsAt: now + 1day)
  ↓
NextAuth signIn (자동 로그인)
  ↓
Response: User + JWT
  ↓
Frontend: Redirect to Dashboard
```

**2. 로그인 플로우:**

```
사용자 → [입력: 이메일, 비밀번호]
  ↓
Frontend 검증
  ↓
NextAuth signIn("credentials", { email, password })
  ↓
CredentialsProvider.authorize()
  ↓
Prisma User.findUnique({ email })
  ↓
bcrypt.compare(password, passwordHash)
  ↓
Update lastLoginAt
  ↓
Return User
  ↓
NextAuth 생성 JWT (24h)
  ↓
Set Secure HTTP-only Cookie
  ↓
Frontend: Redirect to Dashboard
```

**3. 비밀번호 재설정 플로우:**

```
Step 1: Request Reset
사용자 → [입력: 이메일]
  ↓
POST /api/auth/reset-password/request
  ↓
Prisma User.findUnique({ email })
  ↓
Generate random token (crypto.randomBytes(32))
  ↓
Store token + userId + expiresAt (1h)
  ↓
EmailService.send(email, reset link with token)
  ↓
Response: 200 (항상)

Step 2: Confirm Reset
사용자 → [클릭 이메일 링크 + 입력: 새 비밀번호]
  ↓
POST /api/auth/reset-password/confirm
  ↓
Verify token + expiresAt
  ↓
bcrypt.hash(newPassword, 12)
  ↓
Prisma User.update({ passwordHash })
  ↓
Delete token
  ↓
Response: 200
  ↓
Frontend: Redirect to Login
```

**4. 프로필 수정 플로우:**

```
사용자 → [입력: 이름 or 직종]
  ↓
PATCH /api/users/me (authenticated)
  ↓
getServerSession() → userId
  ↓
Prisma User.update({ name, profession })
  ↓
Response: Updated User
  ↓
Frontend: Optimistic UI update
```

**5. 계정 삭제 플로우:**

```
사용자 → [클릭 "계정 삭제" + 확인 다이얼로그]
  ↓
DELETE /api/users/me (authenticated)
  ↓
getServerSession() → userId
  ↓
Prisma User.delete({ id }) (CASCADE to apiKeys, tokenUsages, teamMemberships)
  ↓
NextAuth signOut()
  ↓
Response: 200
  ↓
Frontend: Redirect to Homepage
```

---

## Non-Functional Requirements

### Performance

**타겟 (PRD NFR1-3):**
- 회원가입 응답: < 1초 (bcrypt 포함)
- 로그인 응답: < 500ms
- 프로필 수정 응답: < 300ms
- 계정 삭제 응답: < 500ms

**최적화 전략:**
- bcrypt cost factor 12 유지 (보안과 성능 균형)
- 데이터베이스 인덱스: User.email (unique)
- Prisma Connection Pooling

### Security

**인증 보안 (PRD NFR7-10):**
- 비밀번호 해싱: bcrypt (cost: 12)
- JWT 토큰 만료: 24시간
- Secure HTTP-only 쿠키 (XSS 방지)
- CSRF 토큰: NextAuth.js 내장

**데이터 보호 (PRD NFR11-13):**
- HTTPS 전용 (production)
- 비밀번호 평문 절대 저장 금지
- 재설정 토큰 1시간 만료

**입력 검증:**
- 이메일: 정규식 `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- 비밀번호: 최소 8자, 영문 + 숫자 조합
- SQL Injection 방어: Prisma Parameterized Queries

**GDPR 준수 (PRD NFR17):**
- 계정 삭제 시 모든 관련 데이터 CASCADE 삭제
- 삭제 확인 이메일 (선택적)

### Reliability/Availability

**가용성 (PRD NFR35):**
- 목표: 99.5% uptime
- NextAuth.js 세션 복구 지원

**에러 처리 (PRD NFR39-40):**
- 모든 API 에러 로깅 (Sentry)
- 사용자 친화적 에러 메시지:
  - "이메일 또는 비밀번호가 올바르지 않습니다" (401)
  - "이미 사용 중인 이메일입니다" (409)
  - "비밀번호는 최소 8자 이상이어야 합니다" (400)

**데이터 무결성:**
- User.email UNIQUE 제약
- Transactional operations (Prisma)

### Observability

**로깅:**
- 회원가입 성공/실패 (이메일 제외 - 개인정보)
- 로그인 성공/실패 (IP, timestamp)
- 비밀번호 재설정 요청 (보안 감사)
- 계정 삭제 (GDPR 감사)

**메트릭:**
- 회원가입 전환율 (signup/visit)
- 로그인 성공률
- 비밀번호 재설정 요청 빈도
- 계정 삭제 빈도

**에러 추적:**
- Sentry integration
- 401, 409, 500 에러 알림

---

## Dependencies and Integrations

**핵심 Dependencies (package.json):**

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "next-auth": "^5.0.0-beta",
    "react": "^18.0.0",
    "@prisma/client": "^5.0.0",
    "bcrypt": "^5.1.0",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/bcrypt": "^5.0.0",
    "prisma": "^5.0.0",
    "typescript": "^5.0.0"
  }
}
```

**외부 서비스:**
- **EmailService**: Resend 또는 SendGrid (비밀번호 재설정 이메일)
  - Configuration: API 키 환경변수
  - Fallback: 로그 출력 (development)

**데이터베이스:**
- PostgreSQL 14+ (Supabase)
- Prisma ORM 5+

**환경 변수:**
```
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=...
NEXTAUTH_URL=https://lifetoken.com
EMAIL_SERVICE_API_KEY=...
```

---

## Acceptance Criteria (Authoritative)

**AC1 (FR1): 이메일 회원가입**
1. 사용자가 유효한 이메일, 8자 이상 비밀번호(영문+숫자)를 입력하면 계정이 생성된다
2. 중복 이메일 입력 시 "이미 사용 중인 이메일입니다" 오류 표시
3. 비밀번호는 bcrypt cost 12로 해싱되어 저장된다
4. 회원가입 완료 시 자동 로그인되어 대시보드로 리다이렉트
5. subscriptionTier는 FREE_TRIAL, trialEndsAt은 현재시간 + 1일로 설정

**AC2 (FR2): 이메일 로그인**
1. 등록된 이메일/비밀번호 입력 시 로그인 성공
2. 잘못된 이메일/비밀번호 입력 시 "이메일 또는 비밀번호가 올바르지 않습니다" 표시
3. 로그인 성공 시 JWT 토큰 발급 (24시간 만료)
4. lastLoginAt이 현재 시간으로 업데이트
5. 대시보드로 리다이렉트

**AC3 (FR3): 비밀번호 재설정**
1. 이메일 입력 시 재설정 링크 이메일 전송 (이메일이 존재하든 안 하든 성공 응답)
2. 재설정 링크는 1시간 후 만료
3. 유효한 토큰으로 새 비밀번호 설정 시 비밀번호 업데이트
4. 만료/무효 토큰 사용 시 "유효하지 않거나 만료된 링크입니다" 표시
5. 비밀번호 변경 후 로그인 화면으로 리다이렉트

**AC4 (FR4): 프로필 수정**
1. 프로필 화면에서 이름, 직종 수정 가능
2. 직종 드롭다운: 개발자, 작가, 마케터, 디자이너, PM, 기타
3. 저장 버튼 클릭 시 DB 업데이트 (PATCH /api/users/me)
4. 성공 시 "저장되었습니다" 토스트 알림
5. Optimistic UI 업데이트 (즉시 반영)

**AC5 (FR5): 계정 삭제**
1. 계정 설정에 "계정 삭제" 버튼 표시
2. 클릭 시 "정말 삭제하시겠습니까?" 확인 다이얼로그
3. 확인 시 User 및 관련 데이터 CASCADE 삭제 (apiKeys, tokenUsages, teamMemberships)
4. 삭제 후 자동 로그아웃
5. 홈페이지로 리다이렉트

**AC6 (FR6): 로그아웃**
1. 로그아웃 버튼 클릭 시 NextAuth signOut 호출
2. JWT 토큰 무효화
3. 세션 쿠키 삭제
4. 로그인 화면으로 리다이렉트

---

## Traceability Mapping

| AC | Spec Section | Component/API | Test Idea |
|----|-------------|---------------|-----------|
| AC1 | Detailed Design → APIs → POST /api/auth/signup | AuthService, Prisma User.create | Unit: bcrypt.hash, Integration: 회원가입 E2E, Negative: 중복 이메일 |
| AC2 | Detailed Design → APIs → NextAuth authorize | NextAuth Provider, AuthService | Unit: bcrypt.compare, Integration: 로그인 E2E, Negative: 잘못된 비밀번호 |
| AC3 | Detailed Design → Workflows → 비밀번호 재설정 | PasswordResetService, EmailService | Integration: 토큰 생성/검증, E2E: 이메일 수신, Negative: 만료된 토큰 |
| AC4 | Detailed Design → APIs → PATCH /api/users/me | UserService, Prisma User.update | Integration: 프로필 수정 E2E, Unit: 입력 검증 |
| AC5 | Detailed Design → APIs → DELETE /api/users/me | UserService, Prisma User.delete | Integration: CASCADE 삭제 확인, E2E: 로그아웃 및 리다이렉트 |
| AC6 | Detailed Design → NextAuth signOut | NextAuth Provider | E2E: 세션 쿠키 삭제 확인 |

---

## Risks, Assumptions, Open Questions

**Risks:**

1. **Risk: 이메일 서비스 장애**
   - 영향: 비밀번호 재설정 불가 (FR3)
   - 완화: Resend 99.9% SLA, Fallback to SendGrid 준비
   - 비상: 임시로 관리자 수동 재설정 지원

2. **Risk: bcrypt 성능 저하 (대량 회원가입)**
   - 영향: 회원가입 응답 시간 > 1초
   - 완화: cost factor 12 유지, 수평 확장 (Vercel Serverless)
   - 모니터링: 회원가입 응답 시간 p95 메트릭

3. **Risk: JWT 토큰 탈취 (XSS)**
   - 영향: 계정 접근 권한 침해
   - 완화: HTTP-only 쿠키, CSP 헤더, HTTPS 전용
   - 추가: NextAuth.js 내장 CSRF 방어

**Assumptions:**

1. **Assumption: 이메일 인증 불필요 (MVP)**
   - 근거: 빠른 사용자 온보딩 우선
   - 검증: Phase 1 사용자 피드백으로 결정

2. **Assumption: 단일 디바이스 세션 (Multi-device 미지원)**
   - 근거: JWT 기반 세션, 복잡도 증가 방지
   - Phase 2: 세션 관리 테이블 추가 고려

**Open Questions:**

1. **Question: 비밀번호 재설정 이메일 템플릿 디자인?**
   - 담당: PM + UX Designer
   - 기한: Sprint 1 Week 1

2. **Question: 계정 삭제 시 soft delete vs hard delete?**
   - 현재: Hard delete (GDPR 준수)
   - 검토: 30일 유예 기간 추가? (Phase 2)

3. **Question: 프로필 사진 업로드 지원?**
   - 현재: Out of Scope (MVP)
   - Phase 2: S3 + Image Optimization

---

## Test Strategy Summary

**Test Levels:**

1. **Unit Tests (Vitest)**
   - bcrypt.hash, bcrypt.compare 검증
   - 이메일 형식 검증 함수
   - 비밀번호 강도 검증 함수
   - 커버리지 목표: 80%

2. **Integration Tests (Playwright)**
   - POST /api/auth/signup (성공, 중복 이메일, 유효성 검증)
   - NextAuth authorize (성공, 실패)
   - PATCH /api/users/me (프로필 수정)
   - DELETE /api/users/me (CASCADE 확인)
   - 비밀번호 재설정 플로우 (토큰 생성, 검증, 만료)

3. **E2E Tests (Playwright)**
   - 회원가입 → 자동 로그인 → 대시보드
   - 로그인 → lastLoginAt 업데이트 확인
   - 비밀번호 재설정 전체 플로우 (이메일 수신 mock)
   - 프로필 수정 → Optimistic UI
   - 계정 삭제 → 로그아웃 → 리다이렉트

**Edge Cases:**

- 동시 회원가입 (같은 이메일) → 409 Conflict
- 로그인 중 비밀번호 변경 → 기존 세션 유지/무효화?
- 비밀번호 재설정 토큰 재사용 방지
- 매우 긴 이메일/이름 입력 (DB 제약)

**Security Tests:**

- SQL Injection 시도 (Prisma 방어 확인)
- XSS 시도 (입력 sanitization)
- CSRF 토큰 검증
- 비밀번호 평문 노출 여부 (로그, 응답 body)

**Performance Tests:**

- 100 concurrent 회원가입 → 응답 시간 < 1초 유지
- 1000 concurrent 로그인 → p95 < 500ms

---

**Tech Spec Status:** Ready for Story Drafting
**Next Step:** create-story workflow to draft Story 1-1 (이메일 회원가입)
