'use client';

import { useState } from 'react';
import RequestDetailModal from './RequestDetailModal';
import RequestSearch from './RequestSearch';

interface Request {
  id: string;
  provider: string;
  model: string;
  promptPreview: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: string;
  projectTag: string | null;
  customTags: string[];
  source: string;
  createdAt: string;
  matchesPrompt?: boolean;
  matchesResponse?: boolean;
}

interface RequestTimelineProps {
  initialRequests: Request[];
  initialTotal: number;
}

export default function RequestTimeline({ initialRequests, initialTotal }: RequestTimelineProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [total] = useState(initialTotal);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadMore = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/requests?page=${page + 1}&limit=20`);
      const data = await response.json();

      setRequests((prev) => [...prev, ...data.requests]);
      setPage((prev) => prev + 1);
    } catch (error) {
      console.error('Failed to load more requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (results: Request[], query: string) => {
    setIsSearchMode(true);
    setSearchQuery(query);
    setRequests(results);
  };

  const handleClearSearch = () => {
    setIsSearchMode(false);
    setSearchQuery('');
    setRequests(initialRequests);
    setPage(1);
  };

  const highlightText = (text: string, query: string) => {
    if (!query || !isSearchMode) return text;

    const parts = text.split(new RegExp(`(${query})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 font-semibold">
          {part}
        </mark>
      ) : (
        part
      )
    );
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
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = diff / (1000 * 60 * 60);

    if (hours < 1) {
      const minutes = Math.floor(diff / (1000 * 60));
      return `${minutes}분 전`;
    } else if (hours < 24) {
      return `${Math.floor(hours)}시간 전`;
    } else {
      return date.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  };

  if (requests.length === 0) {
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
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">요청 내역이 없습니다</h3>
        <p className="mt-1 text-sm text-gray-500">
          LifeToken SDK를 사용하여 AI 요청을 시작하세요
        </p>
      </div>
    );
  }

  return (
    <>
      <RequestSearch
        onSearch={handleSearch}
        onClear={handleClearSearch}
        isSearching={loading}
      />

      {isSearchMode && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-sm font-medium text-blue-900">
              "{searchQuery}" 검색 결과: {requests.length}건
            </span>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {requests.map((request) => (
          <div
            key={request.id}
            onClick={() => setSelectedRequestId(request.id)}
            className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {/* Header */}
                <div className="flex items-center gap-3 mb-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${getProviderColor(
                      request.provider
                    )}`}
                  >
                    {request.provider}
                  </span>
                  <span className="text-sm text-gray-600">{request.model}</span>
                  {request.projectTag && (
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs">
                      {request.projectTag}
                    </span>
                  )}
                  <span className="text-xs text-gray-500">{formatDate(request.createdAt)}</span>
                </div>

                {/* Prompt Preview */}
                <div className="mb-3">
                  <p className="text-sm text-gray-700 line-clamp-2">
                    {highlightText(request.promptPreview, searchQuery)}
                  </p>
                  {isSearchMode && (request.matchesPrompt || request.matchesResponse) && (
                    <div className="flex gap-2 mt-1">
                      {request.matchesPrompt && (
                        <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded">
                          프롬프트 일치
                        </span>
                      )}
                      {request.matchesResponse && (
                        <span className="text-xs px-2 py-0.5 bg-green-100 text-green-800 rounded">
                          응답 일치
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <div>
                    <span className="font-medium">토큰:</span> {request.totalTokens.toLocaleString()}
                    <span className="text-gray-400 ml-1">
                      ({request.promptTokens} + {request.completionTokens})
                    </span>
                  </div>
                  <div>
                    <span className="font-medium">비용:</span> ${parseFloat(request.estimatedCost).toFixed(4)}
                  </div>
                  <div>
                    <span className="font-medium">출처:</span> {request.source}
                  </div>
                </div>

                {/* Tags */}
                {request.customTags.length > 0 && (
                  <div className="mt-2 flex gap-2">
                    {request.customTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Arrow Icon */}
              <div className="ml-4 text-gray-400">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Load More Button */}
      {!isSearchMode && requests.length < total && (
        <div className="mt-8 text-center">
          <button
            onClick={loadMore}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '로딩 중...' : '더 보기'}
          </button>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRequestId && (
        <RequestDetailModal
          requestId={selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
        />
      )}
    </>
  );
}
