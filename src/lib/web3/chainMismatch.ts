/**
 * Unsupported network / chain mismatch handling (issue #1618).
 *
 * Pure helpers that turn "the wallet is on chain X" into a clear status, a
 * human-readable explanation and concrete recovery steps, plus a switch
 * request that reports *why* it failed instead of throwing. The UI lives in
 * `ChainMismatchBanner`; the React glue lives in `useWalletChainStatus`.
 */

import { CHAIN_CONFIG, DEFAULT_CHAIN_ID, SUPPORTED_CHAINS, toChainId } from '@/config/chains';
import type { ChainId } from '@/config/chains';
import { getErrorCode, getErrorMessage, isRecord } from '@/utils/typeGuards';

// ---------------------------------------------------------------------------
// Parsing and naming
// ---------------------------------------------------------------------------

/**
 * Parses a chain id as wallets report it: a hex string (`0x89`, EIP-1193
 * `eth_chainId`), a decimal string, a CAIP-2 id (`eip155:137`), a number or a
 * bigint. Returns `null` for anything that is not a positive safe integer.
 */
export function parseChainId(value: unknown): number | null {
  let parsed: number;

  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'bigint') {
    parsed = Number(value);
  } else if (typeof value === 'string') {
    const trimmed = value.trim().replace(/^eip155:/i, '');
    if (/^0x[0-9a-f]+$/i.test(trimmed)) {
      parsed = Number.parseInt(trimmed, 16);
    } else if (/^\d+$/.test(trimmed)) {
      parsed = Number(trimmed);
    } else {
      return null;
    }
  } else {
    return null;
  }

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Names of well-known networks PropChain does not support, so the message can
 * say "Sepolia" instead of "chain 11155111".
 */
const KNOWN_UNSUPPORTED_CHAINS: Readonly<Record<number, string>> = {
  5: 'Goerli testnet',
  10: 'OP Mainnet',
  97: 'BNB Smart Chain testnet',
  324: 'zkSync Era',
  8453: 'Base',
  42161: 'Arbitrum One',
  43114: 'Avalanche C-Chain',
  59144: 'Linea',
  80001: 'Polygon Mumbai testnet',
  80002: 'Polygon Amoy testnet',
  84532: 'Base Sepolia testnet',
  11155111: 'Sepolia testnet',
};

/** Display name for any chain id, supported or not. */
export function getChainLabel(chainId: number): string {
  const supported = toChainId(chainId);
  if (supported) return CHAIN_CONFIG[supported].name;
  return KNOWN_UNSUPPORTED_CHAINS[chainId] ?? `an unknown network (chain ID ${chainId})`;
}

/** Ids of the chains a user can switch to. */
export function getSupportedChainIds(): ChainId[] {
  return SUPPORTED_CHAINS.map((chain) => toChainId(chain.id)).filter(
    (id): id is ChainId => id !== null,
  );
}

