import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TransactionConfirmation } from '@/components/TransactionConfirmation';
import { toast } from 'sonner';

const mockValidateTransaction = jest.fn();
const mockSimulateTransaction = jest.fn();
const mockLoggerError = jest.fn();
const mockVerifyTotpCode = jest.fn();
const mockTrustDevice = jest.fn();
const mockGetActiveTrustedDevice = jest.fn();
const mockSetLastVerification = jest.fn();
const mockLogTransactionScreening = jest.fn();

const defaultSettings = {
  thresholdEth: 2,
  twoFactorRequired: true,
  totpEnabled: true,
  hardwareWalletEnabled: true,
  trustedDeviceBypass: true,
  trustedDeviceDurationDays: 30,
  totpIssuer: 'PropChain',
  totpAccountLabel: 'Primary wallet',
  totpSecret: 'JBSWY3DPEHPK3PXP',
};

const mockSecurityState = {
  settings: { ...defaultSettings },
  trustedDevices: [],
  lastVerifiedAt: null,
  lastVerificationMethod: null,
  trustDevice: (...args: unknown[]) => mockTrustDevice(...args),
  verifyTotpCode: (...args: unknown[]) => mockVerifyTotpCode(...args),
  getActiveTrustedDevice: (...args: unknown[]) => mockGetActiveTrustedDevice(...args),
  setLastVerification: (...args: unknown[]) => mockSetLastVerification(...args),
};

const mockKycState = {
  profile: { status: 'verified', thresholdEth: 2 },
  logTransactionScreening: (...args: unknown[]) =>
    mockLogTransactionScreening(...args),
};

const mockWalletState = {
  address: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
};

const mockSecurityHook = {
  validateTransaction: (...args: unknown[]) => mockValidateTransaction(...args),
};

jest.mock('@/hooks/useSecurity', () => ({
  useSecurity: () => mockSecurityHook,
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: (selector?: (state: typeof mockWalletState) => unknown) =>
    selector ? selector(mockWalletState) : mockWalletState,
}));

jest.mock('@/store/kycStore', () => ({
  useKycStore: () => ({
    profile: mockKycState.profile,
    logTransactionScreening: mockKycState.logTransactionScreening,
  }),
}));

jest.mock('@/store/transactionSecurityStore', () => ({
  useTransactionSecurityStore: () => mockSecurityState,
}));

