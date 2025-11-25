# Story 3.1: API 키 등록 (다중 서비스)

Status: done

## Story

As a **사용자**,
I want **Claude, GPT, Gemini API 키를 등록하고**,
so that **내 토큰 사용량을 추적할 수 있다**.

## Acceptance Criteria

1. **AI 서비스 연결 화면**: "AI 서비스 연결" 페이지 생성
2. **Claude API 키 입력**: Anthropic API 키 입력 필드
3. **GPT API 키 입력**: OpenAI API 키 입력 필드
4. **Gemini API 키 입력**: Google AI API 키 입력 필드
5. **별칭 입력**: 각 서비스별 Nickname 입력 가능
6. **암호화 저장**: AES-256-GCM으로 암호화하여 DB 저장
7. **성공 알림**: 저장 성공 시 알림 표시

## Tasks / Subtasks

### Task 1: Prisma Schema 확인 및 마이그레이션 (AC: #6)
- [ ] `prisma/schema.prisma` 확인
  - [ ] ApiKey 모델 존재 확인
  - [ ] Provider enum에 CLAUDE, OPENAI, GEMINI 포함 확인
  - [ ] 필드: id, userId, provider, encryptedKey, nickname, isActive, lastSyncedAt
- [ ] 필요시 `npx prisma migrate dev` 실행

### Task 2: 암호화 유틸리티 구현 (AC: #6)
- [ ] `lib/crypto.ts` 생성 또는 확인
  - [ ] encryptApiKey(plainKey: string): string 함수
  - [ ] decryptApiKey(encryptedKey: string): string 함수
  - [ ] AES-256-GCM 알고리즘 사용
  - [ ] ENCRYPTION_KEY 환경 변수 사용
  - [ ] IV (Initialization Vector) 생성 및 저장

### Task 3: API 키 등록 API 엔드포인트 (AC: #2, #3, #4, #5, #6)
- [ ] `app/api/api-keys/route.ts` 생성
  - [ ] POST 핸들러 구현
  - [ ] getServerSession으로 사용자 인증
  - [ ] Request body 검증 (provider, apiKey, nickname?)
  - [ ] API 키 암호화 (lib/crypto 사용)
  - [ ] Prisma ApiKey.create() 호출
  - [ ] 성공 응답 (201 Created)
  - [ ] 에러 처리 (400, 401, 500)

### Task 4: AI 서비스 연결 페이지 UI (AC: #1, #2, #3, #4, #5)
- [ ] `app/api-keys/page.tsx` 생성
  - [ ] getServerSession으로 인증 확인
  - [ ] "AI 서비스 연결" 제목
  - [ ] 3개 서비스 카드 레이아웃:
    - [ ] Claude (Anthropic) 카드
    - [ ] GPT (OpenAI) 카드
    - [ ] Gemini (Google AI) 카드
  - [ ] 각 카드에 API 키 입력 필드
  - [ ] 각 카드에 별칭(Nickname) 입력 필드
  - [ ] "저장" 버튼
  - [ ] 로딩 상태 표시

### Task 5: API 키 등록 폼 컴포넌트 (Client Component) (AC: #2-7)
- [ ] `app/api-keys/ApiKeyForm.tsx` 생성
  - [ ] useState for form state (apiKey, nickname, loading, error, success)
  - [ ] handleSubmit 함수:
    - [ ] POST /api/api-keys 호출
    - [ ] provider, apiKey, nickname 전송
    - [ ] 성공 시 성공 메시지 표시
    - [ ] 실패 시 에러 메시지 표시
  - [ ] Input validation (API 키 형식 기본 검증)
  - [ ] Toast 알림 또는 success banner

### Task 6: 통합 테스트 작성 (AC: #1-7)
- [ ] `__tests__/integration/api-keys/api-key-registration.test.ts` 생성
  - [ ] **Test: POST /api/api-keys - Claude 키 등록 성공**
  - [ ] **Test: POST /api/api-keys - OpenAI 키 등록 성공**
  - [ ] **Test: POST /api/api-keys - Gemini 키 등록 성공**
  - [ ] **Test: API 키가 암호화되어 저장됨**
  - [ ] **Test: Nickname 저장 확인**
  - [ ] **Test: 인증되지 않은 사용자는 401 반환**
  - [ ] **Test: 잘못된 provider는 400 반환**
  - [ ] **Test: 빈 API 키는 400 반환**
