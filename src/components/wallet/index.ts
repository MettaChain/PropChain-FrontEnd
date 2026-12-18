/**
 * Wallet connect flow — accessible dialogs and views.
 * Re-exports keep existing import paths stable while concentrating
 * wallet UI under src/components/wallet/ (issue #1614).
 */
export { WalletModal } from '@/components/WalletModal';
export { WalletConnector } from '@/components/WalletConnector';
export { WalletConnectedView } from '@/components/WalletConnectedView';
export { WalletDisconnectedView } from '@/components/WalletDisconnectedView';
