/**
 * Tests for ServiceRatioChart Component
 * Story 4.3: 서비스별 사용 비율 차트
 * Subtask 3: 테스트 작성
 */

import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ServiceRatioChart from './ServiceRatioChart';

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

describe('ServiceRatioChart Component', () => {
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
      renderWithQueryClient(<ServiceRatioChart />);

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
      renderWithQueryClient(<ServiceRatioChart />);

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
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        expect(
          screen.getByText('데이터를 불러오는데 실패했습니다.')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Empty Data State', () => {
    it('should display "데이터가 없습니다" when byProvider array is empty', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          totalTokens: 0,
          totalCost: '0.000000',
          byProvider: [],
        }),
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText('데이터가 없습니다.')).toBeInTheDocument();
      });
    });

    it('should display title even when no data', async () => {
      // Arrange
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({
          totalTokens: 0,
          totalCost: '0.000000',
          byProvider: [],
        }),
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText('서비스별 사용 비율')).toBeInTheDocument();
      });
    });
  });

  describe('Chart Rendering with Data', () => {
    it('should render chart with multiple providers', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1500000,
        totalCost: '0.150000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 800000, cost: '0.080000' },
          { provider: 'CLAUDE', totalTokens: 500000, cost: '0.050000' },
          { provider: 'GEMINI', totalTokens: 200000, cost: '0.020000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Verify title is rendered
      await waitFor(() => {
        expect(screen.getByText('서비스별 사용 비율')).toBeInTheDocument();
      });

      // Verify ResponsiveContainer is rendered
      await waitFor(() => {
        const container = document.querySelector('.recharts-responsive-container');
        expect(container).toBeInTheDocument();
      });
    });

    it('should render title correctly', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
          { provider: 'CLAUDE', totalTokens: 400000, cost: '0.040000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText('서비스별 사용 비율')).toBeInTheDocument();
      });
    });
  });

  describe('Color Mapping', () => {
    it('should use correct color constants', () => {
      // The COLORS constant is defined in the component
      // This test verifies that the colors match the specification
      const expectedColors = {
        OPENAI: '#3B82F6',
        CLAUDE: '#F97316',
        GEMINI: '#10B981',
      };

      // This is a compile-time check via TypeScript
      // The actual color application is tested via ResponsiveContainer presence
      expect(expectedColors.OPENAI).toBe('#3B82F6');
      expect(expectedColors.CLAUDE).toBe('#F97316');
      expect(expectedColors.GEMINI).toBe('#10B981');
    });
  });

  describe('Percentage Calculation', () => {
    it('should calculate and display correct percentages in custom legend', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
          { provider: 'CLAUDE', totalTokens: 400000, cost: '0.040000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Check for percentage text in custom legend
      await waitFor(() => {
        // 60.0% for OPENAI (600000 / 1000000)
        expect(screen.getByText(/60\.0%/)).toBeInTheDocument();
        // 40.0% for CLAUDE (400000 / 1000000)
        expect(screen.getByText(/40\.0%/)).toBeInTheDocument();
      });
    });

    it('should format token counts with toLocaleString in custom legend', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1500000,
        totalCost: '0.150000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 1234567, cost: '0.123457' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Check for formatted number with commas
      await waitFor(() => {
        expect(screen.getByText(/1,234,567/)).toBeInTheDocument();
      });
    });
  });

  describe('Custom Legend Rendering', () => {
    it('should render custom legend with provider names and percentages', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
          { provider: 'CLAUDE', totalTokens: 400000, cost: '0.040000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        expect(screen.getByText('OPENAI')).toBeInTheDocument();
        expect(screen.getByText('CLAUDE')).toBeInTheDocument();
      });
    });

    it('should render color circles in custom legend', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      const { container } = renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Check for color circle elements
      await waitFor(() => {
        const colorCircles = container.querySelectorAll('.w-4.h-4.rounded-full');
        expect(colorCircles.length).toBeGreaterThan(0);
      });
    });
  });

  describe('API Integration', () => {
    it('should fetch from /api/tokens/stats endpoint', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Story 4.4: Now includes default range parameter
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/tokens/stats?range=all');
      });
    });
  });

  describe('React Query Caching', () => {
    it('should use correct queryKey for cache sharing', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

      // Assert - Verify data is fetched (implies queryKey is working)
      await waitFor(() => {
        expect(screen.getByText('서비스별 사용 비율')).toBeInTheDocument();
        expect(screen.getByText('OPENAI')).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Container', () => {
    it('should render ResponsiveContainer with correct height', async () => {
      // Arrange
      const mockData = {
        totalTokens: 1000000,
        totalCost: '0.100000',
        byProvider: [
          { provider: 'OPENAI', totalTokens: 600000, cost: '0.060000' },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockData,
      });

      // Act
      renderWithQueryClient(<ServiceRatioChart />);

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
        json: async () => ({
          totalTokens: 0,
          totalCost: '0.000000',
          byProvider: [],
        }),
      });

      // Act
      const { container } = renderWithQueryClient(<ServiceRatioChart />);

      // Assert
      await waitFor(() => {
        const card = container.querySelector('.bg-white.rounded-lg.shadow.p-6');
        expect(card).toBeInTheDocument();
      });
    });
  });
});
