# Story 3A.4: 프롬프트 검색

Status: done

## Story

As a **사용자**,
I want **프롬프트 내용으로 검색하고**,
so that **특정 대화를 빠르게 찾을 수 있다**.

## Acceptance Criteria

1. ✅ **검색 바 UI**: 검색 입력 필드와 필터 토글 버튼
2. ✅ **키워드 입력 시 실시간 검색**: 500ms debounce로 자동 검색
3. ✅ **프롬프트 내용 전문 검색**: 프롬프트와 응답 모두 검색
4. ✅ **검색 결과 하이라이팅**: 매치된 키워드 노란색 강조
5. ✅ **날짜 범위 필터**: dateFrom, dateTo 파라미터
6. ✅ **모델 필터**: provider, model 필터 지원

## Completion Notes

**Implementation Summary:**

- **API Endpoint:**
  - GET /api/requests/search with query parameter
  - Server-side decryption and filtering
  - Supports provider, model, and date range filters
  - Batch size 5x limit for better search coverage
  - Minimum 2 characters query requirement
  - Context-aware prompt previews (shows surrounding text)

- **UI Components:**
  - `/app/requests/RequestSearch.tsx` - Search input with advanced filters
  - Updated `/app/requests/RequestTimeline.tsx` - Integrated search UI
  - Debounced search with 500ms delay
  - Collapsible filter panel (provider, model, date range)
  - Search result badges showing prompt/response matches
  - Yellow highlighting of matched text in previews

- **Features:**
  - Real-time search with useDebounce hook
  - Case-insensitive search
  - Matches in both prompts and responses
  - Visual indicators for prompt vs response matches
  - Search result count display
  - Clear/reset button
  - Loading spinner during search
  - Graceful handling of decryption errors

- **Integration Tests:**
  - 9 tests covering search, filters, auth, edge cases
  - All 164 tests passing (155 existing + 9 new)

**Technical Decisions:**
- Server-side search instead of client-side (keeps encrypted data secure)
- Batch fetch 5x limit to compensate for post-decryption filtering
- Debounce search input to reduce API calls
- Skip requests with decryption errors instead of failing completely
- Show context around matches when keyword appears late in prompt

**Limitations:**
- Search requires decrypting each request (not scalable for huge datasets)
- Future improvement: Add unencrypted search index field for better performance
- Current batch approach works well for MVP use case

## File List

**Created:**
- `app/api/requests/search/route.ts` (157 lines) - Search endpoint with filtering
- `app/requests/RequestSearch.tsx` (213 lines) - Search UI component
- `hooks/useDebounce.ts` (17 lines) - Debounce hook for search input
- `__tests__/integration/requests/request-search.test.ts` (342 lines) - 9 integration tests

**Modified:**
- `app/requests/RequestTimeline.tsx` - Integrated search, highlighting, search mode

---

**Change Log:**
- 2025-11-25: Story completed - Search functionality with filters and highlighting
