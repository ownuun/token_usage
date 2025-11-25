import { render, screen, fireEvent } from '@testing-library/react';
import DatePickerModal from './DatePickerModal';

// Mock react-datepicker
jest.mock('react-datepicker', () => {
  return function MockDatePicker({ selected, onChange, ...props }: any) {
    return (
      <input
        type="date"
        value={selected?.toISOString().split('T')[0] || ''}
        onChange={(e) => {
          if (e.target.value) {
            onChange(new Date(e.target.value));
          }
        }}
        data-testid={props['data-testid'] || 'date-picker'}
        {...props}
      />
    );
  };
});

describe('DatePickerModal', () => {
  const mockOnConfirm = jest.fn();
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders modal with date pickers', () => {
    render(<DatePickerModal onConfirm={mockOnConfirm} onCancel={mockOnCancel} />);

    expect(screen.getByText('날짜 범위 선택')).toBeInTheDocument();
    expect(screen.getByText('시작 날짜')).toBeInTheDocument();
    expect(screen.getByText('종료 날짜')).toBeInTheDocument();
    expect(screen.getByText('취소')).toBeInTheDocument();
    expect(screen.getByText('확인')).toBeInTheDocument();
  });

  it('calls onCancel when cancel button is clicked', () => {
    render(<DatePickerModal onConfirm={mockOnConfirm} onCancel={mockOnCancel} />);

    const cancelButton = screen.getByText('취소');
    fireEvent.click(cancelButton);

    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when clicking outside the modal', () => {
    const { container } = render(
      <DatePickerModal onConfirm={mockOnConfirm} onCancel={mockOnCancel} />
    );

    // Click on the overlay (first child of container)
    const overlay = container.firstChild as HTMLElement;
    fireEvent.click(overlay);

    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('does not close modal when clicking inside', () => {
    render(<DatePickerModal onConfirm={mockOnConfirm} onCancel={mockOnCancel} />);

    const modalContent = screen.getByText('날짜 범위 선택').closest('div');
    if (modalContent) {
      fireEvent.click(modalContent);
    }

    expect(mockOnCancel).not.toHaveBeenCalled();
  });

  it('calls onConfirm with dates when confirm button is clicked', () => {
    render(<DatePickerModal onConfirm={mockOnConfirm} onCancel={mockOnCancel} />);

    const confirmButton = screen.getByText('확인');
    fireEvent.click(confirmButton);

    expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    expect(mockOnConfirm).toHaveBeenCalledWith(
      expect.any(Date),
      expect.any(Date)
    );
  });
});
