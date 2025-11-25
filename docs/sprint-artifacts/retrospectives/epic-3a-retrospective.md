# Epic 3A Retrospective: 요청 내역 조회 & 관리 (확장)

**Epic:** Epic 3A - 요청 내역 조회 & 관리 (확장)  
**완료일:** 2025-11-25  
**참여자:** Development Team  
**코드 검증일:** 2025-11-25

---

## 1. Epic 개요

### 목표
사용자가 API 요청 내역을 다양한 방식으로 조회하고 관리할 수 있는 확장 기능 제공

### 완료된 스토리
- ✅ Story 3A.1: 요청 기록 API
- ✅ Story 3A.2: 요청 내역 타임라인
- ✅ Story 3A.3: 요청 상세 조회
- ✅ Story 3A.4: 프롬프트 검색
- ✅ Story 3A.5: 프로젝트별 그룹화 (5/5 AC 완료)
- ✅ Story 3A.6: 태그 관리 (4/4 AC 완료)

---

## 2. Acceptance Criteria 달성 현황

### Story 3A.5: 프로젝트별 그룹화
✅ **AC #1:** 프로젝트 탭 또는 필터
- 구현: `app/requests/RequestTimeline.tsx:203-213`
- "타임라인" / "프로젝트별" 탭 UI

✅ **AC #2:** 프로젝트별 총 토큰 수
- 구현: `app/api/requests/by-project/route.ts:54-55`
- 집계: `app/requests/RequestTimeline.tsx:256-260`
- 표시: "X 토큰" 형식

✅ **AC #3:** 프로젝트별 총 비용
- 구현: `app/api/requests/by-project/route.ts:56`
- 표시: `app/requests/RequestTimeline.tsx:263-267`
- 형식: "$X.XXXX"

✅ **AC #4:** 프로젝트별 요청 개수
- 구현: `app/api/requests/by-project/route.ts:54`
- 표시: `app/requests/RequestTimeline.tsx:250-252`
- 배지 형태: "X 요청"

✅ **AC #5:** 클릭 시 해당 프로젝트 요청만 표시
- 구현: `app/requests/RequestTimeline.tsx:79-92`
- `handleProjectClick` 함수로 필터링
- API: `/api/requests?projectTag=X`

### Story 3A.6: 태그 관리
✅ **AC #1:** 요청 상세 화면에서 태그 추가/삭제
- 구현: `app/requests/RequestDetailModal.tsx:250-339`
- 편집 모드 토글
- 태그 추가/삭제 UI
- PATCH `/api/requests/:id` 호출

✅ **AC #2:** 자동완성 (기존 태그 제안)
- 구현: `app/requests/RequestDetailModal.tsx:321-336`
- GET `/api/requests/tags` API
- 사용 빈도 함께 표시: "X회 사용"
- 필터링된 제안 목록

✅ **AC #3:** 태그 클릭 시 해당 태그 요청만 필터링
- 구현: `app/requests/RequestTimeline.tsx:101-115`
- `handleTagClick` 함수
- 클라이언트 사이드 필터링
- 태그 필터 배지 표시

✅ **AC #4:** 태그별 통계 (사용 빈도)
- 구현: `app/requests/RequestTimeline.tsx:265-341`
- "태그별" 탭 추가 (타임라인, 프로젝트별, 태그별)
- 테이블 형식 통계:
  - 태그명
  - 사용 횟수
  - 총 토큰 수
  - 총 비용
  - 필터링 버튼
- API 개선: `app/api/requests/tags/route.ts` - 토큰, 비용 집계 추가

---

## 3. 잘된 점 (What Went Well)

### 3.1 기술적 성공
1. **효율적인 데이터 집계**
   - Map 기반 그룹화: O(n) 시간복잡도
   - 파일: `app/api/requests/by-project/route.ts:36-71`
   - Prisma aggregation 대신 애플리케이션 레벨 집계

2. **타입 안정성**
   - TypeScript strict mode 통과
   - 인터페이스: `ProjectStats`, `Request`
   - 프론트-백엔드 타입 일관성

3. **재사용 가능한 패턴**
   - 프로젝트별 집계 로직 → 태그별 집계에도 적용
   - 필터링 UI 패턴 일관성

### 3.2 UX 성공
1. **직관적인 필터링**
   - 탭 전환: 타임라인 ↔ 프로젝트별
   - 원클릭 필터링 (프로젝트/태그)
   - 필터 해제 버튼

2. **태그 자동완성**
   - 실시간 필터링
   - 사용 빈도 표시로 자주 쓰는 태그 우선 제안
   - 일관된 태그 사용 유도

3. **시각적 피드백**
   - 프로젝트: 보라색 배지
   - 태그: 초록색 배지
   - 검색: 파란색 배지
   - 구분 명확

---

## 4. 개선이 필요한 점 (What Could Be Improved)