jest.mock('@/utils/tenderlySimulation', () => ({
  simulateTransaction: (...args: unknown[]) => mockSimulateTransaction(...args),
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
    info: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock('sonner', () => ({
  toast: {
    info: jest.fn(),
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('next/link', () => {
  const Link = ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  );
  Link.displayName = 'Link';
  return { __esModule: true, default: Link };
});

jest.mock('lucide-react', () => {
  const stub = () => null;
  return new Proxy({}, { get: () => stub });
});

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

jest.mock('@/components/ui/separator', () => ({
  Separator: () => <hr />,
}));

jest.mock('@/components/ui/switch', () => ({
  Switch: ({
    id,
    checked,
    onCheckedChange,
    disabled,
  }: {
    id?: string;
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
  }) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={Boolean(checked)}
      disabled={disabled}
      onChange={(event) => onCheckedChange?.(event.target.checked)}
    />
  ),
}));

jest.mock('@/components/ui/input-otp', () => ({
  InputOTP: ({
    value,
    onChange,
    maxLength,
  }: {
    value?: string;
    onChange?: (value: string) => void;
    maxLength?: number;
  }) => (
    <input
      aria-label="Verification code"
      value={value ?? ''}
      maxLength={maxLength}
      onChange={(event) => onChange?.(event.target.value)}
    />
  ),
  InputOTPGroup: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  InputOTPSlot: () => null,
}));

jest.mock('@/components/ui/tabs', () => {
  const ReactModule = require('react');
  const TabsContext = ReactModule.createContext({
    value: '',
    setValue: (_value: string) => {},
  });

  return {
    Tabs: ({
      value,
      onValueChange,
      children,
    }: {
      value: string;
      onValueChange: (value: string) => void;
      children: React.ReactNode;
    }) => (
      <TabsContext.Provider
        value={{ value, setValue: onValueChange }}
      >
        {children}
      </TabsContext.Provider>
    ),
    TabsList: ({ children }: { children: React.ReactNode }) => (
      <div role="tablist">{children}</div>
    ),
    TabsTrigger: ({
      value,
      children,
      disabled,
    }: {
      value: string;
      children: React.ReactNode;
      disabled?: boolean;
    }) => {
      const context = ReactModule.useContext(TabsContext);
      return (
        <button
          type="button"
          role="tab"
          aria-selected={context.value === value}
          disabled={disabled}
          onClick={() => context.setValue(value)}
        >
          {children}
        </button>
      );
    },
    TabsContent: ({
      value,
      children,
    }: {
      value: string;
      children: React.ReactNode;
    }) => {
      const context = ReactModule.useContext(TabsContext);
      return context.value === value ? (
        <div role="tabpanel">{children}</div>
      ) : null;
    },
  };
});

const baseTransaction = {
  to: '0x1234567890123456789012345678901234567890',
  from: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
  value: '1000000000000000000',
  data: '0x',
  gasLimit: '21000',
  gasPrice: '20000000000',
};

const validLowRiskValidation = {
  isValid: true,
  riskScore: 10,
  warnings: [],
  blocks: [],
  requiresConfirmation: false,
  riskVerified: true,
  details: null,
};

const renderModal = (
  overrides: Partial<React.ComponentProps<typeof TransactionConfirmation>> = {}
) =>
  render(
    <TransactionConfirmation
      isOpen
      transaction={baseTransaction}
      onConfirm={jest.fn()}
      onCancel={jest.fn()}
      {...overrides}
    />
  );

describe('TransactionConfirmation modal flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockValidateTransaction.mockResolvedValue(validLowRiskValidation);
    mockSimulateTransaction.mockResolvedValue({
      gasEstimate: BigInt(21000),
      tenderlyResponse: null,
    });
    mockVerifyTotpCode.mockResolvedValue(true);
    mockGetActiveTrustedDevice.mockReturnValue(null);
    mockSecurityState.settings = { ...defaultSettings };
    mockKycState.profile = { status: 'verified', thresholdEth: 2 };
  });

  it('renders nothing when closed and does not validate', () => {
    const { container } = render(
      <TransactionConfirmation
        isOpen={false}
        transaction={baseTransaction}
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(mockValidateTransaction).not.toHaveBeenCalled();
  });

  it('shows a pending validation state before the result arrives', async () => {
    let resolveValidation: ((value: typeof validLowRiskValidation) => void) | undefined;
    mockValidateTransaction.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveValidation = resolve;
        })
    );

    renderModal();

    expect(
      screen.getByText('Validating transaction security...')
    ).toBeInTheDocument();

    resolveValidation?.(validLowRiskValidation);

    await waitFor(() => {
      expect(screen.getByText('Security Assessment')).toBeInTheDocument();
    });
  });

  it('shows a successful low-risk assessment and confirms the transaction', async () => {
    const onConfirm = jest.fn();
    renderModal({ onConfirm });

    await waitFor(() => {
      expect(screen.getByText('Security Assessment')).toBeInTheDocument();
    });

    expect(screen.getByText('Low Risk')).toBeInTheDocument();
    expect(screen.getByText('Risk Score: 10/100')).toBeInTheDocument();
    expect(screen.getAllByText('1 ETH').length).toBeGreaterThan(0);
    expect(screen.getByTestId('transaction-intent')).toBeInTheDocument();
    expect(
      screen.getByText(/Confirm transfer of 1 ETH to 0x1234\.\.\.7890/)
    ).toBeInTheDocument();

    const confirmButton = screen.getByRole('button', {
      name: /confirm transaction/i,
    });
    expect(confirmButton).toBeEnabled();

    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  it('shows blocked and warning feedback when validation flags the transaction', async () => {
    mockValidateTransaction.mockResolvedValue({
      isValid: false,
      riskScore: 90,
      warnings: ['Recipient address is on a watchlist'],
      blocks: ['Recipient address is blocked'],
      requiresConfirmation: true,
      riskVerified: true,
      details: null,
    });

    renderModal();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Transaction Blocked' })
      ).toBeInTheDocument();
    });

    expect(screen.getByText('• Recipient address is blocked')).toBeInTheDocument();
    expect(
      screen.getByText('• Recipient address is on a watchlist')
    ).toBeInTheDocument();
    expect(screen.getByText('Critical Risk')).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: /confirm transaction/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /transaction blocked/i })
    ).toBeDisabled();
  });

  it('shows failure feedback when validation request fails', async () => {
    mockValidateTransaction.mockRejectedValue(new Error('RPC unavailable'));

    renderModal();

    await waitFor(() => {
      expect(
        screen.getByText('• Unable to validate transaction')
      ).toBeInTheDocument();
    });

    expect(screen.getByText('• Validation failed')).toBeInTheDocument();
    expect(mockLoggerError).toHaveBeenCalledWith(
      'Transaction validation failed:',
      expect.any(Error)
    );
    expect(
      screen.getByRole('button', { name: /transaction blocked/i })
    ).toBeDisabled();
  });

  it('shows pending confirmation feedback while loading', async () => {
    renderModal({ loading: true });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /confirming/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /confirming/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('gives feedback for an invalid TOTP code and confirms after a valid one', async () => {
    const onConfirm = jest.fn();
    mockVerifyTotpCode
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    renderModal({
      onConfirm,
      transaction: {
        ...baseTransaction,
        value: '3000000000000000000',
      },
    });

    await waitFor(() => {
      expect(
        screen.getByText('Additional verification required')
      ).toBeInTheDocument();
    });

    const verifyButton = screen.getByRole('button', {
      name: /verify and confirm/i,
    });
    expect(verifyButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '123456' },
    });

    expect(verifyButton).toBeEnabled();
    fireEvent.click(
      screen.getByRole('button', { name: /verify and confirm/i })
    );

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Authenticator code is not valid'
      );
    });
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: /verify and confirm/i })
    );

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
    expect(mockSetLastVerification).toHaveBeenCalledWith('totp');
  });

  it('requires KYC before approval when the amount is above the threshold', async () => {
    mockKycState.profile = { status: 'pending', thresholdEth: 2 };

    renderModal({
      transaction: {
        ...baseTransaction,
        value: '5000000000000000000',
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'KYC required before approval' })
      ).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: /open compliance center/i })).toHaveAttribute(
      'href',
      '/compliance'
    );
    expect(
      screen.getByRole('button', { name: /complete kyc/i })
    ).toBeDisabled();
    expect(mockLogTransactionScreening).toHaveBeenCalledWith(
      5,
      true,
      false
    );
  });

  it('calls onCancel when the cancel button is clicked', async () => {
    const onCancel = jest.fn();
    renderModal({ onCancel });

    await waitFor(() => {
      expect(screen.getByText('Security Assessment')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
