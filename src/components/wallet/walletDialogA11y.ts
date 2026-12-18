/**
 * Shared accessibility helpers for the wallet connect flow (#1614).
 */

/** Label for the primary dialog title. */
export const WALLET_DIALOG_TITLE_ID = 'wallet-modal-title';

/** Label for the dialog description (keyboard guidance). */
export const WALLET_DIALOG_DESCRIPTION_ID = 'wallet-modal-description';

/** Accessible name for the dialog close control. */
export const WALLET_DIALOG_CLOSE_LABEL = 'Close wallet selector';

/**
 * Build an accessible name for a wallet option button.
 * Includes action + wallet name + short description for screen readers.
 */
export function walletOptionAriaLabel(
  name: string,
  description: string,
  installed: boolean,
): string {
  if (installed) {
    return `Connect with ${name}. ${description}`;
  }
  return `${name} is not installed. ${description}`;
}
