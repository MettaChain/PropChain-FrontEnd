import {
  classifyChainSwitchError,
  formatSupportedChainList,
  getChainLabel,
  getChainRecovery,
  getChainStatus,
  getChainSwitchErrorMessage,
  parseChainId,
  requestChainSwitch,
} from '@/lib/web3/chainMismatch';

// Breaks the chains -> env -> logger -> csrfClient -> walletStore -> chains
// import cycle, as other suites do.
jest.mock('@/utils/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

describe('parseChainId', () => {
  it.each([
    ['0x1', 1],
    ['0x89', 137],
    [' 0X38 ', 56],
    ['137', 137],
    ['eip155:137', 137],
    [137, 137],
    [BigInt(56), 56],
  ])('parses %p as %p', (input, expected) => {
    expect(parseChainId(input)).toBe(expected);
  });

  it.each([undefined, null, '', 'polygon', '0x', '1.5', 0, -1, 1.5, Number.NaN, {}, '0x' + 'f'.repeat(20)])(
    'rejects %p',
    (input) => {
      expect(parseChainId(input)).toBeNull();
    },
  );
});

describe('getChainStatus', () => {
  it('is unknown when the wallet reports nothing usable', () => {
    expect(getChainStatus(undefined)).toEqual({ kind: 'unknown' });
    expect(getChainStatus('garbage')).toEqual({ kind: 'unknown' });
  });

  it('is ok on a supported chain', () => {
    expect(getChainStatus('0x89')).toEqual({ kind: 'ok', chainId: 137 });
  });

  it('is unsupported on a chain PropChain does not support', () => {
    expect(getChainStatus('0xaa36a7')).toEqual({ kind: 'unsupported', chainId: 11155111 });
  });

  it('is a mismatch when a specific supported chain is required', () => {
    expect(getChainStatus(137, 1)).toEqual({ kind: 'mismatch', chainId: 137, expectedChainId: 1 });
    expect(getChainStatus(1, 1)).toEqual({ kind: 'ok', chainId: 1 });
  });

  it('reports unsupported before mismatch', () => {
    expect(getChainStatus(5, 1)).toEqual({ kind: 'unsupported', chainId: 5 });
  });
});

describe('labels', () => {
  it('names supported, well-known and unknown chains', () => {
    expect(getChainLabel(137)).toBe('Polygon');
    expect(getChainLabel(11155111)).toBe('Sepolia testnet');
    expect(getChainLabel(999999)).toBe('an unknown network (chain ID 999999)');
  });

  it('lists supported chains in plain language', () => {
    expect(formatSupportedChainList()).toBe('Ethereum, Polygon or Binance Smart Chain');
    expect(formatSupportedChainList([1])).toBe('Ethereum');
  });
});

describe('getChainRecovery', () => {
  it('returns null when nothing needs fixing', () => {
    expect(getChainRecovery({ kind: 'ok', chainId: 1 }, { canSwitchProgrammatically: true })).toBeNull();
    expect(getChainRecovery({ kind: 'unknown' }, { canSwitchProgrammatically: true })).toBeNull();
  });

  it('explains an unsupported chain and targets the default chain', () => {
    const recovery = getChainRecovery(
      { kind: 'unsupported', chainId: 11155111 },
      { canSwitchProgrammatically: true },
    );
    expect(recovery).toMatchObject({ title: 'Unsupported network', targetChainId: 1, targetChainName: 'Ethereum' });
    expect(recovery?.description).toContain('Sepolia testnet');
    expect(recovery?.description).toContain('Ethereum, Polygon or Binance Smart Chain');
    expect(recovery?.steps[0]).toContain('Switch to Ethereum');
  });

  it('targets the preferred chain when given', () => {
    const recovery = getChainRecovery(
      { kind: 'unsupported', chainId: 5 },
      { canSwitchProgrammatically: true, preferredChainId: 137 },
    );
    expect(recovery?.targetChainName).toBe('Polygon');
  });

  it('explains a mismatch and targets the expected chain', () => {
    const recovery = getChainRecovery(
      { kind: 'mismatch', chainId: 56, expectedChainId: 137 },
      { canSwitchProgrammatically: true },
    );
    expect(recovery?.title).toBe('Wrong network');
    expect(recovery?.description).toBe(
      'This page needs Polygon, but your wallet is connected to Binance Smart Chain.',
    );
    expect(recovery?.targetChainId).toBe(137);
  });

  it('gives manual steps when the wallet cannot switch programmatically', () => {
    const recovery = getChainRecovery({ kind: 'unsupported', chainId: 5 }, { canSwitchProgrammatically: false });
    expect(recovery?.steps.join(' ')).not.toContain('Select "Switch');
    expect(recovery?.steps[1]).toContain('network menu');
  });

  it('adds a reconnect step when the session was dropped', () => {
    const recovery = getChainRecovery(
      { kind: 'unsupported', chainId: 5 },
      { canSwitchProgrammatically: true, isSessionConnected: false },
    );
    expect(recovery?.steps[recovery.steps.length - 1]).toMatch(/Reconnect your wallet/);
  });
});

describe('classifyChainSwitchError', () => {
  it.each([
    [{ code: 4001, message: 'User rejected the request.' }, 'rejected'],
    [new Error('User denied network switch'), 'rejected'],
    [{ code: -32002 }, 'pending'],
    [{ code: 4902 }, 'not-added'],
    [{ data: { originalError: { code: 4902 } } }, 'not-added'],
    [{ cause: { code: 4001 } }, 'rejected'],
    [{ code: 4200 }, 'unsupported-method'],
    [{ code: -32601 }, 'unsupported-method'],
    [new Error('Wallet not available'), 'no-wallet'],
    [new Error('boom'), 'unknown'],
    [undefined, 'unknown'],
  ])('classifies %p as %s', (error, kind) => {
    expect(classifyChainSwitchError(error)).toBe(kind);
  });

  it('produces an actionable message for every kind', () => {
    for (const kind of ['rejected', 'pending', 'not-added', 'unsupported-method', 'no-wallet', 'unknown'] as const) {
      expect(getChainSwitchErrorMessage(kind, 'Polygon').length).toBeGreaterThan(20);
    }
  });
});

describe('requestChainSwitch', () => {
  it('reports a missing wallet without throwing', async () => {
    await expect(requestChainSwitch(undefined, 1)).resolves.toMatchObject({ ok: false, kind: 'no-wallet' });
  });

  it('switches with the hex chain id', async () => {
    const request = jest.fn().mockResolvedValue(null);
    await expect(requestChainSwitch({ request }, 137)).resolves.toEqual({ ok: true, chainId: 137 });
    expect(request).toHaveBeenCalledWith({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x89' }] });
  });

  it('adds the chain when the wallet does not know it', async () => {
    const request = jest.fn().mockRejectedValueOnce({ code: 4902 }).mockResolvedValueOnce(null);
    await expect(requestChainSwitch({ request }, 56)).resolves.toEqual({ ok: true, chainId: 56 });
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: 'wallet_addEthereumChain',
        params: [expect.objectContaining({ chainId: '0x38', chainName: 'Binance Smart Chain' })],
      }),
    );
  });

  it('reports a rejected switch with a retry hint', async () => {
    const request = jest.fn().mockRejectedValue({ code: 4001 });
    const result = await requestChainSwitch({ request }, 1);
    expect(result).toMatchObject({ ok: false, kind: 'rejected' });
    expect(result.ok === false && result.message).toContain('Switch to Ethereum');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('reports a failed add as not-added', async () => {
    const request = jest.fn().mockRejectedValueOnce({ code: 4902 }).mockRejectedValueOnce(new Error('nope'));
    await expect(requestChainSwitch({ request }, 137)).resolves.toMatchObject({ ok: false, kind: 'not-added' });
  });
});
