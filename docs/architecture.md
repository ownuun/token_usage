# LifeToken - 시스템 아키텍처

**작성자:** BMad
**날짜:** 2025-11-25
**버전:** 1.1
**상태:** Updated - Tech Stack Versions

---

## 1. 아키텍처 개요

### 1.1 시스템 목표

LifeToken은 **평생 AI 토큰 사용량 추적 플랫폼**으로, 다음을 달성해야 합니다:

- **확장성**: 10,000명 사용자까지 확장 가능 (6개월 목표)
- **신뢰성**: 99.5% 가동률, 데이터 무손실
- **보안**: API 키 암호화, GDPR 준수
- **성능**: 대시보드 2초 이내 로드, API 응답 500ms 이하
- **유지보수성**: 명확한 구조, 높은 테스트 커버리지

### 1.2 기술 스택 (PRD 기반)

**Frontend:**
- Next.js 14.2.33 (App Router)
- React 18.3.1
- TypeScript 5.9.3
- Tailwind CSS 4.1.17

**Backend:**
- Next.js API Routes (서버리스 함수)
- Node.js 18+

**Database:**
- PostgreSQL (관계형 데이터)
- Prisma ORM 6.19.0

**Authentication:**
- NextAuth.js v4.24.13 (Credentials Provider)

**Payment:**
- Stripe 20.0.0 (구독 관리)

**Email:**
- Resend (트랜잭션 이메일)

**External APIs:**
- OpenAI API
- Anthropic API

**Deployment:**
- Vercel (Frontend + API)
- Supabase 또는 Railway (PostgreSQL)

**Monitoring:**
- Vercel Analytics
- Sentry (에러 추적)

---

## 2. 시스템 아키텍처

