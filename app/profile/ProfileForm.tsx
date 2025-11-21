'use client';

import { useState } from 'react';
import { Profession } from '@prisma/client';

interface ProfileFormProps {
  initialData: {
    id: string;
    email: string;
    name: string | null;
    profession: Profession | null;
  };
}

// Profession display names in Korean
const professionLabels: Record<Profession, string> = {
  DEVELOPER: '개발자',
  WRITER: '작가',
  MARKETER: '마케터',
  DESIGNER: '디자이너',
  PM: '프로젝트 매니저 (PM)',
  OTHER: '기타',
};

export default function ProfileForm({ initialData }: ProfileFormProps) {
  const [formData, setFormData] = useState({
    name: initialData.name || '',
    profession: initialData.profession || '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setIsLoading(true);

    // Client-side validation
    if (formData.name && (formData.name.length < 2 || formData.name.length > 50)) {
      setError('이름은 2자 이상 50자 이하로 입력하세요');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name || null,
          profession: formData.profession || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || '프로필 업데이트에 실패했습니다');
        setIsLoading(false);
        return;
      }

      // Success
      setSuccess(true);
      setIsLoading(false);

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
    } catch (error) {
      console.error('Profile update error:', error);
      setError('서버 오류가 발생했습니다');
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-600 rounded-md text-sm">
          프로필이 업데이트되었습니다
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          disabled
          value={initialData.email}
          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600 cursor-not-allowed"
        />
        <p className="mt-1 text-xs text-gray-500">이메일은 변경할 수 없습니다</p>
      </div>

      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          이름
        </label>
        <input
          id="name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="이름을 입력하세요"
        />
      </div>

      <div>
        <label
          htmlFor="profession"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          직종
        </label>
        <select
          id="profession"
          name="profession"
          value={formData.profession}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">선택하세요</option>
          {Object.entries(professionLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-gray-500">
          직종은 벤치마킹에 사용됩니다
        </p>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? '저장 중...' : '저장'}
      </button>

      <div className="mt-6 text-center">
        <a
          href="/dashboard"
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          ← 대시보드로 돌아가기
        </a>
      </div>
    </form>
  );
}
