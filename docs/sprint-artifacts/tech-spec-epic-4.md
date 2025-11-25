# Epic 4 Technical Specification: 개인 대시보드 & 분석

**Epic:** Epic 4 - 개인 대시보드 & 분석 (확장)
**Epic ID:** epic-4
**생성일:** 2025-11-25
**작성자:** BMad Tech Context Workflow
**상태:** Contexted

---

## 1. Epic 개요

### 1.1 목표
사용자가 자신의 토큰 사용량을 시각화하고 분석할 수 있는 대시보드 제공

### 1.2 FR 매핑
- FR22-FR30

### 1.3 우선순위
- **P0 (MVP 필수)**

### 1.4 의존성
- **선행 Epic:** Epic 3 (AI 서비스 연동 및 SDK)
- **Epic 3A 완료 필요:** 요청 기록 API 및 데이터 수집 인프라

### 1.5 완료된 Stories (총 6개)
- Story 4.1: 누적 토큰 사용량 표시
- Story 4.2: 일별/월별 사용량 그래프
- Story 4.3: 서비스별 사용 비율 차트
- Story 4.4: 시간 범위 필터
- Story 4.5: 예상 비용 계산
- Story 4.6: 데이터 내보내기

---

## 2. 기술 아키텍처

### 2.1 시스템 개요

```
┌──────────────────────────────────────────────────────────┐
│                   대시보드 UI Layer                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  통계 카드   │  │   그래프     │  │   필터 UI    │  │
│  │  (총 토큰)   │  │ (Recharts)   │  │  (날짜선택)  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└────────────────────────┬─────────────────────────────────┘
                         │ React Query / SWR
                         ▼
┌──────────────────────────────────────────────────────────┐
│                  API Routes Layer                         │
│  /api/tokens/stats        - 집계 통계                    │
│  /api/tokens/usage        - 시간 범위 쿼리               │
│  /api/tokens/export       - CSV/JSON 내보내기            │
│  /api/requests/by-project - 프로젝트별 그룹화           │
│  /api/requests/tags       - 태그별 통계                 │
└────────────────────────┬─────────────────────────────────┘
                         │ Prisma ORM
                         ▼
┌──────────────────────────────────────────────────────────┐
│                  Database Layer                           │
│  ┌──────────────┐  ┌──────────────┐                     │
│  │ ApiRequest   │  │ TokenUsage   │                     │
│  │ (상세 기록)  │  │ (일별 집계)  │                     │
│  └──────────────┘  └──────────────┘                     │
└──────────────────────────────────────────────────────────┘
```

### 2.2 데이터 모델 (이미 존재)

**ApiRequest (상세 기록):**
```prisma
model ApiRequest {
  id              String   @id @default(cuid())
  userId          String
  provider        Provider
  model           String

  promptTokens    Int
  completionTokens Int
  totalTokens     Int
  estimatedCost   Decimal  @db.Decimal(10, 6)

  prompt          String   @db.Text
  response        String   @db.Text

  projectTag      String?
  customTags      String[]
  source          String?
  sessionId       String?

  timestamp       DateTime @default(now())

  @@index([userId, timestamp])
  @@index([userId, projectTag])
  @@index([userId, provider])
}
```

**TokenUsage (일별 집계):**
```prisma
model TokenUsage {
  id            String   @id @default(cuid())
  userId        String
  provider      Provider
  model         String

  date          DateTime @db.Date
  inputTokens   BigInt   @default(0)
  outputTokens  BigInt   @default(0)
  totalTokens   BigInt   @default(0)
  estimatedCost Decimal  @db.Decimal(10, 6)

  @@unique([userId, provider, model, date])
  @@index([userId, date])
}
```

