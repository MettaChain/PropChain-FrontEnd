import {
  AMOUNT_PLACEHOLDER,
  formatEthFromWei,
  formatTokenAmount,
  shortenAddress,
  toDecimalString,
} from '@/utils/formatting';
import { formatAddress, formatBalanceForDisplay } from '@/utils/walletHelpers';

const ADDRESS = '0x742D35cC6634C0532925a3B8d4c9dB96c4b4dB45';
const WEI = BigInt('1000000000000000000');

describe('shortenAddress', () => {
  it('shortens a full address to head...tail', () => {
    expect(shortenAddress(ADDRESS)).toBe('0x742D...dB45');
  });

  it('shortens a transaction hash', () => {
    const hash = `0x${'ab'.repeat(32)}`;
    expect(shortenAddress(hash)).toBe('0xabab...abab');
  });

  it('honours custom head, tail and separator', () => {
    expect(shortenAddress(ADDRESS, { head: 4, tail: 6, separator: '…' })).toBe('0x74…b4dB45');
  });

  it('returns short values unchanged instead of mangling them', () => {
    expect(shortenAddress('0x123')).toBe('0x123');
    expect(shortenAddress('0x1234567890')).toBe('0x1234567890');
  });

  it('trims surrounding whitespace', () => {
    expect(shortenAddress(`  ${ADDRESS}\n`)).toBe('0x742D...dB45');
  });

  it.each([undefined, null, 42, {}, '', '   '])('returns the fallback for %p', (value) => {
    expect(shortenAddress(value)).toBe('');
    expect(shortenAddress(value, { fallback: 'Unknown' })).toBe('Unknown');
  });

  it('treats negative or non-finite head/tail as defaults or zero', () => {
    expect(shortenAddress(ADDRESS, { head: Number.NaN })).toBe('0x742D...dB45');
    expect(shortenAddress(ADDRESS, { tail: -3 })).toBe('0x742D...');
  });
});

describe('formatTokenAmount', () => {
  it('formats plain numbers with grouping and max 4 fraction digits', () => {
    expect(formatTokenAmount(1234.56789, { locale: 'en-US' })).toBe('1,234.5679');
  });

  it('drops trailing zeros unless a minimum is requested', () => {
    expect(formatTokenAmount(1.5)).toBe('1.5');
    expect(formatTokenAmount(1.5, { minimumFractionDigits: 3 })).toBe('1.500');
    expect(formatTokenAmount(2)).toBe('2');
  });

  it('converts base units using decimals, exactly', () => {
    expect(formatTokenAmount(WEI, { decimals: 18 })).toBe('1');
    expect(formatTokenAmount('1500000000000000000', { decimals: 18 })).toBe('1.5');
    expect(formatTokenAmount('2500000', { decimals: 6, symbol: 'USDC' })).toBe('2.5 USDC');
  });

  it('keeps precision beyond Number.MAX_SAFE_INTEGER', () => {
    const huge = BigInt('123456789012345678901234567890');
    expect(formatTokenAmount(huge, { decimals: 18, useGrouping: false })).toBe('123456789012.3457');
    expect(
      formatTokenAmount(huge, { decimals: 18, maximumFractionDigits: 18, useGrouping: false }),
    ).toBe('123456789012.34567890123456789');
  });

  it('accepts hex strings (e.g. raw RPC balances)', () => {
    expect(formatTokenAmount('0xde0b6b3a7640000', { decimals: 18 })).toBe('1');
  });

  it('accepts exponent notation without rendering it', () => {
    expect(formatTokenAmount(1e21, { useGrouping: false })).toBe('1000000000000000000000');
    expect(formatTokenAmount('1.5e3')).toBe('1,500');
    expect(formatTokenAmount(1e-7, { maximumFractionDigits: 8 })).toBe('0.0000001');
  });

  it('rounds half away from zero by default and can truncate', () => {
    expect(formatTokenAmount('0.99995')).toBe('1');
    expect(formatTokenAmount('0.99995', { rounding: 'truncate' })).toBe('0.9999');
    expect(formatTokenAmount('-1.23456')).toBe('-1.2346');
    expect(formatTokenAmount('9.99999', { maximumFractionDigits: 0 })).toBe('10');
  });

  it('shows a less-than marker for tiny non-zero amounts', () => {
    expect(formatTokenAmount('1', { decimals: 18 })).toBe('<0.0001');
    expect(formatTokenAmount('-1', { decimals: 18 })).toBe('>-0.0001');
    expect(formatTokenAmount(0.4, { maximumFractionDigits: 0 })).toBe('<1');
    expect(formatTokenAmount('1', { decimals: 18, showLessThan: false })).toBe('0');
  });

  it('never renders negative zero', () => {
    expect(formatTokenAmount(-0)).toBe('0');
    expect(formatTokenAmount('-0.00001', { showLessThan: false })).toBe('0');
  });

  it.each([undefined, null, '', '   ', 'abc', '1,000', '1.2.3', Number.NaN, Infinity, -Infinity, '1e999'])(
    'returns the fallback for invalid input %p',
    (value) => {
      expect(formatTokenAmount(value as never)).toBe(AMOUNT_PLACEHOLDER);
      expect(formatTokenAmount(value as never, { fallback: '0.00' })).toBe('0.00');
    },
  );

  it('uses locale separators', () => {
    expect(formatTokenAmount(1234.5, { locale: 'de-DE' })).toBe('1.234,5');
  });

  it('falls back to en-US for an invalid locale instead of throwing', () => {
    expect(formatTokenAmount(1234.5, { locale: 'not a locale!!' })).toBe('1,234.5');
  });

  it('clamps unreasonable digit options', () => {
    expect(formatTokenAmount(1.23456, { maximumFractionDigits: -2 })).toBe('1');
    expect(formatTokenAmount(1.5, { minimumFractionDigits: 10, maximumFractionDigits: 2 })).toBe('1.50');
  });
});

describe('formatEthFromWei', () => {
  it('formats wei as ETH with a symbol', () => {
    expect(formatEthFromWei('1234500000000000000000', { symbol: 'ETH' })).toBe('1,234.5 ETH');
  });

  it('handles fractional base units (e.g. averages) exactly', () => {
    expect(formatEthFromWei('1500000000000000000.5', { maximumFractionDigits: 19 })).toBe('1.5000000000000000005');
    expect(formatEthFromWei('1500000000000000000.5', { maximumFractionDigits: 6 })).toBe('1.5');
  });
});

describe('toDecimalString', () => {
  it('returns an exact decimal string', () => {
    expect(toDecimalString(BigInt('1500000000000000000'), 18)).toBe('1.5');
    expect(toDecimalString('-0.000')).toBe('0');
    expect(toDecimalString('nope')).toBeNull();
  });
});

describe('legacy helpers delegate to the shared formatter', () => {
  it('walletHelpers.formatAddress keeps its output and handles short input', () => {
    expect(formatAddress(ADDRESS)).toBe('0x742D...dB45');
    expect(formatAddress('')).toBe('');
    expect(formatAddress('0xabc')).toBe('0xabc');
  });

  it('walletHelpers.formatBalanceForDisplay keeps fixed decimals', () => {
    expect(formatBalanceForDisplay('1.23456')).toBe('1.235');
    expect(formatBalanceForDisplay(2, 2)).toBe('2.00');
    expect(formatBalanceForDisplay('not-a-number')).toBe('0.000');
    expect(formatBalanceForDisplay('0.0001')).toBe('<0.001');
  });
});
