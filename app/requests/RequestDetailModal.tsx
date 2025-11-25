'use client';

import { useState, useEffect } from 'react';

interface RequestDetail {
  id: string;
  provider: string;
  model: string;
  promptText: string;
  responseText: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: string;
  projectTag: string | null;
  customTags: string[];
  source: string;
  createdAt: string;
}

interface RequestDetailModalProps {
  requestId: string;
  onClose: () => void;
}

export default function RequestDetailModal({ requestId, onClose }: RequestDetailModalProps) {
  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editingTags, setEditingTags] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [availableTags, setAvailableTags] = useState<Array<{ tag: string; count: number }>>([]);
  const [savingTags, setSavingTags] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await fetch(`/api/requests/${requestId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch request details');
        }
        const data = await response.json();
        setRequest(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [requestId]);

  useEffect(() => {
    const fetchTags = async () => {
      try {
        const response = await fetch('/api/requests/tags');
        if (response.ok) {
          const data = await response.json();
          setAvailableTags(data.tags);
        }
      } catch (err) {
        console.error('Failed to load tags:', err);
      }
    };
    fetchTags();
  }, []);

  const addTag = (tag: string) => {
    if (!request) return;
    const trimmedTag = tag.trim();
    if (trimmedTag && !request.customTags.includes(trimmedTag)) {
      setRequest({
        ...request,
        customTags: [...request.customTags, trimmedTag],
      });
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (!request) return;
    setRequest({
      ...request,
      customTags: request.customTags.filter((tag) => tag !== tagToRemove),
    });
  };

  const saveTags = async () => {
    if (!request) return;
    setSavingTags(true);
    try {
      const response = await fetch(`/api/requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customTags: request.customTags }),
      });

      if (!response.ok) {
        throw new Error('Failed to save tags');
      }

      setEditingTags(false);
    } catch (err) {
      console.error('Failed to save tags:', err);
      setError('태그 저장에 실패했습니다');
    } finally {
      setSavingTags(false);
    }
  };

  const filteredSuggestions = availableTags.filter(
    (t) =>
      t.tag.toLowerCase().includes(tagInput.toLowerCase()) &&
      !request?.customTags.includes(t.tag)
  );

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-4xl w-full my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">요청 상세</h2>
            {request && (
              <p className="text-sm text-gray-500 mt-1">{formatDate(request.createdAt)}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {loading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          {request && (
            <div className="space-y-6">
              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 pb-6 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Provider & Model</h3>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium border ${getProviderColor(
                        request.provider
                      )}`}
                    >
                      {request.provider}
                    </span>
                    <span className="text-gray-700">{request.model}</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Token Usage</h3>
                  <p className="text-lg font-semibold text-gray-900">
                    {request.totalTokens.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    Prompt: {request.promptTokens} / Completion: {request.completionTokens}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Estimated Cost</h3>
                  <p className="text-lg font-semibold text-gray-900">
                    ${parseFloat(request.estimatedCost).toFixed(4)}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Source</h3>
                  <p className="text-gray-700">{request.source}</p>
                </div>

                {request.projectTag && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500 mb-2">Project</h3>
                    <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded text-sm">
                      {request.projectTag}
                    </span>
                  </div>
                )}

                <div className="col-span-2">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-sm font-medium text-gray-500">Tags</h3>
                    {!editingTags ? (
                      <button
                        onClick={() => setEditingTags(true)}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        편집
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setEditingTags(false);
                            // Reload to reset changes
                            window.location.reload();
                          }}
                          className="text-xs text-gray-600 hover:text-gray-700"
                          disabled={savingTags}
                        >
                          취소
                        </button>
                        <button
                          onClick={saveTags}
                          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          disabled={savingTags}
                        >
                          {savingTags ? '저장 중...' : '저장'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mb-2">
                    {request.customTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center gap-1"
                      >
                        #{tag}
                        {editingTags && (
                          <button
                            onClick={() => removeTag(tag)}
                            className="text-red-600 hover:text-red-700 ml-1"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                    {request.customTags.length === 0 && !editingTags && (
                      <span className="text-xs text-gray-400">태그 없음</span>
                    )}
                  </div>

                  {editingTags && (
                    <div className="relative">
                      <input
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(tagInput);
                          }
                        }}
                        placeholder="태그 입력 후 Enter..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      {tagInput && filteredSuggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredSuggestions.map((suggestion) => (
                            <button
                              key={suggestion.tag}
                              onClick={() => addTag(suggestion.tag)}
                              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex justify-between items-center"
                            >
                              <span>#{suggestion.tag}</span>
                              <span className="text-xs text-gray-500">
                                {suggestion.count}회 사용
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Prompt */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Prompt</h3>
                  <button
                    onClick={() => copyToClipboard(request.promptText, 'prompt')}
                    className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    {copiedField === 'prompt' ? (
                      <>
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                          <path d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                        </svg>
                        복사됨
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                        복사
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <pre className="text-sm text-gray-900 whitespace-pre-wrap font-mono">
                    {request.promptText}
                  </pre>
                </div>
              </div>

              {/* Response */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Response</h3>
                  <button
                    onClick={() => copyToClipboard(request.responseText, 'response')}
                    className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    {copiedField === 'response' ? (
                      <>
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                          <path d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                        </svg>
                        복사됨
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                        복사
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <pre className="text-sm text-gray-900 whitespace-pre-wrap font-mono">
                    {request.responseText}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
