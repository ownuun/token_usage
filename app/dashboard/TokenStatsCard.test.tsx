import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TokenStatsCard from './TokenStatsCard';

// Mock fetch globally
global.fetch = jest.fn();

// Helper function to create a QueryClient for each test
function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false, // Disable retries for tests
      },
    },
  });
}

// Helper function to render with React Query provider
function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

describe('TokenStatsCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should display loading skeleton initially', () => {
    // Arrange
    (global.fetch as jest.Mock).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    const loadingSkeleton = document.querySelector('.animate-pulse');
    expect(loadingSkeleton).toBeInTheDocument();
  });

  it('should display token stats with comma formatting', async () => {
    // Arrange
    const mockData = {
      totalTokens: 1234567,
      totalCost: '12.345678',
      byProvider: [
        {
          provider: 'OPENAI',
          totalTokens: 800000,
          cost: '8.0',
        },
        {
          provider: 'CLAUDE',
          totalTokens: 434567,
          cost: '4.345678',
        },
      ],
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    await waitFor(() => {
      expect(screen.getByText('총 토큰 사용량')).toBeInTheDocument();
    });

    // Check total tokens with comma formatting (AC #2)
    expect(screen.getByText('1,234,567')).toBeInTheDocument();

    // Check provider breakdown (AC #3)
    expect(screen.getByText('OPENAI:')).toBeInTheDocument();
    expect(screen.getByText('800,000')).toBeInTheDocument();
    expect(screen.getByText('CLAUDE:')).toBeInTheDocument();
    expect(screen.getByText('434,567')).toBeInTheDocument();

    // Check estimated cost
    expect(screen.getByText('예상 비용:')).toBeInTheDocument();
    expect(screen.getByText('$12.3457')).toBeInTheDocument();
  });

  it('should display error message on fetch failure', async () => {
    // Arrange
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    await waitFor(() => {
      expect(
        screen.getByText('데이터를 불러오는데 실패했습니다.')
      ).toBeInTheDocument();
    });
  });

  it('should display zero tokens when no usage data', async () => {
    // Arrange
    const mockData = {
      totalTokens: 0,
      totalCost: '0.000000',
      byProvider: [],
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    await waitFor(() => {
      expect(screen.getByText('총 토큰 사용량')).toBeInTheDocument();
    });

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('$0.0000')).toBeInTheDocument();
  });

  it('should format large numbers correctly', async () => {
    // Arrange
    const mockData = {
      totalTokens: 987654321,
      totalCost: '9876.543210',
      byProvider: [
        {
          provider: 'GEMINI',
          totalTokens: 987654321,
          cost: '9876.543210',
        },
      ],
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    await waitFor(() => {
      expect(screen.getByText('총 토큰 사용량')).toBeInTheDocument();
    });

    // Verify comma formatting for large numbers (checking heading text)
    const heading = screen.getByText('총 토큰 사용량').nextSibling as HTMLElement;
    expect(heading.textContent).toContain('987,654,321');
  });

  it('should make correct API call', async () => {
    // Arrange
    const mockData = {
      totalTokens: 1000,
      totalCost: '1.0',
      byProvider: [],
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert - Story 4.4: Now includes default range parameter
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/tokens/stats?range=all');
    });
  });

  it('should handle network errors gracefully', async () => {
    // Arrange
    (global.fetch as jest.Mock).mockRejectedValueOnce(
      new Error('Network error')
    );

    // Act
    renderWithQueryClient(<TokenStatsCard />);

    // Assert
    await waitFor(() => {
      expect(
        screen.getByText('데이터를 불러오는데 실패했습니다.')
      ).toBeInTheDocument();
    });
  });
});
