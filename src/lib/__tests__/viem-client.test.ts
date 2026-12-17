import { describe, expect, it } from '@jest/globals';
import { getClientForChain, publicClient, clients } from '../viem-client.js';

describe('viem-client chain selection (#1567)', () => {
  it('returns the mainnet client for chain id 1', () => {
    expect(getClientForChain(1)).toBe(clients.mainnet);
  });

  it('returns the sepolia client for chain id 11155111', () => {
    expect(getClientForChain(11155111)).toBe(clients.sepolia);
  });

  it('returns the polygon client for chain id 137', () => {
    expect(getClientForChain(137)).toBe(clients.polygon);
  });

  it('returns the polygon mumbai client for chain id 80001', () => {
    expect(getClientForChain(80001)).toBe(clients.polygonMumbai);
  });

  it('returns the bsc client for chain id 56', () => {
    expect(getClientForChain(56)).toBe(clients.bsc);
  });

  it('returns the bsc testnet client for chain id 97', () => {
    expect(getClientForChain(97)).toBe(clients.bscTestnet);
  });

  it('falls back to the mainnet public client for unsupported networks', () => {
    // An unsupported / unknown chain id must never return undefined — it
    // degrades gracefully to the default mainnet client so callers always
    // have a usable transport.
    expect(getClientForChain(999999)).toBe(publicClient);
    expect(getClientForChain(0)).toBe(publicClient);
    expect(getClientForChain(-1)).toBe(publicClient);
  });

  it('exposes a public client with a fallback transport', () => {
    expect(publicClient).toBeDefined();
    expect(publicClient.transport).toBeDefined();
  });
});