### 2.3 API 엔드포인트

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/api/tokens/stats` | 전체 토큰 통계 (누적) | - |
| GET | `/api/tokens/usage` | 시간 범위별 사용량 | `?range=30days&start=YYYY-MM-DD&end=YYYY-MM-DD` |
| GET | `/api/tokens/export` | 데이터 내보내기 | `?format=csv\|json&range=all` |
| GET | `/api/requests/by-project` | 프로젝트별 그룹화 (Epic 3A 재사용) | - |
| GET | `/api/requests/tags` | 태그별 통계 (Epic 3A 재사용) | - |

---

## 3. Story별 기술 상세

### 3.1 Story 4.1: 누적 토큰 사용량 표시

**목표:** 대시보드 상단에 큰 숫자로 총 토큰 표시

**Acceptance Criteria:**
1. ✅ 대시보드 상단에 큰 숫자로 총 토큰 표시
2. ✅ 1,000 단위 콤마 (예: 1,234,567)
3. ✅ 서비스별 사용량 (OpenAI: X, Anthropic: Y)
4. ✅ 실시간 업데이트 (동기화 후)

**구현 상세:**

**API: `/api/tokens/stats`**
```typescript
// app/api/tokens/stats/route.ts
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // TokenUsage 테이블에서 집계
  const stats = await prisma.tokenUsage.groupBy({
    by: ['provider'],
    where: { userId: session.user.id },
    _sum: {
      totalTokens: true,
      estimatedCost: true,
    },
  });

  const totalTokens = stats.reduce((sum, s) => sum + Number(s._sum.totalTokens || 0), 0);
  const totalCost = stats.reduce((sum, s) => sum + Number(s._sum.estimatedCost || 0), 0);

  const byProvider = stats.map(s => ({
    provider: s.provider,
    totalTokens: Number(s._sum.totalTokens || 0),
    cost: Number(s._sum.estimatedCost || 0).toFixed(6),
  }));

  return NextResponse.json({
    totalTokens,
    totalCost: totalCost.toFixed(6),
    byProvider,
  });
}
```

**UI: `app/dashboard/TokenStatsCard.tsx`**
```tsx
export default function TokenStatsCard() {
  const { data, isLoading } = useQuery({
    queryKey: ['tokenStats'],
    queryFn: async () => {
      const res = await fetch('/api/tokens/stats');
      return res.json();
    },
  });

  if (isLoading) return <Skeleton />;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-sm text-gray-500">총 토큰 사용량</h2>
      <p className="text-4xl font-bold mt-2">
        {data.totalTokens.toLocaleString()}
      </p>
      <div className="mt-4 space-y-2">
        {data.byProvider.map((p) => (
          <div key={p.provider} className="flex justify-between text-sm">
            <span className="text-gray-600">{p.provider}:</span>
            <span className="font-semibold">{p.totalTokens.toLocaleString()}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-4 border-t">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">예상 비용:</span>
          <span className="font-semibold">${data.totalCost}</span>
        </div>
      </div>
    </div>
  );
}
```

**기술적 고려사항:**
- `TokenUsage` 테이블 사용 → 집계 성능 최적화
- `toLocaleString()` → 1,000 단위 콤마
- React Query 캐싱 → API 호출 최소화

---

### 3.2 Story 4.2: 일별/월별 사용량 그래프

**목표:** 일별 및 월별 토큰 사용량 그래프 표시

**Acceptance Criteria:**
1. ✅ 일별 사용량 라인 차트 (최근 30일)
2. ✅ 월별 사용량 바 차트 (최근 12개월)
3. ✅ X축: 날짜, Y축: 토큰 수
4. ✅ 호버 시 정확한 수치 툴팁

**구현 상세:**

**API: `/api/tokens/usage`**
```typescript
// app/api/tokens/usage/route.ts
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const range = searchParams.get('range') || '30days';

  let startDate: Date;
  const endDate = new Date();

  if (range === '30days') {
    startDate = subDays(endDate, 30);
  } else if (range === '12months') {
    startDate = subMonths(endDate, 12);
  } else {
    // Custom range
    startDate = new Date(searchParams.get('start')!);
  }

  const usage = await prisma.tokenUsage.findMany({
    where: {
      userId: session.user.id,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: { date: 'asc' },
  });

  // Group by date (for daily) or month (for monthly)
  const groupBy = range === '30days' ? 'date' : 'month';
  const grouped = usage.reduce((acc, item) => {
    const key = groupBy === 'date'
      ? format(item.date, 'yyyy-MM-dd')
      : format(item.date, 'yyyy-MM');

    if (!acc[key]) {
      acc[key] = { date: key, totalTokens: 0, cost: 0 };
    }
    acc[key].totalTokens += Number(item.totalTokens);
    acc[key].cost += Number(item.estimatedCost);
    return acc;
  }, {} as Record<string, any>);

  return NextResponse.json({
    data: Object.values(grouped),
    range,
  });
}
```

**UI: `app/dashboard/UsageChart.tsx`**
```tsx
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function UsageChart({ range = '30days' }: { range?: '30days' | '12months' }) {
  const { data, isLoading } = useQuery({
    queryKey: ['tokenUsage', range],
    queryFn: async () => {
      const res = await fetch(`/api/tokens/usage?range=${range}`);
      return res.json();
    },
  });

  if (isLoading) return <Skeleton className="h-80" />;

  const ChartComponent = range === '30days' ? LineChart : BarChart;
  const DataComponent = range === '30days' ? Line : Bar;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">
        {range === '30days' ? '일별 사용량 (최근 30일)' : '월별 사용량 (최근 12개월)'}
      </h2>
      <ResponsiveContainer width="100%" height={320}>
        <ChartComponent data={data.data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
          />
          <Tooltip
            formatter={(value: number) => [value.toLocaleString(), '토큰']}
            labelFormatter={(label) => `날짜: ${label}`}
          />
          <Legend />
          <DataComponent
            type="monotone"
            dataKey="totalTokens"
            stroke="#8884d8"
            fill="#8884d8"
            name="토큰 수"
          />
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
}
```

**라이브러리:**
- **Recharts** (추천) - 가볍고 사용하기 쉬움
- 대안: Chart.js, Victory

**기술적 고려사항:**
- `date-fns` 사용 → 날짜 연산 (`subDays`, `subMonths`, `format`)
- `groupBy` 로직 → 일별/월별 자동 집계
- `ResponsiveContainer` → 반응형 차트

---

### 3.3 Story 4.3: 서비스별 사용 비율 차트

**목표:** OpenAI vs Anthropic 사용 비율 파이 차트

**Acceptance Criteria:**
1. ✅ 파이 차트 또는 도넛 차트
2. ✅ OpenAI: X% (색상: 파랑)
3. ✅ Anthropic: Y% (색상: 오렌지)
4. ✅ 레전드 및 퍼센트 표시

**구현 상세:**

**API:** `/api/tokens/stats` 재사용 (byProvider 데이터)

**UI: `app/dashboard/ServiceRatioChart.tsx`**
```tsx
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = {
  OPENAI: '#3B82F6',    // 파랑
  CLAUDE: '#F97316',    // 오렌지
  GEMINI: '#10B981',    // 초록
};

export default function ServiceRatioChart() {
  const { data, isLoading } = useQuery({
    queryKey: ['tokenStats'],
    queryFn: async () => {
      const res = await fetch('/api/tokens/stats');
      return res.json();
    },
  });

  if (isLoading) return <Skeleton className="h-80" />;

  const chartData = data.byProvider.map((p: any) => ({
    name: p.provider,
    value: p.totalTokens,
  }));

  const total = chartData.reduce((sum: number, item: any) => sum + item.value, 0);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">서비스별 사용 비율</h2>
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry: any, index: number) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [value.toLocaleString(), '토큰']}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-4 space-y-2">
        {chartData.map((item: any) => (
          <div key={item.name} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: COLORS[item.name as keyof typeof COLORS] }}
              />
              <span className="text-sm text-gray-600">{item.name}</span>
            </div>
            <span className="text-sm font-semibold">
              {((item.value / total) * 100).toFixed(1)}% ({item.value.toLocaleString()})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

**기술적 고려사항:**
- Recharts `PieChart` 컴포넌트
- `label` 속성으로 퍼센트 표시
- 커스텀 레전드 → 토큰 수까지 표시

---

### 3.4 Story 4.4: 시간 범위 필터

**목표:** 시간 범위 선택하여 모든 차트 업데이트

**Acceptance Criteria:**
1. ✅ 드롭다운: 오늘 / 이번 주 / 이번 달 / 전체 / 커스텀
2. ✅ 커스텀: 날짜 범위 선택기
3. ✅ 선택 시 모든 차트 업데이트
4. ✅ URL 쿼리 파라미터에 범위 반영

**구현 상세:**

**UI: `app/dashboard/DateRangeFilter.tsx`**
```tsx
import { startOfWeek, startOfMonth, subDays, format } from 'date-fns';
import { useRouter, useSearchParams } from 'next/navigation';

export default function DateRangeFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRange = searchParams.get('range') || 'all';

  const handleRangeChange = (range: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('range', range);

    if (range === 'custom') {
      // Open date picker modal
      setShowDatePicker(true);
    } else {
      router.push(`/dashboard?${params.toString()}`);
    }
  };

  const handleCustomRange = (start: Date, end: Date) => {
    const params = new URLSearchParams();
    params.set('range', 'custom');
    params.set('start', format(start, 'yyyy-MM-dd'));
    params.set('end', format(end, 'yyyy-MM-dd'));
    router.push(`/dashboard?${params.toString()}`);
    setShowDatePicker(false);
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        기간 선택
      </label>
      <select
        value={currentRange}
        onChange={(e) => handleRangeChange(e.target.value)}
        className="w-full border rounded-md p-2"
      >
        <option value="today">오늘</option>
        <option value="week">이번 주</option>
        <option value="month">이번 달</option>
        <option value="all">전체</option>
        <option value="custom">커스텀 범위</option>
      </select>

      {showDatePicker && (
        <DatePickerModal
          onConfirm={handleCustomRange}
          onCancel={() => setShowDatePicker(false)}
        />
      )}
    </div>
  );
}
```

**차트 컴포넌트 수정:**
```tsx
// app/dashboard/page.tsx
export default function DashboardPage() {
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'all';
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  return (
    <div className="space-y-6">
      <DateRangeFilter />
      <TokenStatsCard range={range} start={start} end={end} />
      <UsageChart range={range} start={start} end={end} />
      <ServiceRatioChart range={range} start={start} end={end} />
    </div>
  );
}
```

**API 수정:**
- 모든 API에 `?range=`, `?start=`, `?end=` 파라미터 지원
- `date-fns` 함수로 날짜 계산

**기술적 고려사항:**
- URL 상태 관리 → `useSearchParams`, `useRouter`
- 커스텀 날짜 선택 → `react-datepicker` 라이브러리
- 모든 차트가 동일한 URL 파라미터 읽음 → 자동 동기화

---

### 3.5 Story 4.5: 예상 비용 계산

**목표:** 토큰 사용량 기반 예상 비용 표시

**Acceptance Criteria:**
1. ✅ 대시보드에 "예상 비용" 카드
2. ✅ OpenAI 비용: 토큰 * 단가
3. ✅ Anthropic 비용: 토큰 * 단가
4. ✅ 총 비용 표시 (USD)
5. ✅ 단가 정보 출처 명시

**구현 상세:**

**단가 테이블: `lib/pricing.ts`**
```typescript
// 2025-11-25 기준 단가 (USD per 1M tokens)
export const TOKEN_PRICING = {
  OPENAI: {
    'gpt-4o': { input: 2.50, output: 10.00 },
    'gpt-4o-mini': { input: 0.15, output: 0.60 },
    'o1': { input: 15.00, output: 60.00 },
    'o1-mini': { input: 3.00, output: 12.00 },
  },
  CLAUDE: {
    'claude-3.5-sonnet': { input: 3.00, output: 15.00 },
    'claude-3-opus': { input: 15.00, output: 75.00 },
    'claude-3-haiku': { input: 0.25, output: 1.25 },
  },
  GEMINI: {
    'gemini-pro': { input: 0.50, output: 1.50 },
    'gemini-ultra': { input: 10.00, output: 30.00 },
  },
};

export function calculateCost(
  provider: string,
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = TOKEN_PRICING[provider as keyof typeof TOKEN_PRICING]?.[model];
  if (!pricing) return 0;

  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;

  return inputCost + outputCost;
}
```

**API 수정:** `estimatedCost` 필드 이미 존재 (TokenUsage)
- 요청 기록 시 자동 계산됨

**UI: `app/dashboard/EstimatedCostCard.tsx`**
```tsx
export default function EstimatedCostCard() {
  const { data, isLoading } = useQuery({
    queryKey: ['tokenStats'],
    queryFn: async () => {
      const res = await fetch('/api/tokens/stats');
      return res.json();
    },
  });

  if (isLoading) return <Skeleton />;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-sm text-gray-500">예상 비용</h2>
      <p className="text-4xl font-bold mt-2">
        ${parseFloat(data.totalCost).toFixed(2)}
      </p>
      <div className="mt-4 space-y-2">
        {data.byProvider.map((p: any) => (
          <div key={p.provider} className="flex justify-between text-sm">
            <span className="text-gray-600">{p.provider}:</span>
            <span className="font-semibold">${parseFloat(p.cost).toFixed(4)}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-400">
        * 단가 출처: OpenAI, Anthropic 공식 가격표 (2025-11-25 기준)
      </p>
    </div>
  );
}
```

**기술적 고려사항:**
- `estimatedCost` 필드 이미 DB에 존재
- 단가 업데이트 시 `lib/pricing.ts` 수정
- Decimal 타입 → `parseFloat()` 변환

---

### 3.6 Story 4.6: 데이터 내보내기

**목표:** 토큰 사용 데이터 CSV 또는 JSON으로 내보내기

**Acceptance Criteria:**
1. ✅ "데이터 내보내기" 버튼
2. ✅ 형식 선택: CSV 또는 JSON
3. ✅ 다운로드 트리거
4. ✅ 파일명: lifetoken-export-YYYY-MM-DD.csv

**구현 상세:**

**API: `/api/tokens/export`**
```typescript
// app/api/tokens/export/route.ts
import { stringify } from 'csv-stringify/sync';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const format = searchParams.get('format') || 'csv';
  const range = searchParams.get('range') || 'all';

  // Fetch data
  const usage = await prisma.tokenUsage.findMany({
    where: { userId: session.user.id },
    orderBy: { date: 'desc' },
    include: {
      user: {
        select: { email: true },
      },
    },
  });

  const data = usage.map(u => ({
    date: format(u.date, 'yyyy-MM-dd'),
    provider: u.provider,
    model: u.model,
    inputTokens: Number(u.inputTokens),
    outputTokens: Number(u.outputTokens),
    totalTokens: Number(u.totalTokens),
    estimatedCost: Number(u.estimatedCost).toFixed(6),
  }));

  if (format === 'csv') {
    const csv = stringify(data, {
      header: true,
      columns: ['date', 'provider', 'model', 'inputTokens', 'outputTokens', 'totalTokens', 'estimatedCost'],
    });

    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="lifetoken-export-${format(new Date(), 'yyyy-MM-dd')}.csv"`,
      },
    });
  } else if (format === 'json') {
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="lifetoken-export-${format(new Date(), 'yyyy-MM-dd')}.json"`,
      },
    });
  }

  return NextResponse.json({ error: 'Invalid format' }, { status: 400 });
}
```

**UI: `app/dashboard/ExportButton.tsx`**
```tsx
export default function ExportButton() {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const res = await fetch(`/api/tokens/export?format=${format}`);
      const blob = await res.blob();

      // Trigger download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifetoken-export-${format(new Date(), 'yyyy-MM-dd')}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('데이터 내보내기 완료!');
    } catch (error) {
      toast.error('내보내기 실패');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold mb-4">데이터 내보내기</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            형식 선택
          </label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'csv' | 'json')}
            className="w-full border rounded-md p-2"
          >
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="w-full bg-blue-600 text-white rounded-md py-2 hover:bg-blue-700 disabled:opacity-50"
        >
          {isExporting ? '내보내는 중...' : '데이터 내보내기'}
        </button>
      </div>
    </div>
  );
}
```

**라이브러리:**
- `csv-stringify` - CSV 생성
- `date-fns` - 날짜 포맷

**기술적 고려사항:**
- `Content-Disposition` 헤더 → 브라우저 다운로드 트리거
- Blob API → 클라이언트 사이드 파일 다운로드
- `stringify` 함수 → CSV 변환

---

## 4. 페이지 구조

### 4.1 `/dashboard` 페이지 레이아웃

```tsx
// app/dashboard/page.tsx
export default function DashboardPage() {
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'all';

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold">대시보드</h1>
        <p className="text-gray-600 mt-2">토큰 사용량을 한눈에 확인하세요</p>
      </div>

      {/* Filter */}
      <div className="mb-6">
        <DateRangeFilter />
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        <TokenStatsCard range={range} />
        <EstimatedCostCard range={range} />
        <ExportButton />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <UsageChart range={range} />
        <ServiceRatioChart range={range} />
      </div>

      {/* Additional Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          💡 <strong>팁:</strong> 프로젝트별 상세 사용량은 <a href="/requests" className="underline">요청 내역</a>에서 확인하세요!
        </p>
      </div>
    </div>
  );
}
```

---

## 5. 데이터 흐름

### 5.1 데이터 수집 (Epic 3A에서 이미 완료)

```
SDK/Claude Code → POST /api/requests → ApiRequest DB
                                     ↓
                              (비동기 집계)
                                     ↓
                            TokenUsage DB (일별 집계)
```

### 5.2 대시보드 데이터 조회

```
Dashboard UI → GET /api/tokens/stats → TokenUsage 집계 → 총 토큰, 비용
            → GET /api/tokens/usage → TokenUsage 필터 → 일별/월별 데이터
            → GET /api/requests/by-project → ApiRequest → 프로젝트별 통계
```

---

## 6. 성능 최적화

### 6.1 데이터베이스 최적화
- **인덱스 활용:** `@@index([userId, date])` → 시간 범위 쿼리 최적화
- **집계 테이블:** `TokenUsage` → `ApiRequest` 전체 스캔 방지

### 6.2 프론트엔드 최적화
- **React Query 캐싱:** `staleTime: 5분` → API 호출 최소화
- **코드 스플리팅:** Recharts를 Dynamic Import
- **Skeleton 로딩:** 사용자 경험 개선

### 6.3 API 최적화
- **페이지네이션:** 대용량 데이터는 limit/offset
- **필드 선택:** Prisma `select` → 필요한 필드만 조회
- **Gzip 압축:** Next.js 자동 적용

---

## 7. 보안 고려사항

### 7.1 인증
- 모든 API에 `getServerSession()` 검증
- 본인 데이터만 조회 (userId 필터)

### 7.2 데이터 노출
- API 키는 절대 노출하지 않음 (이미 암호화됨)
- 프롬프트/응답은 `/requests` API에서만 복호화

---

## 8. 테스트 전략

### 8.1 단위 테스트
- `lib/pricing.ts` → `calculateCost()` 함수
- 날짜 범위 계산 로직

### 8.2 통합 테스트
- `/api/tokens/stats` → 집계 정확성
- `/api/tokens/usage` → 시간 범위 필터링
- `/api/tokens/export` → CSV/JSON 형식

### 8.3 E2E 테스트
- 대시보드 로드 → 모든 차트 렌더링
- 날짜 필터 변경 → 차트 업데이트
- 데이터 내보내기 → 파일 다운로드

---

## 9. Epic 3A와의 연계

### 9.1 재사용 가능한 API
- ✅ `/api/requests/by-project` - 프로젝트별 통계 (Epic 3A.5)
- ✅ `/api/requests/tags` - 태그별 통계 (Epic 3A.6)

### 9.2 재사용 가능한 UI 패턴
- Map 기반 집계 로직
- 필터링 UI 패턴
- 통계 카드 레이아웃

### 9.3 데이터 일관성
- `ApiRequest` → 상세 기록
- `TokenUsage` → 집계 데이터
- 두 테이블 모두 `estimatedCost` 필드 존재

---

## 10. 마이그레이션 계획

### 10.1 데이터 마이그레이션
- ✅ 데이터 모델 이미 존재 (Epic 3A 완료)
- ✅ 마이그레이션 불필요

### 10.2 백필 (Backfill)
- 기존 `ApiRequest` 데이터를 `TokenUsage`로 집계:
```typescript
// scripts/backfill-token-usage.ts
async function backfillTokenUsage() {
  const requests = await prisma.apiRequest.findMany();

  for (const req of requests) {
    const date = new Date(req.timestamp);
    date.setHours(0, 0, 0, 0);

    await prisma.tokenUsage.upsert({
      where: {
        userId_provider_model_date: {
          userId: req.userId,
          provider: req.provider,
          model: req.model,
          date,
        },
      },
      update: {
        totalTokens: { increment: req.totalTokens },
        inputTokens: { increment: req.promptTokens },
        outputTokens: { increment: req.completionTokens },
        estimatedCost: { increment: req.estimatedCost },
      },
      create: {
        userId: req.userId,
        provider: req.provider,
        model: req.model,
        date,
        inputTokens: req.promptTokens,
        outputTokens: req.completionTokens,
        totalTokens: req.totalTokens,
        estimatedCost: req.estimatedCost,
      },
    });
  }
}
```

---

## 11. 배포 체크리스트

### 11.1 개발 완료 확인
- [ ] 모든 AC 구현 완료 (6 stories x 4 AC = 24개)
- [ ] 단위 테스트 통과
- [ ] TypeScript 빌드 성공
- [ ] ESLint 경고 없음

### 11.2 배포 전 준비
- [ ] 환경 변수 설정 (Vercel)
- [ ] `TOKEN_PRICING` 최신화
- [ ] 백필 스크립트 실행 (필요 시)

### 11.3 배포 후 확인
- [ ] 대시보드 로드 성능 (<2초)
- [ ] 차트 렌더링 정상
- [ ] 데이터 내보내기 동작
- [ ] 모바일 반응형 확인

---

## 12. 다음 Epic 준비사항

**Epic 5 (벤치마킹) 고려사항:**
1. **`BenchmarkStat` 테이블 활용**
   - Epic 4에서 `TokenUsage` 집계 로직 검증됨
   - Epic 5에서는 직종별 평균, 중앙값, P90 계산

2. **Cron Job 패턴 재사용**
   - Epic 3에서 일일 동기화 Cron 구현됨
   - Epic 5에서는 벤치마킹 통계 업데이트 Cron 추가

3. **대시보드 통합**
   - Epic 4 대시보드에 "벤치마킹" 카드 추가 공간 확보

---

## 13. 리스크 및 완화 전략

| 리스크 | 영향 | 확률 | 완화 전략 |
|--------|------|------|-----------|
| Recharts 번들 크기 | 성능 저하 | 중간 | Dynamic Import 사용 |
| 대용량 데이터 조회 | API 타임아웃 | 낮음 | TokenUsage 집계 테이블 사용 |
| 단가 정보 변경 | 비용 계산 오류 | 낮음 | `lib/pricing.ts` 버전 관리 |
| 차트 호환성 (모바일) | UX 저하 | 중간 | 반응형 테스트 강화 |

---

## 14. 성공 기준

### 14.1 기능적 성공
- ✅ 6개 스토리 모두 AC 100% 달성
- ✅ 누적 토큰, 일별/월별 그래프, 서비스별 비율, 시간 필터, 비용, 내보내기 모두 동작

### 14.2 비기능적 성공
- 대시보드 로드 시간 <2초
- API 응답 시간 <500ms (p95)
- 모바일 반응형 완벽 지원
- TypeScript 에러 0개

### 14.3 사용자 경험
- 직관적인 차트 (호버 툴팁)
- 빠른 필터 전환
- 원활한 데이터 내보내기

---

## 15. 참고 자료

### 15.1 문서
- PRD: `docs/epics.md` (Epic 4)
- Architecture: `docs/architecture.md` (Section 5.1, 7.1)
- Epic 3A 회고: `docs/sprint-artifacts/retrospectives/epic-3a-retrospective.md`

### 15.2 라이브러리
- Recharts: https://recharts.org/
- date-fns: https://date-fns.org/
- csv-stringify: https://csv.js.org/stringify/

### 15.3 관련 Epic
- Epic 3A (완료): 요청 기록 API, ApiRequest 테이블
- Epic 5 (예정): 벤치마킹 (TokenUsage 집계 패턴 재사용)

---

**Tech Spec 작성 완료일:** 2025-11-25
**Status:** Contexted ✅
**다음 단계:** Story 초안 작성 (sprint-artifacts/stories 폴더)

---

**BMad Tech Context Workflow v6**
