'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';

export default function DeleteAccountDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteClick = () => {
    setIsOpen(true);
    setError('');
  };

  const handleCancel = () => {
    setIsOpen(false);
    setError('');
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    setError('');

    try {
      const response = await fetch('/api/users/me', {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || '계정 삭제에 실패했습니다');
        setIsDeleting(false);
        return;
      }

      // Success - sign out and redirect to home
      await signOut({ redirect: true, callbackUrl: '/' });
    } catch (error) {
      console.error('Account deletion error:', error);
      setError('서버 오류가 발생했습니다');
      setIsDeleting(false);
    }
  };

  return (
    <div className="mt-8 pt-6 border-t border-gray-200">
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <h3 className="text-sm font-semibold text-red-800 mb-2">위험 구역</h3>
        <p className="text-sm text-red-600 mb-3">
          계정을 삭제하면 모든 데이터가 영구적으로 삭제됩니다.
        </p>
        <button
          onClick={handleDeleteClick}
          className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-medium"
        >
          계정 삭제
        </button>
      </div>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              정말 삭제하시겠습니까?
            </h2>

            <div className="mb-6">
              <p className="text-gray-700 mb-2">
                이 작업은 되돌릴 수 없습니다.
              </p>
              <p className="text-gray-700 font-semibold">
                모든 데이터가 영구적으로 삭제됩니다:
              </p>
              <ul className="mt-2 ml-5 list-disc text-sm text-gray-600">
                <li>계정 정보</li>
                <li>API 키</li>
                <li>토큰 사용 기록</li>
                <li>팀 멤버십</li>
                <li>기타 모든 관련 데이터</li>
              </ul>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleCancel}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                취소
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              >
                {isDeleting ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