### 2.1 전체 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                        사용자 (Browser)                       │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Next.js 14 App (Vercel)                    │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  Frontend (RSC)  │  │   API Routes     │                │
│  │  - App Router    │  │  - /api/auth/*   │                │
│  │  - React Server  │  │  - /api/users/*  │                │
│  │  - Client Comp.  │  │  - /api/tokens/* │                │
│  └──────────────────┘  │  - /api/teams/*  │                │
│                        │  - /api/sync/*   │                │
│                        └────────┬─────────┘                │
└─────────────────────────────────┼──────────────────────────┘
                                  │
                 ┌────────────────┼────────────────┐
                 │                │                │
                 ▼                ▼                ▼
        ┌────────────────┐ ┌──────────┐  ┌──────────────┐
        │   PostgreSQL   │ │  Stripe  │  │ External APIs│
        │   (Supabase)   │ │   API    │  │ - OpenAI    │
        │                │ │          │  │ - Anthropic │
        │ - Users        │ └──────────┘  └──────────────┘
        │ - Tokens                              ▲
        │ - Teams                               │
        │ - API Keys (암호화)        Daily Sync │
        └────────────────┘                      │
                                    ┌───────────┴───────────┐
                                    │  Vercel Cron Jobs     │
                                    │  (Daily Token Sync)   │
                                    └───────────────────────┘
```

### 2.2 계층 구조

**Presentation Layer (프론트엔드)**
- Next.js App Router (서버 컴포넌트 + 클라이언트 컴포넌트)
- Tailwind CSS 스타일링
- React Query (데이터 페칭 및 캐싱)

**Application Layer (비즈니스 로직)**
- API Routes (Next.js)
- Service Layer (토큰 집계, 벤치마킹 계산, 팀 통계)
- Authentication Middleware

**Data Layer (데이터 관리)**
- Prisma ORM
- PostgreSQL Database
- Redis (선택적 - 벤치마킹 캐시용)

**Integration Layer (외부 연동)**
- OpenAI API Client
- Anthropic API Client
- Stripe SDK

---

## 3. 데이터 모델

### 3.1 핵심 엔티티

```prisma
// User - 사용자 계정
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
  apiRequests   ApiRequest[]
  tokenUsages   TokenUsage[]
  teamMemberships TeamMember[]
  ownedTeams    Team[]
}

// ApiKey - 암호화된 API 키 저장
model ApiKey {
  id            String   @id @default(cuid())
  userId        String
  provider      Provider // CLAUDE | OPENAI | GEMINI
  encryptedKey  String   // AES-256 암호화
  nickname      String?
  isActive      Boolean  @default(true)
  lastSyncedAt  DateTime?

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

// ApiRequest - 개별 AI 요청 상세 기록 (핵심 테이블)
model ApiRequest {
  id              String   @id @default(cuid())
  userId          String
  provider        Provider
  model           String   // gpt-4, claude-3.5-sonnet, gemini-pro 등

  // 토큰 정보
  promptTokens    Int
  completionTokens Int
  totalTokens     Int
  estimatedCost   Decimal  @db.Decimal(10, 6)

  // 프롬프트/응답 내용 (암호화 저장)
  prompt          String   @db.Text
  response        String   @db.Text

  // 메타데이터
  projectTag      String?  // 프로젝트명
  customTags      String[] // 커스텀 태그 배열
  source          String?  // "sdk", "claude-code", "manual"
  sessionId       String?  // Claude Code 세션 ID

  timestamp       DateTime @default(now())

  user            User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, timestamp])
  @@index([userId, projectTag])
  @@index([userId, provider])
  @@index([timestamp])
}

// TokenUsage - 일별 토큰 사용량 집계 (대시보드용 빠른 조회)
model TokenUsage {
  id            String   @id @default(cuid())
  userId        String
  provider      Provider
  model         String   // gpt-4, claude-3-opus 등

  date          DateTime @db.Date
  inputTokens   BigInt   @default(0)
  outputTokens  BigInt   @default(0)
  totalTokens   BigInt   @default(0)
  estimatedCost Decimal  @db.Decimal(10, 6)

  createdAt     DateTime @default(now())

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, provider, model, date])
  @@index([userId, date])
  @@index([date]) // 벤치마킹 쿼리용
}

// Team - 팀 워크스페이스
model Team {
  id            String   @id @default(cuid())
  name          String
  ownerId       String

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  owner         User     @relation(fields: [ownerId], references: [id])
  members       TeamMember[]

  @@index([ownerId])
}

// TeamMember - 팀 멤버십
model TeamMember {
  id            String   @id @default(cuid())
  teamId        String
  userId        String
  role          TeamRole @default(MEMBER)

  joinedAt      DateTime @default(now())

  team          Team     @relation(fields: [teamId], references: [id], onDelete: Cascade)
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([teamId, userId])
  @@index([userId])
}

// Benchmarking - 직종별 벤치마킹 통계 (집계 테이블)
model BenchmarkStat {
  id            String   @id @default(cuid())
  profession    String
  period        String   // YYYY-MM 형식

  userCount     Int
  avgTotalTokens BigInt
  medianTotalTokens BigInt
  p90TotalTokens BigInt

  updatedAt     DateTime @updatedAt

  @@unique([profession, period])
  @@index([profession])
}

enum Provider {
  CLAUDE      // Anthropic API
  OPENAI      // OpenAI API (GPT, o1)
  GEMINI      // Google AI API
}

enum SubscriptionTier {
  FREE_TRIAL
  LIFETIME
  PREMIUM
  ENTERPRISE
}

enum TeamRole {
  OWNER
  MEMBER
}
```

### 3.2 데이터 관계

- **User 1:N ApiKey** - 한 사용자가 여러 AI 서비스 API 키 등록 가능
- **User 1:N ApiRequest** - 한 사용자의 모든 AI 요청 상세 기록 (핵심)
- **User 1:N TokenUsage** - 한 사용자의 일별 토큰 사용 집계 (대시보드 최적화용)
- **User 1:N TeamMember** - 한 사용자가 여러 팀에 소속 가능
- **Team 1:1 User (owner)** - 팀 오너
- **Team 1:N TeamMember** - 팀에 여러 멤버

### 3.3 데이터 저장 전략

**이중 저장 구조:**

1. **ApiRequest (상세 기록)**
   - 모든 AI 요청의 프롬프트/응답 전체 저장
   - 검색, 필터링, 상세 조회용
   - 프롬프트/응답 내용은 암호화 저장
   - 인덱스: userId + timestamp, userId + projectTag

2. **TokenUsage (집계 데이터)**
   - 일별로 집계된 토큰 사용량
   - 대시보드 빠른 조회용
   - 벤치마킹 통계 계산용
   - 인덱스: userId + date, date

**이유:**
- ApiRequest: 사용자가 과거 대화 검색할 때 빠른 조회
- TokenUsage: 대시보드 그래프 렌더링 시 빠른 집계
- 두 테이블 모두 필요한 이유: 성능 최적화 (대시보드는 집계만, 검색은 상세 데이터)

---

## 4. API 설계

### 4.1 API 엔드포인트 구조

```
/api/auth/*              - NextAuth.js 인증
  POST   /api/auth/signup
  POST   /api/auth/signin
  POST   /api/auth/signout
  POST   /api/auth/reset-password

/api/users/*             - 사용자 관리
  GET    /api/users/me
  PATCH  /api/users/me
  DELETE /api/users/me

/api/subscription/*      - 구독 관리
  GET    /api/subscription/status
  POST   /api/subscription/checkout  (Stripe)
  POST   /api/subscription/webhook   (Stripe webhook)

/api/api-keys/*          - API 키 관리
  GET    /api/api-keys
  POST   /api/api-keys
  PATCH  /api/api-keys/:id
  DELETE /api/api-keys/:id
  POST   /api/api-keys/:id/verify

/api/requests/*          - AI 요청 상세 기록 (핵심)
  POST   /api/requests               (새 요청 기록)
  GET    /api/requests               (요청 내역 조회, 페이지네이션)
  GET    /api/requests/:id           (특정 요청 상세)
  GET    /api/requests/search        (프롬프트 검색)
  GET    /api/requests/timeline      (타임라인 뷰)
  GET    /api/requests/by-project    (프로젝트별 그룹화)

/api/tokens/*            - 토큰 사용량 집계
  GET    /api/tokens/usage           (시간 범위 쿼리)
  GET    /api/tokens/stats           (집계 통계)
  POST   /api/tokens/sync            (수동 동기화 - 구버전 API용)
  GET    /api/tokens/export          (CSV/JSON 내보내기)

/api/teams/*             - 팀 관리
  GET    /api/teams
  POST   /api/teams
  GET    /api/teams/:id
  PATCH  /api/teams/:id
  DELETE /api/teams/:id
  POST   /api/teams/:id/invite
  DELETE /api/teams/:id/members/:userId
  GET    /api/teams/:id/usage        (팀 사용량)
  GET    /api/teams/:id/stats        (팀 통계)

/api/benchmarking/*      - 벤치마킹
  GET    /api/benchmarking/stats     (직종별 통계)
  GET    /api/benchmarking/rank      (내 순위)

/api/cron/*              - Cron 작업 (Vercel Cron)
  POST   /api/cron/daily-sync        (일일 토큰 동기화)
  POST   /api/cron/update-benchmarks (벤치마킹 통계 업데이트)
```

### 4.2 인증 및 권한

**인증 방식:**
- NextAuth.js Credentials Provider
- JWT 토큰 (24시간 만료)
- Secure HTTP-only 쿠키

**권한 검증:**
```typescript
// Middleware: API Routes에서 사용
export async function requireAuth(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new UnauthorizedError();
  }
  return session.user;
}

// Team 권한 검증
export async function requireTeamAccess(userId: string, teamId: string) {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } }
  });
  if (!membership) {
    throw new ForbiddenError();
  }
  return membership;
}
```

---

## 5. 핵심 기능 구현

### 5.1 실시간 요청 추적 시스템 (핵심)

**LifeToken SDK 래퍼:**

```typescript
// @lifetoken/sdk
import { Anthropic } from '@anthropic-ai/sdk';
import { OpenAI } from 'openai';

export class LifeTokenClient {
  private client: Anthropic | OpenAI;
  private trackingKey: string;
  private provider: 'claude' | 'openai' | 'gemini';

  constructor(config: {
    apiKey: string;
    provider: 'claude' | 'openai' | 'gemini';
    trackingKey: string; // LifeToken 사용자 추적 키
    projectTag?: string;
  }) {
    this.trackingKey = config.trackingKey;
    this.provider = config.provider;

    // 원본 클라이언트 초기화
    if (config.provider === 'claude') {
      this.client = new Anthropic({ apiKey: config.apiKey });
    } else if (config.provider === 'openai') {
      this.client = new OpenAI({ apiKey: config.apiKey });
    }
  }

  async messages.create(params: MessageCreateParams) {
    const startTime = Date.now();

    // 원본 API 호출
    const response = await this.client.messages.create(params);

    // LifeToken 서버에 기록 전송 (비동기, non-blocking)
    this.trackRequest({
      provider: this.provider,
      model: params.model,
      prompt: this.extractPrompt(params.messages),
      response: response.content[0].text,
      promptTokens: response.usage.input_tokens,
      completionTokens: response.usage.output_tokens,
      totalTokens: response.usage.input_tokens + response.usage.output_tokens,
      projectTag: this.config.projectTag,
      timestamp: new Date(startTime)
    }).catch(err => console.error('LifeToken tracking failed:', err));

    // 원본 응답 반환
    return response;
  }

  private async trackRequest(data: RequestData) {
    await fetch('https://api.lifetoken.app/api/requests', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.trackingKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  }
}
```

**Claude Code 플러그인:**

```typescript
// claude-code-lifetoken-plugin
export class ClaudeCodePlugin {
  private trackingKey: string;

  // Claude Code hook: 모든 요청 후 자동 실행
  async onRequestComplete(context: RequestContext) {
    const { request, response, usage, projectPath } = context;

    // 프로젝트명 추출
    const projectTag = path.basename(projectPath);

    // LifeToken에 기록
    await this.trackRequest({
      provider: 'claude',
      model: request.model,
      prompt: request.messages.map(m => m.content).join('\n'),
      response: response.content,
      promptTokens: usage.input_tokens,
      completionTokens: usage.output_tokens,
      totalTokens: usage.input_tokens + usage.output_tokens,
      projectTag,
      source: 'claude-code',
      sessionId: context.sessionId,
      timestamp: new Date()
    });
  }
}
```

**API 엔드포인트 구현:**

```typescript
// /api/requests/route.ts
export async function POST(req: Request) {
  const session = await getServerSession();
  const data = await req.json();

  // 프롬프트/응답 암호화
  const encryptedPrompt = await encrypt(data.prompt);
  const encryptedResponse = await encrypt(data.response);

  // DB에 저장
  const apiRequest = await prisma.apiRequest.create({
    data: {
      userId: session.user.id,
      provider: data.provider.toUpperCase(),
      model: data.model,
      promptTokens: data.promptTokens,
      completionTokens: data.completionTokens,
      totalTokens: data.totalTokens,
      estimatedCost: calculateCost(data),
      prompt: encryptedPrompt,
      response: encryptedResponse,
      projectTag: data.projectTag,
      customTags: data.customTags || [],
      source: data.source || 'sdk',
      sessionId: data.sessionId,
      timestamp: new Date(data.timestamp)
    }
  });

  // TokenUsage 집계 테이블도 업데이트 (비동기)
  updateDailyUsage(session.user.id, data).catch(console.error);

  return Response.json({ success: true, id: apiRequest.id });
}
```

### 5.2 토큰 동기화 시스템 (레거시 API용)

**일일 자동 동기화 (Vercel Cron):**

```typescript
// /api/cron/daily-sync
export async function POST(req: Request) {
  // Vercel Cron Secret 검증
  if (req.headers.get('Authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  // 활성 사용자 API 키 가져오기
  const apiKeys = await prisma.apiKey.findMany({
    where: { isActive: true },
    include: { user: true }
  });

  for (const apiKey of apiKeys) {
    try {
      await syncTokenUsage(apiKey);
    } catch (error) {
      // 실패 로깅, 계속 진행
      console.error(`Sync failed for user ${apiKey.userId}:`, error);
    }
  }

  return new Response('OK');
}

async function syncTokenUsage(apiKey: ApiKey) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  let usage;
  if (apiKey.provider === 'OPENAI') {
    usage = await fetchOpenAIUsage(apiKey.encryptedKey, yesterday);
  } else if (apiKey.provider === 'ANTHROPIC') {
    usage = await fetchAnthropicUsage(apiKey.encryptedKey, yesterday);
  }

  // Upsert token usage
  await prisma.tokenUsage.upsert({
    where: {
      userId_provider_model_date: {
        userId: apiKey.userId,
        provider: apiKey.provider,
        model: usage.model,
        date: yesterday
      }
    },
    update: {
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
      estimatedCost: usage.cost
    },
    create: {
      userId: apiKey.userId,
      provider: apiKey.provider,
      model: usage.model,
      date: yesterday,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
      estimatedCost: usage.cost
    }
  });

  await prisma.apiKey.update({
    where: { id: apiKey.id },
    data: { lastSyncedAt: new Date() }
  });
}
```

**수동 동기화:**
- 사용자가 버튼 클릭 시 즉시 실행
- Rate limiting: 사용자당 분당 1회

### 5.2 벤치마킹 시스템

**통계 계산 (일일 Cron):**

```typescript
// /api/cron/update-benchmarks
export async function POST(req: Request) {
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  // 모든 직종별 통계 계산
  const professions = await prisma.user.findMany({
    where: { profession: { not: null } },
    select: { profession: true },
    distinct: ['profession']
  });

  for (const { profession } of professions) {
    const users = await prisma.user.findMany({
      where: { profession },
      include: {
        tokenUsages: {
          where: {
            date: {
              gte: new Date(`${currentMonth}-01`),
              lt: new Date(new Date(`${currentMonth}-01`).setMonth(new Date().getMonth() + 1))
            }
          }
        }
      }
    });

    const totals = users.map(user =>
      user.tokenUsages.reduce((sum, usage) => sum + Number(usage.totalTokens), 0)
    ).sort((a, b) => a - b);

    const stats = {
      userCount: users.length,
      avgTotalTokens: totals.reduce((a, b) => a + b, 0) / totals.length,
      medianTotalTokens: totals[Math.floor(totals.length / 2)],
      p90TotalTokens: totals[Math.floor(totals.length * 0.9)]
    };

    await prisma.benchmarkStat.upsert({
      where: { profession_period: { profession, period: currentMonth } },
      update: stats,
      create: { profession, period: currentMonth, ...stats }
    });
  }

  return new Response('OK');
}
```

**사용자 순위 계산:**

```typescript
export async function getUserRank(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tokenUsages: true }
  });

  const myTotal = user.tokenUsages.reduce((sum, u) => sum + Number(u.totalTokens), 0);

  const benchmark = await prisma.benchmarkStat.findFirst({
    where: {
      profession: user.profession,
      period: new Date().toISOString().slice(0, 7)
    }
  });

  const percentile = calculatePercentile(myTotal, benchmark);

  return {
    myTotal,
    avgTotal: benchmark.avgTotalTokens,
    percentile // 상위 X%
  };
}
```

### 5.3 API 키 암호화

**암호화/복호화:**

```typescript
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const SECRET_KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex'); // 32 bytes

export function encryptApiKey(apiKey: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);

  let encrypted = cipher.update(apiKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // iv:authTag:encrypted 형식으로 저장
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decryptApiKey(encryptedData: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedData.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

---

## 6. 보안 설계

### 6.1 보안 요구사항

**데이터 보안:**
- API 키 AES-256-GCM 암호화
- 비밀번호 bcrypt 해싱 (cost factor: 12)
- HTTPS 전용 통신 (TLS 1.3)
- Secure HTTP-only 쿠키

**인증 보안:**
- JWT 토큰 24시간 만료
- CSRF 토큰 (NextAuth.js 내장)
- Rate limiting (API 호출 제한)

**데이터베이스 보안:**
- PostgreSQL SSL 연결
- 최소 권한 원칙 (DB 사용자 권한)
- 정기 백업 (일일)

**GDPR 준수:**
- 데이터 삭제 요청 처리 (30일 이내)
- 데이터 내보내기 기능
- 개인정보 처리방침

### 6.2 보안 헤더

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on'
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload'
  },
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  },
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
  }
];
```

---

## 7. 성능 최적화

### 7.1 프론트엔드 최적화

**React Server Components:**
- 대시보드 초기 데이터 서버에서 페칭
- 클라이언트 JavaScript 번들 최소화

**데이터 캐싱:**
- React Query로 클라이언트 캐싱
- SWR 전략 (stale-while-revalidate)

**이미지 최적화:**
- Next.js Image 컴포넌트
- WebP 형식
- Lazy loading

**코드 스플리팅:**
- Route-based splitting (자동)
- Dynamic imports for modals

### 7.2 백엔드 최적화

**데이터베이스 최적화:**
- 인덱스 최적화 (userId, date, profession)
- Connection pooling (Prisma)
- 쿼리 최적화 (N+1 문제 방지)

**API 응답 최적화:**
- Gzip 압축
- 페이지네이션 (limit/offset)
- 필드 선택 (GraphQL 스타일)

**벤치마킹 캐싱:**
- Redis 캐싱 (선택적)
- TTL: 1시간
- 일일 Cron으로 갱신

---

## 8. 배포 및 운영

### 8.1 배포 전략

**환경:**
- Development: Local
- Staging: Vercel Preview
- Production: Vercel Production

**CI/CD:**
- GitHub Actions
- Vercel 자동 배포
- Preview deployments for PRs

**환경 변수:**
```
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=...
NEXTAUTH_URL=https://lifetoken.com
ENCRYPTION_KEY=...
OPENAI_API_KEY=... (for sync)
ANTHROPIC_API_KEY=... (for sync)
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
CRON_SECRET=...
```

### 8.2 모니터링

**애플리케이션 모니터링:**
- Vercel Analytics (성능)
- Sentry (에러 추적)
- Custom logs (Winston)

**데이터베이스 모니터링:**
- Supabase Dashboard
- Query performance
- Connection pool status

**알림:**
- Sentry 알림 (critical errors)
- Cron job 실패 알림
- Stripe webhook 실패 알림

### 8.3 백업 및 복구

**데이터 백업:**
- 일일 자동 백업 (Supabase)
- 30일 보관
- 주간 전체 백업

**재해 복구:**
- RTO (Recovery Time Objective): 4시간
- RPO (Recovery Point Objective): 24시간
- 복구 절차 문서화

---

## 9. 확장성 고려사항

### 9.1 수평 확장

**Vercel Serverless:**
- 자동 스케일링
- Cold start 최적화
- Edge functions (선택적)

**데이터베이스:**
- PostgreSQL Read Replicas (필요시)
- Connection pooling
- 샤딩 전략 (향후 10만+ 사용자)

### 9.2 성능 목표

**현재 (MVP):**
- 동시 사용자: 1,000명
- 총 사용자: 10,000명
- 응답 시간: <500ms (p95)
- 대시보드 로드: <2초

**6개월 후:**
- 동시 사용자: 5,000명
- 총 사용자: 50,000명
- 응답 시간: <500ms (p95)
- 대시보드 로드: <2초

---

## 10. 기술 부채 및 향후 개선

### 10.1 알려진 제약사항

- **실시간 동기화 없음**: 일 1회 배치로 충분 (MVP)
- **벤치마킹 캐싱 미흡**: Redis 도입 고려 (Phase 2)
- **AI 서비스 제한**: OpenAI, Anthropic만 지원 (Phase 1)

### 10.2 향후 개선 사항

**Phase 2 (3-6개월):**
- Redis 캐싱 레이어 추가
- WebSocket 실시간 동기화
- 추가 AI 서비스 연동 (Google AI, Cohere)

**Phase 3 (6-12개월):**
- GraphQL API 도입
- Microservices 아키텍처 고려
- Event-driven architecture (Kafka/RabbitMQ)

---

## 11. 아키텍처 결정 기록 (ADR)

### ADR-001: Next.js 풀스택 프레임워크 선택

**상태:** 승인됨
**결정:** Next.js 14 App Router를 풀스택 프레임워크로 사용

**근거:**
- SSR + CSR 하이브리드 (최적 성능)
- API Routes로 백엔드 통합 (단순한 아키텍처)
- Vercel 배포 최적화
- React Server Components 지원

**대안:**
- Remix: Next.js보다 성숙도 낮음
- Separate BE (NestJS): 복잡도 증가, MVP에 과함

### ADR-002: PostgreSQL + Prisma 선택

**상태:** 승인됨
**결정:** PostgreSQL을 주 데이터베이스로 사용, Prisma ORM

**근거:**
- 관계형 데이터 모델에 적합
- ACID 보장 (결제, 사용량 데이터 중요)
- Prisma의 타입 안정성
- Supabase 관리형 서비스

**대안:**
- MongoDB: 관계형 쿼리 복잡
- MySQL: PostgreSQL이 JSON 지원 우수

### ADR-003: 서버리스 아키텍처 (Vercel)

**상태:** 승인됨
**결정:** Vercel 서버리스 함수로 배포

**근거:**
- 자동 스케일링
- 사용량 기반 과금 (초기 비용 최소화)
- CI/CD 통합
- 글로벌 CDN

**대안:**
- AWS ECS/EKS: 관리 복잡도 높음
- DigitalOcean App Platform: Vercel보다 기능 적음

### ADR-004: 일일 배치 동기화

**상태:** 승인됨
**결정:** 실시간 동기화 대신 일 1회 Cron 동기화

**근거:**
- MVP에 충분한 주기
- API 비용 절감
- 시스템 단순화

**트레이드오프:**
- 24시간 데이터 지연 허용

**향후:**
- Phase 2에서 실시간 또는 시간당 동기화 고려

---

## 12. 마이그레이션 및 데이터 전략

### 12.1 데이터 마이그레이션

**Prisma Migrate:**
```bash
npx prisma migrate dev --name init
npx prisma migrate deploy  # Production
```

**시드 데이터:**
- 테스트 사용자
- 샘플 토큰 사용량
- 벤치마킹 통계

### 12.2 데이터 보관 정책

- **토큰 사용량**: 영구 보관 (핵심 가치)
- **벤치마킹 통계**: 월별 집계, 2년 보관
- **감사 로그**: 1년 보관
- **에러 로그**: 30일 보관

---

**아키텍처 문서 버전:** 1.1
**다음 리뷰:** PRD 업데이트 시 또는 주요 기술 결정 시
**문의:** BMad

---

## 변경 이력

| 버전 | 날짜 | 변경 내용 |
|------|------|----------|
| 1.0 | 2025-11-21 | 초기 설계 |
| 1.1 | 2025-11-25 | 기술 스택 버전 업데이트 (NextAuth v5 beta→v4 stable, Prisma 6, Tailwind 4, Stripe 20, Resend 추가) |
