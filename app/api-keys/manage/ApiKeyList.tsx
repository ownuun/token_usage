'use client';

import { useState } from 'react';
import EditKeyModal from './EditKeyModal';
import DeleteConfirmDialog from './DeleteConfirmDialog';

interface ApiKey {
  id: string;
  provider: string;
  nickname: string | null;
  isActive: boolean;
  maskedKey: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ApiKeyListProps {
  apiKeys: ApiKey[];
}

export default function ApiKeyList({ apiKeys: initialKeys }: ApiKeyListProps) {
  const [apiKeys, setApiKeys] = useState(initialKeys);
  const [editingKey, setEditingKey] = useState<ApiKey | null>(null);
  const [deletingKey, setDeletingKey] = useState<ApiKey | null>(null);

  const handleToggleActive = async (keyId: string) => {
    try {
      const response = await fetch(`/api/api-keys/${keyId}/toggle`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to toggle key status');
      }

      const { isActive } = await response.json();

      // Update local state
      setApiKeys((keys) =>
        keys.map((key) =>
          key.id === keyId ? { ...key, isActive } : key
        )
      );
    } catch (error) {
      console.error('Toggle error:', error);
      alert('활성화 상태 변경에 실패했습니다.');
    }
  };

  const handleEdit = (key: ApiKey) => {
    setEditingKey(key);
  };

  const handleDelete = (key: ApiKey) => {
    setDeletingKey(key);
  };

  const handleEditComplete = () => {
    setEditingKey(null);
    // Reload page to get updated keys
    window.location.reload();
  };

  const handleDeleteComplete = () => {
    setDeletingKey(null);
    // Reload page to get updated keys
    window.location.reload();
  };

  const getProviderColor = (provider: string) => {
    switch (provider) {
      case 'CLAUDE':
      case 'ANTHROPIC':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'OPENAI':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'GEMINI':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getProviderName = (provider: string) => {
    switch (provider) {
      case 'CLAUDE':
      case 'ANTHROPIC':
        return 'Claude (Anthropic)';
      case 'OPENAI':
        return 'GPT (OpenAI)';
      case 'GEMINI':
        return 'Gemini (Google)';
      default:
        return provider;
    }
  };

  if (apiKeys.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg shadow border border-gray-200">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">등록된 API 키가 없습니다</h3>
        <p className="mt-1 text-sm text-gray-500">
          AI 서비스 API 키를 등록하여 토큰 사용량 추적을 시작하세요
        </p>
        <div className="mt-6">
          <a
            href="/api-keys"
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            + 새 키 등록
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {apiKeys.map((key) => (
          <div
            key={key.id}
            className="bg-white rounded-lg shadow border border-gray-200 p-6"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {/* Provider Badge */}
                <div className="flex items-center gap-3 mb-3">
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium border ${getProviderColor(
                      key.provider
                    )}`}
                  >
                    {getProviderName(key.provider)}
                  </span>
                  {key.nickname && (
                    <span className="text-sm text-gray-600">{key.nickname}</span>
                  )}
                </div>

                {/* Masked Key */}
                <div className="mb-3">
                  <code className="text-sm bg-gray-100 px-3 py-2 rounded border border-gray-300 font-mono">
                    {key.maskedKey}
                  </code>
                </div>

                {/* Metadata */}
                <div className="text-xs text-gray-500 space-y-1">
                  <div>생성일: {new Date(key.createdAt).toLocaleDateString('ko-KR')}</div>
                  <div>
                    수정일: {new Date(key.updatedAt).toLocaleDateString('ko-KR')}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="ml-4 flex flex-col gap-2">
                <button
                  onClick={() => handleToggleActive(key.id)}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    key.isActive
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }`}
                >
                  {key.isActive ? '활성' : '비활성'}
                </button>
                <button
                  onClick={() => handleEdit(key)}
                  className="px-3 py-1 text-sm font-medium rounded-md bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
                >
                  수정
                </button>
                <button
                  onClick={() => handleDelete(key)}
                  className="px-3 py-1 text-sm font-medium rounded-md bg-red-100 text-red-800 hover:bg-red-200 transition-colors"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modals */}
      {editingKey && (
        <EditKeyModal
          apiKey={editingKey}
          onClose={() => setEditingKey(null)}
          onComplete={handleEditComplete}
        />
      )}

      {deletingKey && (
        <DeleteConfirmDialog
          apiKey={deletingKey}
          onClose={() => setDeletingKey(null)}
          onComplete={handleDeleteComplete}
        />
      )}
    </>
  );
}
