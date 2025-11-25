# Story 3A.1: 요청 기록 API

Status: done

## Story

As a **SDK/플러그인**,
I want **AI 요청 상세 정보를 LifeToken에 전송하고**,
so that **사용자가 나중에 조회할 수 있다**.

## Acceptance Criteria

1. ✅ **POST /api/requests 엔드포인트**: 요청 기록 API 구현
2. ✅ **프롬프트/응답 암호화 저장**: AES-256-GCM 암호화 사용
3. ✅ **메타데이터 저장**: 모델, 토큰, 비용, 태그 저장
4. ✅ **ApiRequest 모델에 저장**: Prisma schema에 모델 추가 및 사용
5. ✅ **TokenUsage 집계 테이블도 업데이트**: Transaction으로 atomic 처리
6. ✅ **인증 (tracking key 검증)**: Bearer token 인증

## Completion Notes

**Implementation Summary:**

- **Prisma Schema Changes:**
  - Added ApiRequest model with encrypted fields for prompt/response
  - Fields: id, userId, provider, model, encryptedPrompt, encryptedResponse, tokens, cost, tags, timestamps
  - Indexes on userId+createdAt, projectTag, createdAt for query performance

- **API Endpoint:**
  - `POST /api/requests` - Records AI requests from SDK/plugins
  - Authentication via tracking key in Authorization header
  - Validates tracking key and checks isActive status
  - Encrypts prompt and response using existing crypto functions
  - Atomic transaction for ApiRequest creation + TokenUsage aggregation

- **Integration Tests:**
  - 8 tests covering all acceptance criteria
  - Tests: successful recording, auth validation, encryption, aggregation, error handling
  - All 152 tests passing (144 existing + 8 new)

**Security Features:**
- Tracking key validation before processing
- Inactive key rejection (403)
- Prompt/response encryption using AES-256-GCM
- No plaintext storage of sensitive data

**Technical Decisions:**
- Reused encryptApiKey() function from lib/crypto.ts for consistency
- Transaction ensures atomicity between ApiRequest and TokenUsage
- TokenUsage upsert pattern for daily aggregation
- Optional projectTag and customTags support

## Dev Notes

### API Request Format

```typescript
POST /api/requests
Authorization: Bearer {trackingKey}
Content-Type: application/json

{
  "provider": "OPENAI" | "CLAUDE" | "GEMINI",
  "model": "gpt-4",
  "promptText": "Full prompt text",
  "responseText": "Full response text",
  "promptTokens": 10,
  "completionTokens": 20,
  "totalTokens": 30,
  "estimatedCost": 0.001,
  "projectTag": "my-project",  // Optional
  "customTags": ["test", "dev"], // Optional
  "source": "sdk"  // Default: "sdk"
}
```

### Response Format

```typescript
// Success (201)
{
  "success": true,
  "requestId": "cuid",
  "timestamp": "2025-11-25T..."
}

// Error (401/403/400/500)
{
  "error": "Error message"
}
```

## File List

**Modified:**
- `prisma/schema.prisma` - Added ApiRequest model and User relation

**Created:**
- `app/api/requests/route.ts` (153 lines) - POST endpoint for request recording
- `__tests__/integration/requests/request-recording.test.ts` (318 lines) - Integration tests

**Reused:**
- `lib/crypto.ts` - encryptApiKey() function for encryption
- `lib/prisma.ts` - Prisma client

---

**Change Log:**
- 2025-11-25: Story completed - API endpoint and tests implemented

---
