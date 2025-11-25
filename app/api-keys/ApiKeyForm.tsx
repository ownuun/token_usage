'use client';

import { useState } from 'react';

interface ApiKeyFormProps {
  provider: 'CLAUDE' | 'OPENAI' | 'GEMINI';
}

export default function ApiKeyForm({ provider }: ApiKeyFormProps) {
  const [apiKey, setApiKey] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider,
          apiKey: apiKey.trim(),
          nickname: nickname.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to register API key');
      }

      // Success
      setSuccess(true);
      setApiKey('');
      setNickname('');

      // Auto-hide success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('API key registration error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* API Key Input */}
      <div>
        <label htmlFor={`${provider}-key`} className="block text-sm font-medium text-gray-700 mb-1">
          API 키
        </label>
        <input
          id={`${provider}-key`}
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === 'OPENAI' ? 'sk-...' : provider === 'CLAUDE' ? 'sk-ant-...' : 'AIza...'}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
          disabled={loading}
        />
      </div>

      {/* Nickname Input */}
      <div>
        <label htmlFor={`${provider}-nickname`} className="block text-sm font-medium text-gray-700 mb-1">
          별칭 (선택)
        </label>
        <input
          id={`${provider}-nickname`}
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={`예: ${provider === 'OPENAI' ? 'My OpenAI Key' : provider === 'CLAUDE' ? 'My Claude Key' : 'My Gemini Key'}`}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-md">
          <p className="text-sm text-green-600">✓ API 키가 등록되었습니다</p>
        </div>
      )}

      {/* Key Format Hint */}
      <div className="text-xs text-gray-500 mt-1">
        {provider === 'OPENAI' && '• OpenAI 키는 "sk-"로 시작해야 합니다'}
        {provider === 'CLAUDE' && '• Anthropic 키는 "sk-ant-"로 시작해야 합니다'}
        {provider === 'GEMINI' && '• Gemini 키는 "AIza"로 시작해야 합니다'}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || !apiKey.trim()}
        className={`w-full py-2 px-4 rounded-md font-medium text-white transition-colors ${
          loading || !apiKey.trim()
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center">
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            API 키 검증 중...
          </span>
        ) : (
          '등록'
        )}
      </button>
    </form>
  );
}
