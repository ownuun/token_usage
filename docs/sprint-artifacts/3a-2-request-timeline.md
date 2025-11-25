# Story 3A.2: 요청 내역 타임라인

Status: done

## Story

As a **사용자**,
I want **내 AI 요청 내역을 시간순으로 보고**,
so that **언제 무엇을 물어봤는지 확인할 수 있다**.

## Acceptance Criteria

1. ✅ **타임라인 뷰 화면**: /requests 페이지 구현
2. ✅ **시간순 정렬 (최신순)**: createdAt DESC ordering
3. ✅ **각 요청: 시간, 모델, 프롬프트 미리보기, 토큰 수**: 모든 필드 표시
4. ✅ **무한 스크롤 또는 페이지네이션**: "더 보기" 버튼으로 추가 로드
5. ✅ **클릭 시 상세 모달**: 간단한 모달 (3A.3에서 확장 예정)

## Completion Notes

**Implementation Summary:**

- **API Endpoint:**
  - GET /api/requests with pagination (page, limit parameters)
  - Returns decrypted prompt previews (first 100 characters)
  - Includes pagination metadata (page, limit, total, totalPages)

- **UI Components:**
  - `/app/requests/page.tsx` - Server component for initial data
  - `/app/requests/RequestTimeline.tsx` - Client component for interactive timeline
  - Card-based layout with provider badges, metadata, and tags
  - "더 보기" button for loading additional pages
  - Simple modal for quick view (full detail in Story 3A.3)

- **Features:**
  - Relative time display ("5분 전", "2시간 전")
  - Provider color coding (Claude=orange, OpenAI=green, Gemini=blue)
  - Project tags and custom tags display
  - Token count and cost display
  - Empty state handling

- **Integration Tests:**
  - 5 tests covering pagination, authentication, preview, ordering
  - All 157 tests passing (152 existing + 5 new)

**Technical Decisions:**
- Server component fetches initial 20 requests for fast page load
- Client component handles pagination and modal interaction
- Decrypt prompts server-side for security
- Preview truncated to 100 characters + "..."

## File List

**Modified:**
- `app/api/requests/route.ts` - Added GET handler for listing requests

**Created:**
- `app/requests/page.tsx` (97 lines) - Main timeline page
- `app/requests/RequestTimeline.tsx` (252 lines) - Timeline client component
- `__tests__/integration/requests/request-timeline.test.ts` (196 lines) - Integration tests

---

**Change Log:**
- 2025-11-25: Story completed - Timeline UI and API implemented

---
