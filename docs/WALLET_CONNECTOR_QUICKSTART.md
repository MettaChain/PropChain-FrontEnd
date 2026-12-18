# Wallet Connector Quickstart

This guide describes the wallet connectors currently exposed by the PropChain frontend.
The connectors are loaded on demand through `useWalletConnector`; do not import a
connector module at application module scope.

## Supported connectors

| Wallet option | Implementation | Availability / configuration |
| --- | --- | --- |
| MetaMask | Injected EIP-1193 provider | MetaMask browser extension or injected provider with `isMetaMask` |
| Coinbase Wallet | Injected EIP-1193 provider | Coinbase Wallet extension/app with `isCoinbaseWallet` |
| WalletConnect | WalletConnect Web3 provider with QR modal | Project ID required; supports chain IDs 1 (Ethereum), 137 (Polygon), and 56 (BNB Smart Chain) |

These are the three options in `SupportedWalletId` and `WalletModal`. Other injected
wallets may work through compatible providers, but they are not currently separate
options in this connector API.

## 1. Install and configure

Use the repository's pinned Node/npm toolchain and install dependencies:

```bash
npm install
cp .env.example .env.local
```

For MetaMask and Coinbase Wallet, install and unlock the wallet extension/app in
your browser. No project ID is needed for those injected-provider connections.

For WalletConnect, create a project at
[WalletConnect Cloud](https://cloud.walletconnect.com/) and set the Project ID in
`.env.local`:

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
NEXT_PUBLIC_ETHEREUM_RPC=https://eth.llamarpc.com
NEXT_PUBLIC_POLYGON_RPC=https://polygon-rpc.com
NEXT_PUBLIC_BSC_RPC=https://bsc-dataseed.bnbchain.org
```

The Project ID variable above is the canonical name in `.env.example` and the
environment schema. RPC values are optional because the connector has public RPC
fallbacks; use your own reliable RPC endpoints for production workloads. Never
commit real credentials or private keys.

## 2. Start the app

```bash
npm run dev
```

Open `http://localhost:3000`, choose **Connect Wallet**, and select the desired
wallet. For WalletConnect, scan the QR code with a compatible mobile wallet and
approve the session.

## 3. Connect from application code

Use the hook so the selected connector is dynamically imported only when needed:

```tsx
import { useWalletConnector } from '@/hooks/useWalletConnector';

export function ConnectWalletButton() {
  const {
    connectWallet,
    isLoadingConnector,
    connectorError,
  } = useWalletConnector();

  const handleConnect = async () => {
    try {
      const { address, chainId } = await connectWallet('metamask');
      // Store/use the connected address and chain ID in your wallet state.
      console.info('Connected wallet', address, chainId);
    } catch {
      // connectorError contains the user-facing error message.
    }
  };

  return (
    <button type="button" onClick={handleConnect} disabled={isLoadingConnector}>
      {isLoadingConnector ? 'Connecting…' : 'Connect MetaMask'}
      {connectorError ? <span role="alert">{connectorError}</span> : null}
    </button>
  );
}
```

The accepted IDs are `'metamask'`, `'coinbase'`, and `'walletconnect'`.
The result contains `{ address: string; chainId: number }`. The hook exposes
`isLoadingConnector` and `connectorError`; use those to show progress and errors.

## 4. Networks

The WalletConnect adapter requests Ethereum, Polygon, and BNB Smart Chain
(chain IDs `1`, `137`, and `56`). MetaMask and Coinbase return the chain ID
reported by the currently connected provider; the connector does not silently
switch networks. The application should validate the selected network before
submitting a chain-specific transaction.

## 5. Error handling

- **Wallet not installed / provider not detected:** install or enable the selected
  wallet, then reload the page.
- **User rejected (EIP-1193 code `4001`):** ask the user to retry and approve.
- **Request already pending (code `-32002`):** open the wallet and resolve the
  outstanding connection prompt before trying again.
- **WalletConnect configuration error:** verify the Project ID spelling and that
  the variable is present in the environment used by the running build.
- **No accounts returned:** unlock the wallet and approve account access.

## 6. Verify changes

```bash
npm run typecheck
npm run test:ci
npm run build
```

For connector-specific tests, see
`src/lib/walletConnectors/__tests__/walletConnectors.test.ts`. For the full lazy
loading design and performance notes, see
[`WALLET_CONNECTOR_LAZY_LOADING.md`](../WALLET_CONNECTOR_LAZY_LOADING.md).

## Implementation references

- `src/hooks/useWalletConnector.ts` — typed API and lazy imports.
- `src/components/WalletModal.tsx` — the production wallet selection UI.
- `src/lib/walletConnectors/metamask.ts` — MetaMask provider adapter.
- `src/lib/walletConnectors/coinbase.ts` — Coinbase provider adapter.
- `src/lib/walletConnectors/walletconnect.ts` — WalletConnect provider adapter.
- `src/config/env/schema.ts` and `.env.example` — environment configuration.
