import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter, useSearchParams } from 'next/navigation';
import DateRangeFilter from './DateRangeFilter';

// Mock Next.js navigation hooks
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

// Mock DatePickerModal
jest.mock('./DatePickerModal', () => {
  return function MockDatePickerModal({ onConfirm, onCancel }: any) {
    return (
      <div data-testid="date-picker-modal">
        <button onClick={() => onConfirm(new Date('2025-01-01'), new Date('2025-01-31'))}>
          Mock Confirm
        </button>
        <button onClick={onCancel}>Mock Cancel</button>
      </div>
    );
  };
});

describe('DateRangeFilter', () => {
  const mockPush = jest.fn();
  const mockSearchParams = new URLSearchParams();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams);
  });

  it('renders dropdown with all range options', () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();

    expect(screen.getByText('오늘')).toBeInTheDocument();
    expect(screen.getByText('이번 주')).toBeInTheDocument();
    expect(screen.getByText('이번 달')).toBeInTheDocument();
    expect(screen.getByText('전체')).toBeInTheDocument();
    expect(screen.getByText('커스텀 범위')).toBeInTheDocument();
  });

  it('updates URL when selecting a range option', () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'week' } });

    expect(mockPush).toHaveBeenCalledWith('/dashboard?range=week');
  });

  it('shows DatePickerModal when selecting custom range', () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'custom' } });

    expect(screen.getByTestId('date-picker-modal')).toBeInTheDocument();
  });

  it('updates URL with custom dates when confirmed', async () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'custom' } });

    const confirmButton = screen.getByText('Mock Confirm');
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        '/dashboard?range=custom&start=2025-01-01&end=2025-01-31'
      );
    });
  });

  it('closes DatePickerModal when cancelled', async () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'custom' } });

    expect(screen.getByTestId('date-picker-modal')).toBeInTheDocument();

    const cancelButton = screen.getByText('Mock Cancel');
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('date-picker-modal')).not.toBeInTheDocument();
    });
  });

  it('displays current range from URL params', () => {
    const searchParams = new URLSearchParams('range=week');
    (useSearchParams as jest.Mock).mockReturnValue(searchParams);

    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('week');
  });

  it('defaults to "all" when no range param', () => {
    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('all');
  });

  it('clears start/end params when selecting non-custom range', () => {
    const searchParams = new URLSearchParams('range=custom&start=2025-01-01&end=2025-01-31');
    (useSearchParams as jest.Mock).mockReturnValue(searchParams);

    render(<DateRangeFilter />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'week' } });

    // Should only have range param, not start/end
    expect(mockPush).toHaveBeenCalledWith('/dashboard?range=week');
  });
});
