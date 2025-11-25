# Story 3A.3: 요청 상세 조회

Status: done

## Story

As a **사용자**,
I want **특정 요청을 클릭하면 전체 프롬프트와 응답을 볼 수 있어야 하고**,
so that **과거 대화 내용을 완전히 확인할 수 있다**.

## Acceptance Criteria

1. ✅ **상세 모달 또는 페이지**: 클릭 시 상세 뷰 진입
2. ✅ **프롬프트 전체 표시**: 전체 프롬프트 텍스트 복사 가능
3. ✅ **응답 전체 표시**: 전체 응답 텍스트 복사 가능
4. ✅ **메타데이터 표시**: 토큰, 비용, 모델, 시간, 태그
5. ✅ **돌아가기 기능**: 타임라인으로 복귀

## Completion Notes

**Implementation Summary:**

- **API Endpoint:**
  - GET /api/requests/[id] with ownership verification
  - Returns full decrypted prompt and response text
  - 401 for unauthenticated users
  - 403 for accessing another user's request
  - 404 for non-existent requests
  - 500 if decryption fails

- **UI Components:**
  - `/app/requests/RequestDetailModal.tsx` - Full-featured detail modal
  - useEffect hook for fetching request details on mount
  - Copy-to-clipboard functionality for both prompt and response
  - Visual feedback for successful copy (2-second timeout)
  - Loading and error states
  - Modal overlay with click-outside-to-close

- **Features:**
  - Full metadata display (provider, model, tokens, cost, source, tags)
  - Separate styled sections for prompt (gray) and response (blue)
  - Copy buttons with SVG icons that switch to checkmark when copied
  - Formatted date display with full timestamp
  - Provider color coding (Claude=orange, OpenAI=green, Gemini=blue)
  - Project tag and custom tags display
  - Modal closes on X button or clicking outside

- **Integration Tests:**
  - 6 tests covering detail retrieval, authentication, ownership, errors
  - All 163 tests passing (155 main + 8 SDK pending)

**Technical Decisions:**
- Modal approach (not separate page) for seamless UX
- Fetch details on mount rather than passing from timeline (reduces prop drilling)
- Ownership verification at API level for security
- Copy-to-clipboard using Navigator API
- Separate pre sections for prompt and response for better readability

## File List

**Modified:**
- `app/requests/RequestTimeline.tsx` - Updated to use new RequestDetailModal

**Created:**
- `app/api/requests/[id]/route.ts` (95 lines) - Detail endpoint with ownership check
- `app/requests/RequestDetailModal.tsx` (290 lines) - Full detail modal component
- `__tests__/integration/requests/request-detail.test.ts` (268 lines) - 6 integration tests

**Fixed:**
- `__tests__/integration/requests/request-recording.test.ts` - Added missing next-auth mocks

---

**Change Log:**
- 2025-11-25: Story completed - Detail view API and modal implemented