/** "Ethereum, Polygon or Binance Smart Chain". */
export function formatSupportedChainList(chainIds: readonly ChainId[] = getSupportedChainIds()): string {
  const names = chainIds.map((id) => CHAIN_CONFIG[id].name);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

export type ChainStatus =
  /** The wallet has not reported a chain (no wallet, locked, loading). */
  | { kind: 'unknown' }
  /** The wallet is on a supported chain and, if one is required, the right one. */
  | { kind: 'ok'; chainId: ChainId }
  /** The wallet is on a chain PropChain does not support at all. */
  | { kind: 'unsupported'; chainId: number }
  /** The wallet is on a supported chain, but not the one this screen needs. */
  | { kind: 'mismatch'; chainId: ChainId; expectedChainId: ChainId };

/**
 * Classifies the wallet's chain.
 *
 * @param walletChainId - What the wallet reports (any format `parseChainId` accepts).
 * @param expectedChainId - The chain the current screen needs, if any.
 */
export function getChainStatus(walletChainId: unknown, expectedChainId?: ChainId | null): ChainStatus {
  const chainId = parseChainId(walletChainId);
  if (chainId === null) return { kind: 'unknown' };

  const supported = toChainId(chainId);
  if (!supported) return { kind: 'unsupported', chainId };

  if (expectedChainId && supported !== expectedChainId) {
    return { kind: 'mismatch', chainId: supported, expectedChainId };
  }

  return { kind: 'ok', chainId: supported };
}

// ---------------------------------------------------------------------------
// Recovery guidance
// ---------------------------------------------------------------------------

export interface ChainRecovery {
  title: string;
  description: string;
  /** Ordered steps, rendered as a numbered list. */
  steps: string[];
  /** The chain the primary action switches to. */
  targetChainId: ChainId;
  targetChainName: string;
}

export interface ChainRecoveryOptions {
  /** True when the wallet can be asked to switch (EIP-3326). */
  canSwitchProgrammatically: boolean;
  /** Whether the app session is connected; if not, a reconnect step is added. */
  isSessionConnected?: boolean;
  /** Target for an unsupported chain. Defaults to `DEFAULT_CHAIN_ID`. */
  preferredChainId?: ChainId;
}

/**
 * Explains a bad chain status and lists how to recover from it.
 * Returns `null` when nothing needs fixing.
 */
export function getChainRecovery(status: ChainStatus, options: ChainRecoveryOptions): ChainRecovery | null {
  if (status.kind === 'ok' || status.kind === 'unknown') return null;

  const targetChainId =
    status.kind === 'mismatch' ? status.expectedChainId : options.preferredChainId ?? DEFAULT_CHAIN_ID;
  const targetChainName = CHAIN_CONFIG[targetChainId].name;
  const currentName = getChainLabel(status.chainId);

  const title = status.kind === 'mismatch' ? 'Wrong network' : 'Unsupported network';
  const description =
    status.kind === 'mismatch'
      ? `This page needs ${targetChainName}, but your wallet is connected to ${currentName}.`
      : `Your wallet is connected to ${currentName}, which PropChain doesn't support. ` +
        `Supported networks: ${formatSupportedChainList()}.`;

  const steps = options.canSwitchProgrammatically
    ? [
        `Select "Switch to ${targetChainName}" and approve the request in your wallet.`,
        'If your wallet asks to add the network, check the details and approve it.',
        `If no request appears, open your wallet, choose ${targetChainName} from its network menu and come back to this page.`,
      ]
    : [
        'Open your wallet app or extension.',
        `Choose ${targetChainName}${status.kind === 'unsupported' ? ' (or another supported network)' : ''} from its network menu.`,
        'Come back to this page. It updates on its own once the network changes.',
      ];

  if (options.isSessionConnected === false) {
    steps.push('Reconnect your wallet with the Connect Wallet button.');
  }

  return { title, description, steps, targetChainId, targetChainName };
}

// ---------------------------------------------------------------------------
// Switching
// ---------------------------------------------------------------------------

export type ChainSwitchErrorKind =
  | 'rejected'
  | 'pending'
  | 'not-added'
  | 'unsupported-method'
  | 'no-wallet'
  | 'unknown';

/** EIP-1193 / JSON-RPC codes relevant to chain switching. */
export const CHAIN_SWITCH_ERROR_CODES = {
  USER_REJECTED: 4001,
  UNSUPPORTED_METHOD: 4200,
  CHAIN_NOT_ADDED: 4902,
  REQUEST_PENDING: -32002,
  METHOD_NOT_FOUND: -32601,
} as const;

/**
 * Finds a provider error code, including the nested shapes some wallets use
 * (`error.data.originalError.code` on MetaMask mobile, `error.cause.code` in viem).
 */
function findErrorCode(error: unknown, depth = 0): number | string | undefined {
  const code = getErrorCode(error);
  if (code !== undefined || depth > 3 || !isRecord(error)) return code;

  for (const key of ['data', 'originalError', 'cause', 'error'] as const) {
    const nested = findErrorCode(error[key], depth + 1);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

/**
 * Works out why a `wallet_switchEthereumChain` / `wallet_addEthereumChain`
 * request failed, from the EIP-1193 code or, failing that, the message.
 */
export function classifyChainSwitchError(error: unknown): ChainSwitchErrorKind {
  const code = findErrorCode(error);
  const message = getErrorMessage(error, '').toLowerCase();

  if (code === CHAIN_SWITCH_ERROR_CODES.USER_REJECTED || /user (rejected|denied)/.test(message)) {
    return 'rejected';
  }
  if (code === CHAIN_SWITCH_ERROR_CODES.REQUEST_PENDING || message.includes('already pending')) {
    return 'pending';
  }
  if (code === CHAIN_SWITCH_ERROR_CODES.CHAIN_NOT_ADDED || message.includes('unrecognized chain')) {
    return 'not-added';
  }
  if (
    code === CHAIN_SWITCH_ERROR_CODES.UNSUPPORTED_METHOD ||
    code === CHAIN_SWITCH_ERROR_CODES.METHOD_NOT_FOUND
  ) {
    return 'unsupported-method';
  }
  if (message.includes('wallet not available') || message.includes('no wallet')) {
    return 'no-wallet';
  }
  return 'unknown';
}

/** A user-facing explanation of a failed switch that says what to do next. */
export function getChainSwitchErrorMessage(kind: ChainSwitchErrorKind, targetChainName: string): string {
  switch (kind) {
    case 'rejected':
      return `The network switch was cancelled in your wallet. Select "Switch to ${targetChainName}" to try again.`;
    case 'pending':
      return 'Your wallet already has a request waiting. Open your wallet, approve or reject it, then try again.';
    case 'not-added':
      return `${targetChainName} isn't set up in your wallet yet. Add it from your wallet's network settings, then try again.`;
    case 'unsupported-method':
      return `Your wallet can't switch networks automatically. Choose ${targetChainName} from your wallet's network menu.`;
    case 'no-wallet':
      return 'No browser wallet was found. Install or unlock your wallet, then reconnect.';
    default:
      return `Couldn't switch to ${targetChainName}. Choose it from your wallet's network menu, then come back to this page.`;
  }
}

export type ChainSwitchResult =
  | { ok: true; chainId: ChainId }
  | { ok: false; kind: ChainSwitchErrorKind; message: string };

/** Minimal EIP-1193 surface needed to switch chains. */
export interface ChainSwitchProvider {
  request(args: { method: string; params?: readonly unknown[] }): Promise<unknown>;
}

const toHexChainId = (chainId: number) => `0x${chainId.toString(16)}`;

/**
 * Asks the wallet to switch to `targetChainId`, adding the network first if
 * the wallet doesn't know it (EIP-3085). Never throws.
 */
export async function requestChainSwitch(
  provider: ChainSwitchProvider | null | undefined,
  targetChainId: ChainId,
): Promise<ChainSwitchResult> {
  const config = CHAIN_CONFIG[targetChainId];
  const fail = (kind: ChainSwitchErrorKind): ChainSwitchResult => ({
    ok: false,
    kind,
    message: getChainSwitchErrorMessage(kind, config.name),
  });

  if (!provider) return fail('no-wallet');

  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: toHexChainId(targetChainId) }],
    });
    return { ok: true, chainId: targetChainId };
  } catch (switchError) {
    const kind = classifyChainSwitchError(switchError);
    if (kind !== 'not-added') return fail(kind);
  }

  try {
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: toHexChainId(targetChainId),
          chainName: config.name,
          nativeCurrency: { name: config.symbol, symbol: config.symbol, decimals: config.decimals },
          rpcUrls: [config.rpcUrl],
          blockExplorerUrls: [config.blockExplorer],
        },
      ],
    });
    return { ok: true, chainId: targetChainId };
  } catch (addError) {
    const kind = classifyChainSwitchError(addError);
    // Failing to add a chain the wallet doesn't know is still "not added".
    return fail(kind === 'unknown' ? 'not-added' : kind);
  }
}
