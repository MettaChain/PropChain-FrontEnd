
import {
  assertValidAddress,
  disconnectWallet,
  fetchWalletBalance,
  formatAddress,
  formatBalanceForDisplay,
  updateWalletBalance,
} from '@/utils/walletHelpers';

jest.mock('@/lib/viem-client', () => ({
  publicClient: {
    getBalance: jest.fn(),
  },
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: {
    getState: jest.fn(),
  },
}));

const { publicClient } = jest.requireMock('@/lib/viem-client') as {
  publicClient: { getBalance: jest.Mock };
};
const { useWalletStore } = jest.requireMock('@/store/walletStore') as {
  useWalletStore: { getState: jest.Mock };
};

describe('assertValidAddress', () => {
  // EIP-55 valid checksummed addresses
  const validChecksummed = '0x742D35cC6634C0532925a3B8d4c9dB96c4b4dB45';
  const anotherValid = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed';

  it('returns checksummed address for valid EIP-55 address', () => {
    const result = assertValidAddress(validChecksummed);
    expect(result).toBe(validChecksummed);
  });

  it('returns checksummed address for another valid EIP-55 address', () => {
    const result = assertValidAddress(anotherValid);
    expect(result).toBe(anotherValid);
  });

  it('normalizes and returns checksummed address for mixed-case input', () => {
    // The viem getAddress will checksum and return the correct address
    const mixedCase = '0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed';
    const result = assertValidAddress(mixedCase);
    expect(result).toBe(anotherValid);
  });

  it('throws for empty address', () => {
    expect(() => assertValidAddress('')).toThrow('Wallet address is required');
    expect(() => assertValidAddress('   ')).toThrow('Wallet address is required');
  });

  it('throws for invalid address format', () => {
    expect(() => assertValidAddress('not-an-address')).toThrow(
      'Invalid wallet address format'
    );
  });

  it('throws for too-short address', () => {
    expect(() => assertValidAddress('0x123')).toThrow(
      'Invalid wallet address format'
    );
  });

  it('throws for too-long address', () => {
    const longAddr = '0x' + '1'.repeat(41);
    expect(() => assertValidAddress(longAddr)).toThrow(
      'Invalid wallet address format'
    );
  });

  it('accepts all-lowercase valid address', () => {
    const lowercase = validChecksummed.toLowerCase();
    const result = assertValidAddress(lowercase);
    // getAddress should return the checksummed version
    expect(result).toBe(validChecksummed);
  });

  it('throws for adversarial addresses with invalid checksum', () => {
    // Slightly altered checksum - one character changed
    const tampered = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4Db46';
    expect(() => assertValidAddress(tampered)).toThrow(
      'Invalid wallet address checksum'
    );
  });

  it('handles whitespace trimming', () => {
    const padded = `  ${validChecksummed}  `;
    const result = assertValidAddress(padded);
    expect(result).toBe(validChecksummed);
  });

  it('rejects non-hex addresses', () => {
    expect(() => assertValidAddress('0xGGGGZZZZGGGGZZZZGGGGZZZZGGGGZZZZGGGGZZZZ')).toThrow(
      'Invalid wallet address format'
    );
  });

  it('rejects address missing 0x prefix', () => {
    const noPrefix = '742d35Cc6634C0532925a3b8D4C9db96C4b4Db45';
    expect(() => assertValidAddress(noPrefix)).toThrow(
      'Invalid wallet address format'
    );
  });
});

describe('fetchWalletBalance', () => {
  it('validates address before any provider call', async () => {
    // fetchWalletBalance should throw on invalid address immediately
    await expect(fetchWalletBalance('')).rejects.toThrow('Wallet address is required');
    await expect(fetchWalletBalance('invalid')).rejects.toThrow(
      'Invalid wallet address format'
    );
  });

  it('throws on invalid checksum address', async () => {
    // Invalid checksum should be rejected before provider call
    const tampered = '0x742d35Cc6634C0532925a3b8D4C9db96C4b4Db46';
    await expect(fetchWalletBalance(tampered)).rejects.toThrow(
      'Invalid wallet address checksum'
    );
  });
});

describe('formatAddress', () => {
  it('truncates a full Ethereum address with an ellipsis', () => {
    expect(
      formatAddress('0x1234567890abcdef1234567890abcdef12345678')
    ).toBe('0x1234...5678');
  });

  it('preserves checksum casing in the kept prefix and suffix', () => {
    expect(
      formatAddress('0xAbCdEf0123456789AbCdEf0123456789AbCdEf01')
    ).toBe('0xAbCd...Ef01');
  });

  it('returns short and empty inputs unchanged', () => {
    expect(formatAddress('')).toBe('');
    expect(formatAddress('0x123')).toBe('0x123');
    expect(formatAddress('0x1234567')).toBe('0x1234567');
  });

  it('truncates inputs just above the short-address boundary', () => {
    expect(formatAddress('0x123456789')).toBe('0x1234...6789');
  });
});

describe('formatBalanceForDisplay', () => {
  it('formats balances with the default three decimals', () => {
    expect(formatBalanceForDisplay('1.2345678')).toBe('1.235');
    expect(formatBalanceForDisplay(1.9999, 2)).toBe('2.00');
  });

  it('handles zero, bigint, and custom decimals', () => {
    expect(formatBalanceForDisplay(0)).toBe('0.000');
    expect(formatBalanceForDisplay('0', 4)).toBe('0.0000');
    expect(formatBalanceForDisplay(BigInt('1000000000000000000'), 0)).toBe(
      '1000000000000000000'
    );
  });

  it('handles missing and non-numeric balances', () => {
    expect(formatBalanceForDisplay(null)).toBe('0.000');
    expect(formatBalanceForDisplay(undefined)).toBe('0.000');
    expect(formatBalanceForDisplay('not-a-number')).toBe('0.000');
    expect(formatBalanceForDisplay(Infinity)).toBe('0.000');
    expect(formatBalanceForDisplay('not-a-number', 2)).toBe('0.00');
  });
});

describe('disconnectWallet', () => {
  it('marks the wallet as disconnected in the store', () => {
    const setDisconnected = jest.fn();
    useWalletStore.getState.mockReturnValue({ setDisconnected });

    disconnectWallet();

    expect(setDisconnected).toHaveBeenCalledTimes(1);
  });
});

describe('updateWalletBalance', () => {
  const validAddress = '0x742D35cC6634C0532925a3B8d4c9dB96c4b4dB45';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('formats the fetched wei balance and passes it to setBalance', async () => {
    publicClient.getBalance.mockResolvedValue(BigInt('1000000000000000000'));
    const setBalance = jest.fn();

    await updateWalletBalance({} as never, validAddress, setBalance);

    expect(publicClient.getBalance).toHaveBeenCalledWith({
      address: validAddress,
    });
    expect(setBalance).toHaveBeenCalledWith('1');
  });

  it('falls back to 0.000 when the balance cannot be fetched', async () => {
    publicClient.getBalance.mockRejectedValue(new Error('RPC failure'));
    const setBalance = jest.fn();

    await updateWalletBalance({} as never, validAddress, setBalance);

    expect(setBalance).toHaveBeenCalledWith('0.000');
  });

  it('falls back to 0.000 for an invalid address', async () => {
    const setBalance = jest.fn();

    await updateWalletBalance({} as never, 'not-an-address', setBalance);

    expect(publicClient.getBalance).not.toHaveBeenCalled();
    expect(setBalance).toHaveBeenCalledWith('0.000');
  });
});
