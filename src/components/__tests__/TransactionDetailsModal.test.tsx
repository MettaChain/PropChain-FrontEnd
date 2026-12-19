import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { TransactionDetailsModal } from '@/components/TransactionDetailsModal';
import { toast } from 'sonner';
import type { Transaction } from '@/store/transactionStore';

const mockSavePdf = jest.fn();
const mockAutoTable = jest.fn();
const mockLoggerError = jest.fn();

const translations: Record<string, string> = {
  'transactions.transactionDetails': 'Transaction Details',
  'transactions.pending': 'Pending',
  'transactions.processing': 'Processing',
  'transactions.confirmed': 'Confirmed',
  'transactions.failed': 'Failed',
  'transactions.cancelled': 'Cancelled',
  'transactions.purchase': 'Purchase',
  'transactions.transfer': 'Transfer',
  'transactions.management': 'Management',
  'transactions.other': 'Other',
  'transactions.hash': 'Hash',
  'transactions.from': 'From',
  'transactions.to': 'To',
  'transactions.value': 'Value',
  'transactions.timestamp': 'Timestamp',
  'transactions.gasUsed': 'Gas Used',
  'transactions.gasPrice': 'Gas Price',
  'transactions.confirmations': 'Confirmations',
  'transactions.propertyId': 'Property ID',
  'transactions.description': 'Description',
  'transactions.error': 'Error',
  'transactions.downloadReceipt': 'Download Receipt',
  'transactions.viewExplorer': 'View in Explorer',
};

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => translations[key] ?? key,
  }),
}));

jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({
    open,
    children,
  }: {
    open: boolean;
    onOpenChange?: (open: boolean) => void;
    children: React.ReactNode;
  }) => (open ? <div role="dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    onClick,
    disabled,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    variant?: string;
    size?: string;
    className?: string;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/separator', () => ({
  Separator: () => <hr />,
}));

jest.mock('@/components/ui/CopyButton', () => ({
  CopyButton: ({ text }: { text: string }) => (
    <button type="button" aria-label={`Copy ${text}`}>
      Copy
    </button>
  ),
}));

jest.mock('lucide-react', () => {
  const stub = () => null;
  return new Proxy({}, { get: () => stub });
});

jest.mock('date-fns', () => ({
  format: () => '2025-01-01 12:00:00',
}));

jest.mock('jspdf', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    setFontSize: jest.fn(),
    text: jest.fn(),
    save: (...args: unknown[]) => mockSavePdf(...args),
  })),
}));

jest.mock('jspdf-autotable', () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockAutoTable(...args),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
    info: jest.fn(),
    debug: jest.fn(),
  },
}));

const baseTransaction: Transaction = {
  id: 'tx-1',
  hash: `0x${'a'.repeat(64)}`,
  type: 'purchase',
  status: 'pending',
  chainId: 1,
  from: '0x1111111111111111111111111111111111111111',
  to: '0x2222222222222222222222222222222222222222',
  value: '1.5',
  gasUsed: '21000',
  gasPrice: '20',
  confirmations: 1,
  requiredConfirmations: 12,
  timestamp: Date.UTC(2025, 0, 1, 12, 0, 0),
  propertyId: 'prop-1',
  description: 'Token purchase',
};

const renderDetails = (
  transaction: Transaction | null = baseTransaction,
  open = true
) =>
  render(
    <TransactionDetailsModal
      transaction={transaction}
      open={open}
      onClose={jest.fn()}
    />
  );

describe('TransactionDetailsModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(window, 'open', {
      value: jest.fn(),
      writable: true,
      configurable: true,
    });
  });

  it('renders nothing when there is no transaction', () => {
    const { container } = renderDetails(null);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders pending transaction details and status', () => {
    renderDetails();

    expect(
      screen.getByRole('heading', { name: 'Transaction Details' })
    ).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Purchase')).toBeInTheDocument();
    expect(screen.getByText(baseTransaction.hash)).toBeInTheDocument();
    expect(screen.getByText(baseTransaction.from)).toBeInTheDocument();
    expect(screen.getByText(baseTransaction.to ?? '')).toBeInTheDocument();
    expect(screen.getByText('1.5')).toBeInTheDocument();
    expect(screen.getByText('prop-1')).toBeInTheDocument();
    expect(screen.getByText('Token purchase')).toBeInTheDocument();
    expect(screen.getByText('2025-01-01 12:00:00')).toBeInTheDocument();
  });

  it('shows confirmed status without an error panel', () => {
    renderDetails({
      ...baseTransaction,
      status: 'confirmed',
      confirmations: 12,
    });

    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.queryByText('Error')).not.toBeInTheDocument();
  });

  it('shows failed status and error feedback', () => {
    renderDetails({
      ...baseTransaction,
      status: 'failed',
      error: 'Insufficient funds',
    });

    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Insufficient funds')).toBeInTheDocument();
  });

  it('opens the block explorer for the transaction hash', () => {
    renderDetails();

    fireEvent.click(
      screen.getByRole('button', { name: 'View in Explorer' })
    );

    expect(window.open).toHaveBeenCalledWith(
      `https://etherscan.io/tx/${baseTransaction.hash}`,
      '_blank'
    );
  });

  it('downloads a receipt and shows success feedback', () => {
    renderDetails();

    fireEvent.click(
      screen.getByRole('button', { name: 'Download Receipt' })
    );

    expect(mockAutoTable).toHaveBeenCalled();
    expect(mockSavePdf).toHaveBeenCalledWith(
      `transaction-receipt-${baseTransaction.hash.slice(0, 8)}.pdf`
    );
    expect(toast.success).toHaveBeenCalledWith(
      'Transaction receipt downloaded successfully'
    );
  });

  it('shows failure feedback when receipt download throws', () => {
    mockSavePdf.mockImplementationOnce(() => {
      throw new Error('Storage unavailable');
    });

    renderDetails();

    fireEvent.click(
      screen.getByRole('button', { name: 'Download Receipt' })
    );

    expect(toast.error).toHaveBeenCalledWith(
      'Failed to download transaction receipt'
    );
    expect(mockLoggerError).toHaveBeenCalledWith(
      'Error downloading PDF',
      expect.any(Error)
    );
  });
});
