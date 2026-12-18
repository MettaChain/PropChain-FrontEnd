import {
  walletOptionAriaLabel,
  WALLET_DIALOG_CLOSE_LABEL,
  WALLET_DIALOG_TITLE_ID,
} from '../walletDialogA11y';

describe('wallet dialog a11y helpers (#1614)', () => {
  it('builds connect labels for installed wallets', () => {
    expect(
      walletOptionAriaLabel('MetaMask', 'Connect to your MetaMask wallet', true)
    ).toBe('Connect with MetaMask. Connect to your MetaMask wallet');
  });

  it('builds not-installed labels', () => {
    expect(
      walletOptionAriaLabel('Coinbase Wallet', 'Connect to your Coinbase wallet', false)
    ).toMatch(/not installed/i);
  });

  it('exposes stable close and title identifiers', () => {
    expect(WALLET_DIALOG_CLOSE_LABEL).toBe('Close wallet selector');
    expect(WALLET_DIALOG_TITLE_ID).toBe('wallet-modal-title');
  });
});
