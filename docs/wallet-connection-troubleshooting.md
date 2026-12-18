# Wallet Connection Troubleshooting

This guide covers common wallet connection problems in the PropChain frontend and how to resolve them.

## Before You Start

- Use a supported browser with an injected wallet extension or a supported WalletConnect-compatible wallet.
- Confirm the app is loaded over HTTPS in production.
- Make sure your wallet is unlocked before attempting to connect.

## Common Issues

### 1. Wallet provider not detected

**Symptoms**
- Connect button does nothing or reports no wallet available.
- Browser does not prompt for account access.

**What to check**
- Install or enable MetaMask, Coinbase Wallet, or another supported provider.
- Refresh the page after installing the extension.
- If multiple wallet extensions are installed, disable the ones you are not using and retry.

### 2. Connection request was rejected

**Symptoms**
- Wallet popup appears, then closes with a rejection or cancellation message.

**What to check**
- Re-open the connect flow and approve the connection request in the wallet.
- Confirm you selected the intended account in the wallet.

### 3. Wrong network selected

**Symptoms**
- Wallet connects but app data does not load as expected.
- Transactions fail because the active chain is unsupported.

**What to check**
- Switch to one of the supported networks configured by the app.
- If prompted, approve the network switch in your wallet.
- If the network is missing from your wallet, add it using the chain details provided by your wallet or network explorer.

### 4. WalletConnect session fails to establish

**Symptoms**
- QR code/modal opens but no session is created.
- Mobile wallet does not connect back to the dapp.

**What to check**
- Verify network connectivity on both devices.
- Regenerate the WalletConnect session and scan the QR code again.
- Ensure the mobile wallet supports the requested chain.

### 5. Connected but balance or account data looks stale

**Symptoms**
- Old account, zero balance, or stale network state appears after switching accounts.

**What to check**
- Disconnect and reconnect the wallet.
- Confirm the active account in the wallet extension.
- Refresh the page to rehydrate wallet state.

## Environment Checks for Developers

- Ensure the required wallet provider environment variables are configured.
- Confirm RPC endpoints for the selected chain are reachable.
- Check the browser console for provider initialization errors.

## When Reporting an Issue

Include the following details:

- Wallet name and version
- Browser and OS
- Selected network/chain
- Steps to reproduce
- Console error message or screenshot
