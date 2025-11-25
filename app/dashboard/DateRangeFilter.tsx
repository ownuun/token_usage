'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { format } from 'date-fns';
import DatePickerModal from './DatePickerModal';

export default function DateRangeFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRange = searchParams.get('range') || 'all';
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleRangeChange = (range: string) => {
    if (range === 'custom') {
      setShowDatePicker(true);
    } else {
      const params = new URLSearchParams(searchParams.toString());
      params.set('range', range);
      params.delete('start');
      params.delete('end');
      router.push('/dashboard?' + params.toString());
    }
  };

  const handleCustomRange = (start: Date, end: Date) => {
    const params = new URLSearchParams();
    params.set('range', 'custom');
    params.set('start', format(start, 'yyyy-MM-dd'));
    params.set('end', format(end, 'yyyy-MM-dd'));
    router.push('/dashboard?' + params.toString());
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
