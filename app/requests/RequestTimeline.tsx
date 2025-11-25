'use client';

import { useState, useEffect } from 'react';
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

interface ProjectStats {
  projectTag: string;
  totalRequests: number;
  totalTokens: number;
  totalCost: string;
  providers: string[];
  lastUsed: string;
}

interface TagStats {
  tag: string;
  count: number;
  totalTokens: number;
  totalCost: string;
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
  const [viewMode, setViewMode] = useState<'timeline' | 'projects' | 'tags'>('timeline');
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectStats[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [tags, setTags] = useState<TagStats[]>([]);

  // Load projects data
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const response = await fetch('/api/requests/by-project');
        const data = await response.json();
        setProjects(data.projects);
      } catch (error) {
        console.error('Failed to load projects:', error);
      }
    };
    loadProjects();
  }, []);

  // Load tags data
  useEffect(() => {
    const loadTags = async () => {
      try {
        const response = await fetch('/api/requests/tags');
        const data = await response.json();
        setTags(data.tags);
      } catch (error) {
        console.error('Failed to load tags:', error);
      }
    };
    loadTags();
  }, []);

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

  const handleProjectClick = async (projectTag: string) => {
    setLoading(true);
    setSelectedProject(projectTag);
    try {
      const response = await fetch(`/api/requests?projectTag=${encodeURIComponent(projectTag)}`);
      const data = await response.json();
      setRequests(data.requests);
      setViewMode('timeline');
    } catch (error) {
      console.error('Failed to load project requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearProjectFilter = () => {
    setSelectedProject(null);
    setRequests(initialRequests);
    setPage(1);
  };

  const handleTagClick = (tag: string) => {
    setSelectedTag(tag);
    // Filter requests by tag on client side
    const filtered = initialRequests.filter((req) =>
      req.customTags.includes(tag)
    );
    setRequests(filtered);
    setViewMode('timeline');
  };

  const handleClearTagFilter = () => {
    setSelectedTag(null);
    setRequests(initialRequests);
    setPage(1);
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
      {/* View Mode Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex gap-8">
          <button
            onClick={() => setViewMode('timeline')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'timeline'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            타임라인
          </button>
          <button
            onClick={() => setViewMode('projects')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'projects'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            프로젝트별 ({projects.length})
          </button>
          <button
            onClick={() => setViewMode('tags')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'tags'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            태그별 ({tags.length})
          </button>
        </nav>
      </div>

      {viewMode === 'tags' ? (
        // Tags View
        <div className="space-y-4">
          {tags.length === 0 ? (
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
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">사용된 태그가 없습니다</h3>
              <p className="mt-1 text-sm text-gray-500">
                요청에 커스텀 태그를 추가하여 사용 통계를 확인하세요
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      태그
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      사용 횟수
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      총 토큰
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      총 비용
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      액션
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tags.map((tag) => (
                    <tr key={tag.tag} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-sm font-medium">
                          #{tag.tag}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tag.count}회
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tag.totalTokens.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${parseFloat(tag.totalCost).toFixed(4)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleTagClick(tag.tag)}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          필터링
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : viewMode === 'projects' ? (
        // Projects View
        <div className="space-y-4">
          {projects.length === 0 ? (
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
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">프로젝트 태그가 없습니다</h3>
              <p className="mt-1 text-sm text-gray-500">
                API 요청 시 projectTag를 설정하여 프로젝트별로 추적하세요
              </p>
            </div>
          ) : (
            projects.map((project) => (
              <div
                key={project.projectTag}
                onClick={() => handleProjectClick(project.projectTag)}
                className="bg-white rounded-lg shadow border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">{project.projectTag}</h3>
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                        {project.totalRequests} 요청
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">총 토큰 수</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {project.totalTokens.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">총 비용</p>
                        <p className="text-lg font-semibold text-gray-900">
                          ${parseFloat(project.totalCost).toFixed(4)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div>
                        <span className="font-medium">사용 프로바이더:</span>{' '}
                        {project.providers.join(', ')}
                      </div>
                      <div>
                        <span className="font-medium">마지막 사용:</span>{' '}
                        {new Date(project.lastUsed).toLocaleDateString('ko-KR')}
                      </div>
                    </div>
                  </div>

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
            ))
          )}
        </div>
      ) : (
        // Timeline View
        <>
          <RequestSearch
            onSearch={handleSearch}
            onClear={handleClearSearch}
            isSearching={loading}
          />

          {selectedProject && (
            <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z"
                  />
                </svg>
                <span className="text-sm font-medium text-purple-900">
                  프로젝트: {selectedProject}
                </span>
              </div>
              <button
                onClick={handleClearProjectFilter}
                className="text-sm text-purple-700 hover:text-purple-900 font-medium"
              >
                필터 해제
              </button>
            </div>
          )}

          {selectedTag && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-sm font-medium text-green-900">
                  태그: #{selectedTag}
                </span>
              </div>
              <button
                onClick={handleClearTagFilter}
                className="text-sm text-green-700 hover:text-green-900 font-medium"
              >
                필터 해제
              </button>
            </div>
          )}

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
                      <button
                        key={idx}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTagClick(tag);
                        }}
                        className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs hover:bg-gray-200 transition-colors"
                      >
                        #{tag}
                      </button>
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
          {!isSearchMode && !selectedProject && requests.length < total && (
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
        </>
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
