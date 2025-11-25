'use client';

import { useState } from 'react';

interface ApiKey {
  id: string;
  provider: string;
  nickname: string | null;
  maskedKey: string;
}

interface DeleteConfirmDialogProps {
  apiKey: ApiKey;
  onClose: () => void;
  onComplete: () => void;
}

export default function DeleteConfirmDialog({
  apiKey,
  onClose,
  onComplete,
}: DeleteConfirmDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/api-keys/${apiKey.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete API key');
      }

      // Success
      onComplete();
    } catch (err) {
      console.error('API key deletion error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">API 키 삭제</h2>

        <div className="mb-6">
          <p className="text-gray-700 mb-4">
            정말로 이 API 키를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
          </p>

          {/* Key Info */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="text-sm space-y-2">
              <div>
                <span className="font-medium text-gray-700">제공자:</span>{' '}
                <span className="text-gray-900">{apiKey.provider}</span>
              </div>
              {apiKey.nickname && (
                <div>
                  <span className="font-medium text-gray-700">별칭:</span>{' '}
                  <span className="text-gray-900">{apiKey.nickname}</span>
                </div>
              )}
              <div>
                <span className="font-medium text-gray-700">키:</span>{' '}
                <code className="text-gray-900 text-xs">{apiKey.maskedKey}</code>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '삭제 중...' : '삭제'}
          </button>
        </div>
      </div>
    </div>
  );
}