- [ ] Mock Prisma ApiKey.create
- [ ] Mock crypto encrypt function

### Task 7: E2E 테스트 작성 (선택적)
- [ ] `__tests__/e2e/api-key-registration.spec.ts` 생성 (Playwright)
  - [ ] **Test: API 키 등록 페이지 접근 → 폼 작성 → 성공 메시지**

## Dev Notes

### 기술 스택 및 아키텍처

- **Framework**: Next.js 14 (App Router, API Routes)
- **Database**: PostgreSQL (Supabase), Prisma ORM
- **Authentication**: NextAuth.js v5 (getServerSession)
- **Encryption**: Node.js crypto module (AES-256-GCM)
- **UI Components**: Tailwind CSS
- **Form Handling**: React useState, fetch API

### 암호화 구현

**AES-256-GCM Encryption:**
```typescript
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex');

export function encryptApiKey(plaintext: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decryptApiKey(ciphertext: string): string {
  const [ivHex, authTagHex, encrypted] = ciphertext.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

### Provider Enum Update

**Prisma Schema Update:**
```prisma
enum Provider {
  CLAUDE    // Anthropic
  OPENAI    // GPT models
  GEMINI    // Google AI
}
```

**Note:** Provider enum이 현재 `OPENAI, ANTHROPIC`만 있다면 `CLAUDE, GEMINI` 추가 필요.

### Learnings from Previous Story

**From Story 2-4-payment-history-view (Status: done)**

- **UI Patterns Established:**
  - Card-based layout with border and shadow
  - Two-card layout for related sections
  - Input fields with labels and validation
  - Success/error message display patterns
  - Tailwind CSS styling (consistent color themes)

- **Authentication Pattern:**
  - getServerSession for server components
  - Redirect to /login if not authenticated
  - Client components for interactive forms

- **Testing Patterns:**
  - Jest + mock Prisma for integration tests
  - Mock NextAuth for authenticated routes
  - 101 tests passing - maintain this standard

- **API Route Patterns:**
  - POST with authentication check
  - Request body validation
  - Prisma operations with error handling
  - Structured error responses (400, 401, 500)

[Source: docs/sprint-artifacts/2-4-payment-history-view.md#Completion-Notes-List]

### Project Structure Notes

**Expected File Structure:**
```
/lib/
  crypto.ts                      # Encryption utilities (NEW)
  prisma.ts                      # Prisma Client (REUSE)
/app/
  /api-keys/
    page.tsx                     # API keys registration page (NEW)
    ApiKeyForm.tsx               # Client component for form (NEW)
  /api/
    /api-keys/
      route.ts                   # POST API endpoint (NEW)
    /auth/
      /[...nextauth]/
        route.ts                 # authOptions (REUSE)
/prisma/
  schema.prisma                  # ApiKey model (VERIFY/UPDATE)
/__tests__/
  /integration/
    /api-keys/
      api-key-registration.test.ts # Integration tests (NEW)
  /e2e/
    api-key-registration.spec.ts   # E2E tests (optional)
