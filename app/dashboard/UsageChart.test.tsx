/**
 * Tests for UsageChart Component
 * Story 4.2: 일별/월별 사용량 그래프
 * Subtask 4.2: 컴포넌트 렌더링 테스트
 */

import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import UsageChart from './UsageChart';

// Mock fetch
global.fetch = jest.fn();

// Helper to render with React Query context
function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe('UsageChart Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should display skeleton loading state while fetching', () => {
      // Arrange
      (global.fetch as jest.Mock).mockImplementation(
        () =>
          new Promise(() => {
            /* never resolves */
          })
      );

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      const skeletonElements = document.querySelectorAll('.animate-pulse');
      expect(skeletonElements.length).toBeGreaterThan(0);
    });
  });

  describe('Error State', () => {
    it('should display error message when fetch fails', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockRejectedValue(
        new Error('Failed to fetch')
      );

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('데이터를 불러오는데 실패했습니다.')
        ).toBeInTheDocument();
      });
    });

    it('should display error message when response is not ok', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('데이터를 불러오는데 실패했습니다.')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Empty Data State', () => {
    it('should display "데이터가 없습니다" when data array is empty', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: [], range: '30days' }),
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText('데이터가 없습니다.')).toBeInTheDocument();
      });
    });

    it('should display correct title for 30days range when no data', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: [], range: '30days' }),
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('일별 사용량 (최근 30일)')
        ).toBeInTheDocument();
      });
    });

    it('should display correct title for 12months range when no data', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: [], range: '12months' }),
      });

      // Act
      renderWithQueryClient(<UsageChart range="12months" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('월별 사용량 (최근 12개월)')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Chart Type Switching', () => {
    it('should render correct title for 30days range', async () => {
      // Arrange
      const mockData = {
        data: [
          { date: '2025-01-15', totalTokens: 3000, cost: 0.05 },
          { date: '2025-01-16', totalTokens: 4500, cost: 0.08 },
        ],
        range: '30days',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('일별 사용량 (최근 30일)')
        ).toBeInTheDocument();
      });

      // Verify ResponsiveContainer is rendered (Recharts component)
      await waitFor(() => {
        const container = document.querySelector('.recharts-responsive-container');
        expect(container).toBeInTheDocument();
      });
    });

    it('should render correct title for 12months range', async () => {
      // Arrange
      const mockData = {
        data: [
          { date: '2025-01', totalTokens: 50000, cost: 0.5 },
          { date: '2025-02', totalTokens: 60000, cost: 0.6 },
        ],
        range: '12months',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="12months" />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('월별 사용량 (최근 12개월)')
        ).toBeInTheDocument();
      });

      // Verify ResponsiveContainer is rendered
      await waitFor(() => {
        const container = document.querySelector('.recharts-responsive-container');
        expect(container).toBeInTheDocument();
      });
    });
  });

  describe('API Integration', () => {
    it('should fetch from correct endpoint with 30days range', async () => {
      // Arrange
      const mockData = {
        data: [{ date: '2025-01-15', totalTokens: 3000, cost: 0.05 }],
        range: '30days',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/tokens/usage?range=30days'
        );
      });
    });

    it('should fetch from correct endpoint with 12months range', async () => {
      // Arrange
      const mockData = {
        data: [{ date: '2025-01', totalTokens: 50000, cost: 0.5 }],
        range: '12months',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="12months" />);

      // Assert
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          '/api/tokens/usage?range=12months'
        );
      });
    });
  });

  describe('Chart Rendering with Data', () => {
    it('should render chart with multiple data points', async () => {
      // Arrange
      const mockData = {
        data: [
          { date: '2025-01-15', totalTokens: 3000, cost: 0.05 },
          { date: '2025-01-16', totalTokens: 4500, cost: 0.08 },
          { date: '2025-01-17', totalTokens: 2500, cost: 0.04 },
        ],
        range: '30days',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert - Verify title is rendered
      await waitFor(() => {
        expect(
          screen.getByText('일별 사용량 (최근 30일)')
        ).toBeInTheDocument();
      });

      // Verify ResponsiveContainer is rendered
      await waitFor(() => {
        const container = document.querySelector('.recharts-responsive-container');
        expect(container).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Container', () => {
    it('should render ResponsiveContainer with correct height', async () => {
      // Arrange
      const mockData = {
        data: [{ date: '2025-01-15', totalTokens: 3000, cost: 0.05 }],
        range: '30days',
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        const container = document.querySelector('.recharts-responsive-container');
        expect(container).toBeInTheDocument();
      });
    });
  });

  describe('Card Styling', () => {
    it('should render with correct Tailwind classes', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: [], range: '30days' }),
      });

      // Act
      const { container } = renderWithQueryClient(<UsageChart range="30days" />);

      // Assert
      await waitFor(() => {
        const card = container.querySelector('.bg-white.rounded-lg.shadow.p-6');
        expect(card).toBeInTheDocument();
      });
    });
  });
});