### 4.1 기술적 개선사항
1. **클라이언트 사이드 필터링 비효율**
   - 현재: `app/requests/RequestTimeline.tsx:104-106`
   - 모든 요청을 메모리에 로드 후 필터링
   - 개선: 서버 사이드 필터링 (API 쿼리 파라미터)
   - 영향: 요청 수가 많을수록 느려짐

2. **페이지네이션 일관성 부족**
   - 현재: 필터 적용 시 페이지네이션 비활성화
   - 개선: 필터링된 결과에도 페이지네이션 적용

### 4.2 UX 개선사항
1. **필터 조합 불가**
   - 현재: 프로젝트 OR 태그만 가능
   - 개선: 프로젝트 AND 태그 조합 필터

2. **검색 + 필터 조합 불가**
   - 검색 결과에 프로젝트/태그 필터 적용 불가
   - 개선: 검색 상태 유지하며 필터 적용

---

## 5. 배운 점 (Lessons Learned)

### 5.1 기술
1. **Prisma 쿼리 최적화**
   - `isEmpty: false`로 배열 필드 효율적 필터링
   - `select`로 필요 필드만 조회

2. **React 상태 관리**
   - 뷰 모드, 필터, 검색을 독립 state로 관리
   - 필터 해제 시 `initialRequests`로 복원

3. **Map을 활용한 집계**
   ```typescript
   const projectMap = new Map();
   for (const req of requests) {
     const tag = req.projectTag!;
     const existing = projectMap.get(tag);
     if (existing) {
       existing.totalRequests += 1;
       // ...
     }
   }
   ```

### 5.2 프로세스
1. **AC 미달성 조기 발견**
   - 코드 검증 회고로 "태그별 통계" 누락 발견
   - 추측 회고였다면 놓쳤을 항목

2. **단계별 구현 효과**
   - Story 3A.5 완료 후 3A.6로 자연스럽게 확장
   - 유사 패턴 재사용 (집계, 필터링)

---

## 6. 액션 아이템 (Action Items)

### 우선순위 높음 (Epic 4-5)
1. **서버 사이드 필터링 구현**
   - 담당: Backend
   - 파일: `app/api/requests/route.ts`
   - 변경: `?projectTag=X&customTag=Y` 지원
   - 이유: 성능 개선

### 우선순위 중간 (Epic 5-6)
2. **필터 조합 UI**
   - 담당: Frontend
   - 내용: 프로젝트 + 태그 동시 필터

3. **페이지네이션 개선**
   - 담당: Full Stack
   - 내용: 필터링된 결과 페이지네이션

### 우선순위 낮음
4. **검색 + 필터 조합**
   - 담당: Frontend
   - 내용: 검색 결과에 필터 적용

---

## 7. 다음 Epic에 미치는 영향

**Epic 4 (개인 대시보드) 고려사항:**
1. **데이터 집계 로직 재사용**
   - `by-project`, `tags` API 패턴 → 대시보드 통계에 활용
   - Map 기반 집계 패턴 일관성 유지
   - 태그별, 프로젝트별 통계 테이블 UI 패턴 재사용

2. **성능 우선순위**
   - 대시보드는 더 많은 데이터 표시 예상
   - 서버 사이드 집계 필수
   - 캐싱 전략 고려

3. **차트 라이브러리**
   - Epic 3A에서 데이터 구조 확립
   - Epic 4에서는 시각화에 집중
   - 추천: Chart.js 또는 Recharts

---

## 8. 메트릭 (Metrics)

### 개발 지표
- **AC 달성률:** 9/9 (100%) ✅
- **완료된 스토리:** 6/6 (100%) ✅
- **신규 파일:** 3개
- **수정 파일:** 2개
- **추가 개선:** 태그별 통계 뷰 (2025-11-25 완성)

### 품질 지표
- **빌드 성공:** ✅
- **TypeScript 에러:** 0
- **ESLint 경고:** 0

---

## 9. 회고 요약

Epic 3A는 프로젝트별 그룹화와 태그 관리 기능을 100% 완성했습니다. 특히 효율적인 집계 로직, 직관적인 UI/UX, 그리고 회고 후 즉시 개선한 점이 강점입니다.

**핵심 성과:**
- 6개 스토리 모두 완료 (100%)
- 프로젝트별, 태그별 통계 뷰 완성
- 태그 자동완성 및 필터링 작동
- 회고 피드백 즉시 반영 (태그별 통계 추가)

**개선 과제:**
- 서버 사이드 필터링으로 성능 개선 (Epic 4-5)
- 필터 조합 기능 강화 (Epic 5-6)
- 페이지네이션 개선

**다음 단계:**
1. Epic 4 (개인 대시보드)에서 집계 패턴 재사용
2. 성능 최적화 점진적 적용
3. 차트 라이브러리로 시각화

**교훈:**
- 코드 기반 회고로 AC 미달성 항목 발견 가능
- 즉시 개선하여 Epic 100% 완성
- 다음 Epic 진행 전 완성도 확보

---

**작성일:** 2025-11-25
**코드 검증:** 완료
**최종 AC 달성률:** 9/9 (100%) ✅
**다음 회고 예정:** Epic 4 완료 후