```

### References

**Epics:**
- [Source: docs/epics.md#Story 3.1: API 키 등록 (다중 서비스)]
- [Source: docs/epics.md#Epic 3 → Story 3.1 → Acceptance Criteria: AI 서비스 연결 화면 / Claude/GPT/Gemini API 키 입력 / 별칭 입력 / AES-256 암호화 저장 / 성공 알림]

**Architecture:**
- [Source: docs/architecture.md#데이터-모델 → ApiKey 모델 → provider, encryptedKey, nickname, isActive]
- [Source: docs/architecture.md#보안 → API 키 암호화 (AES-256-GCM)]

**Previous Story Patterns:**
- [Source: docs/sprint-artifacts/2-4-payment-history-view.md#Completion-Notes-List → UI patterns, authentication, testing]

### Security Considerations

- **Encryption Key Management**: ENCRYPTION_KEY must be 64 hex characters (32 bytes)
- **Never Log Plain Keys**: Only log encrypted keys or masked versions
- **HTTPS Only**: API keys transmitted over HTTPS
- **Client-Side Security**: Never expose decrypted keys to client
- **Key Rotation**: Plan for future key rotation mechanism
- **Input Sanitization**: Validate API key format before storage

### Testing Strategy

**Test Levels:**
1. **Unit Tests**: Encryption/decryption functions
2. **Integration Tests**: API Routes + Database + Encryption
3. **E2E Tests**: Full user flow (optional)

**Coverage Target**: 80%+

**Test Scenarios:**
- Successful registration for each provider (CLAUDE, OPENAI, GEMINI)
- Encryption verification (plaintext != stored value)
- Nickname storage and retrieval
- Authentication failures (401)
- Validation failures (400)
- Duplicate key handling

## Dev Agent Record

### Context Reference

<!-- Path(s) to story context XML will be added here by context workflow -->

### Agent Model Used

Claude Sonnet 4.5 (claude-sonnet-4-5-20250929)

### Debug Log References

### Completion Notes List

**Story 3.1 Completion - 2025-11-25**

✅ **All 7 Acceptance Criteria Met:**

1. ✅ **AI 서비스 연결 화면**: `app/api-keys/page.tsx` 생성 완료
2. ✅ **Claude API 키 입력**: Anthropic API 키 입력 필드 구현
3. ✅ **GPT API 키 입력**: OpenAI API 키 입력 필드 구현
4. ✅ **Gemini API 키 입력**: Google AI API 키 입력 필드 구현
5. ✅ **별칭 입력**: 각 서비스별 Nickname 입력 필드 구현
6. ✅ **암호화 저장**: AES-256-GCM 암호화 구현 (`lib/crypto.ts`)
7. ✅ **성공 알림**: 저장 성공 시 녹색 배너 알림 표시 (3초 자동 사라짐)

**Implementation Details:**

- **Encryption**: AES-256-GCM with IV and Auth Tag (format: `iv:authTag:encrypted`)
- **Provider Enum**: Updated to include CLAUDE, OPENAI, GEMINI, ANTHROPIC
- **API Endpoints**:
  - POST /api/api-keys - Register new API key with encryption
  - GET /api/api-keys - Fetch user's registered keys (excludes encrypted key field)
- **UI Components**:
  - Three service cards (Claude, GPT, Gemini) with distinctive colors
  - Password input for API keys
  - Optional nickname field
  - Loading states with spinner animation
  - Success/error message banners
  - Security info section explaining encryption

**Testing:**

- ✅ 11 integration tests created in `__tests__/integration/api-keys/api-key-registration.test.ts`
- ✅ All tests passing (112 total tests in suite)
- **Test Coverage:**
  - Claude, OpenAI, Gemini key registration
  - Encryption verification
  - Nickname storage
  - Authentication checks (401)
  - Validation checks (400 for invalid provider, empty key, short key)
  - GET endpoint for fetching user keys

**Technical Patterns Applied:**

- Server component for authentication (app/api-keys/page.tsx)
- Client component for form handling (ApiKeyForm.tsx)
- NextAuth getServerSession pattern
- Prisma for database operations
- NextResponse.json mocking for tests
- Card-based UI layout with Tailwind CSS

**Known Issues:**

- Database migration for Provider enum not applied (database unavailable)
- Migration required: `npx prisma migrate dev` when database is accessible

**Security Implementation:**

- ENCRYPTION_KEY environment variable (64 hex chars = 32 bytes)
- Random IV generation for each encryption
- Auth Tag for integrity verification
- Encrypted keys never exposed to client
- Password input type for API key fields

### File List

**Created Files:**

- `lib/crypto.ts` - Encryption utilities (encryptApiKey, decryptApiKey, maskApiKey)
- `app/api/api-keys/route.ts` - API key registration endpoints (POST, GET)
- `app/api-keys/page.tsx` - API keys registration page
- `app/api-keys/ApiKeyForm.tsx` - Client form component
- `__tests__/integration/api-keys/api-key-registration.test.ts` - Integration tests (11 tests)

**Modified Files:**

- `prisma/schema.prisma` - Updated Provider enum to include CLAUDE, OPENAI, GEMINI, ANTHROPIC

---

**Change Log:**
- 2025-11-25: Story drafted by create-story workflow

---
