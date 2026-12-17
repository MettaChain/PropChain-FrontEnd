# Transaction Lifecycle

This guide documents the transaction flow currently implemented in the frontend.
It distinguishes the wallet/signing path from the local transaction-store states;
the store is not itself a blockchain indexer or confirmation service.

## High-level flow

1. **User initiates an action.** A feature supplies transaction details to
   `useTransaction` (type, destination, value/data, and optional property metadata).
2. **Wallet availability is checked.** `useTransaction` reads the connected
   address and chain ID from `useWalletStore`. If no wallet address is present,
   it reports “Wallet not connected” and does not enqueue the transaction.
3. **Optional secure signing.** When `useSecureSigning` and a signer are supplied,
   the hook validates the transaction parameters, requests an EIP-712 signature
   through `useSecureTransaction`, and verifies that signature before broadcast.
   The secure path records an audit entry and a temporary pending record.
4. **Broadcast.** The secure path sends the transaction through the supplied
   `JsonRpcSigner` using `signer.sendTransaction`. The returned transaction hash
   is used for the queued transaction.
5. **Receipt wait.** The secure broadcast path awaits `txResponse.wait()`. A
   successful receipt is reported as confirmed; a reverted receipt is reported
   as failed. Errors are logged and shown as user-facing toast messages.
6. **Local queue.** `useTransaction` adds the transaction and metadata to the
   Zustand transaction store for the UI to display.

The normal (non-secure) path adds the supplied transaction to the local queue;
it does not broadcast it by itself. A feature that uses this path must perform
its own blockchain submission and provide the resulting hash.

## Status model

The transaction store defines these statuses:

| Status | Meaning in the frontend |
| --- | --- |
| `pending` | Newly added to the local queue; not yet marked complete. |
| `processing` | In progress; included in the store's pending-work collection. |
| `confirmed` | Marked successful by the transaction/receipt or API mapping. |
| `failed` | Marked unsuccessful, for example after a reverted receipt. |
| `cancelled` | API/domain status for a cancelled transaction. |

`pendingTransactions` contains `pending` and `processing` records.
`recentTransactions` contains the most recent `confirmed` and `failed`
records. The API mapper translates `completed` to `confirmed` and preserves
`pending`, `processing`, `failed`, and `cancelled`.

**Important implementation boundary:** the Zustand store provides actions to add
and update records, but it does not poll RPC endpoints or independently advance
confirmations. The current `useTransaction` hook also shows retry/cancel
placeholders rather than implementing replacement transactions or on-chain
cancellation. Do not describe those as automatic capabilities.

## Secure signing sequence

```text
Feature action
  -> useTransaction.addTransactionToQueue(...)
  -> wallet address check
  -> validateTransaction(...)
  -> useSecureTransaction.signAndVerifyTransaction(...)
       -> validate parameters
       -> build EIP-712 typed transaction data
       -> request signature from signer
       -> verify signature
       -> add audit entry / temporary pending record
  -> useSecureTransaction.broadcastTransaction(...)
       -> verify signature again
       -> signer.sendTransaction(...)
       -> transaction hash
       -> wait for receipt
       -> report confirmed or failed
  -> add transaction metadata to Zustand store
```

The exact secure path is conditional: callers must pass
`useSecureSigning: true`, a signer, destination, and value. Otherwise the hook
uses the normal queue-only path.

## UI and data ownership

- `src/hooks/useTransaction.ts` coordinates queueing and the optional secure path.
- `src/hooks/useSecureTransaction.ts` validates, signs, verifies, broadcasts,
  waits for a receipt, and writes to the audit trail.
- `src/store/transactionStore.ts` owns local transaction records and derived
  pending/recent collections.
- `src/lib/transactionService.ts` fetches `/api/transactions` for a wallet and
  maps API records into the frontend transaction type.
- `src/components/TransactionDetailsModal.tsx` presents transaction details
  and status information.

The API-backed history and locally queued records are separate inputs; do not
assume that adding a local record persists it to the backend.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| “Wallet not connected” | Connect a wallet and verify `useWalletStore` has an address. |
| Validation fails | Check destination, amount/value, gas parameters, and validation warnings. |
| User rejects signing | Re-open the wallet prompt and explicitly approve the request. |
| Broadcast fails | Check signer connectivity, selected chain, RPC availability, and wallet error. |
| Receipt is reverted | Treat the transaction as failed; inspect the receipt and contract revert reason. |
| History is empty | Check the `/api/transactions` response and wallet address; local queue entries are not API records. |

## Validation commands

```bash
npm run typecheck
npm run test:ci
npm run build
```

Relevant tests include
`src/store/__tests__/transactionStore.test.ts` and the transaction-related
Jest tests under `src/hooks` and `src/lib`.
