'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useWalletStore } from '@/store/walletStore';
import { getWalletErrorMessage } from '@/utils/errorHandling';
import { toChainId } from '@/config/chains';
import { useSecurity } from '@/hooks/useSecurity';
import { useWalletConnector } from '@/hooks/useWalletConnector';
import { AlertTriangle, Shield, X, CheckCircle, CheckCircle2, AlertCircle, Loader2, Wallet, Link2, QrCode } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SupportedWalletId = 'metamask' | 'walletconnect' | 'coinbase';

interface SupportedWalletOption {
  id: SupportedWalletId;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  installUrl?: string;
}

// Wallet metadata is static, so the list and its icon elements are created once
// here instead of being rebuilt — and re-sorted — on every render of the modal.
const WALLET_OPTIONS: SupportedWalletOption[] = [
  {
    id: 'metamask',
    name: 'MetaMask',
    description: 'Connect to your MetaMask wallet',
    icon: <Wallet className="w-6 h-6" aria-hidden="true" />,
    color: 'bg-orange-500',
    installUrl: 'https://metamask.io/download/',
  },
  {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    description: 'Connect to your Coinbase wallet',
    icon: <QrCode className="w-6 h-6" aria-hidden="true" />,
    color: 'bg-blue-600',
    installUrl: 'https://www.coinbase.com/wallet',
  },
  {
    id: 'walletconnect',
    name: 'WalletConnect',
    description: 'Connect with WalletConnect',
    icon: <Link2 className="w-6 h-6" aria-hidden="true" />,
    color: 'bg-blue-500',
  },
];

export const WalletModal: React.FC<WalletModalProps> = ({ isOpen, onClose }) => {
  const { setConnecting, setConnected, setError, error } = useWalletStore();
  const { validateWalletConnection } = useSecurity();
  const { connectWallet: lazyConnectWallet, isLoadingConnector } = useWalletConnector();
  const [securityValidation, setSecurityValidation] = useState<{
    isValid: boolean;
    warnings: string[];
    blocks: string[];
  } | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [loadingStep, setLoadingStep] = useState<'connector' | 'security' | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // #1032: clear stale error/security state whenever the modal is (re)opened
  // #1034: move focus to the first control when the dialog opens
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSecurityValidation(null);
      const id = window.setTimeout(() => closeButtonRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, setError]);

  const liveStatusText = error
    ? error
    : loadingStep === 'connector'
    ? 'Loading wallet connector…'
    : loadingStep === 'security'
    ? 'Validating security…'
    : securityValidation && !securityValidation.isValid
    ? 'Connection blocked by security check'
    : '';

  const connectWallet = useCallback(async (walletType: SupportedWalletId) => {
    try {
      setIsConnecting(true);
      setConnecting(true);
      setError(null);
      setSecurityValidation(null);

      // Lazy load the wallet connector module
      setLoadingStep('connector');
      const result = await lazyConnectWallet(walletType);
      const { address, chainId: chainIdNumber } = result;

      // Validate security
      setLoadingStep('security');
      const validation = await validateWalletConnection(address, walletType, chainIdNumber);
      setSecurityValidation(validation);

      if (!validation.isValid) {
        // Don't connect if security validation fails
        throw new Error('Security validation failed');
      }

      const parsedChainId = toChainId(chainIdNumber);
      if (!parsedChainId) {
        throw new Error(`Unsupported network (chain ${chainIdNumber})`);
      }

      setConnected(address, walletType, parsedChainId);
      onClose();
    } catch (error: unknown) {
      setError(getWalletErrorMessage(error));
    } finally {
      setIsConnecting(false);
      setLoadingStep(null);
      setConnecting(false);
    }
  }, [
    lazyConnectWallet,
    validateWalletConnection,
    setConnected,
    setConnecting,
    setError,
    onClose,
  ]);

  const renderSecurityStatus = () => {
    if (!securityValidation) return null;

    const { isValid, warnings, blocks } = securityValidation;

    if (!isValid) {
      return (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start gap-3">
            <X className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-red-800 dark:text-red-200 mb-2">
                Connection Blocked
              </h4>
              <div className="space-y-1">
                {blocks.map((block, index) => (
                  <p key={`${block}-${index}`} className="text-sm text-red-700 dark:text-red-300">
                    • {block}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (warnings.length > 0) {
      return (
        <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                Security Warnings
              </h4>
              <div className="space-y-1">
                {warnings.map((warning, index) => (
                  <p key={`${warning}-${index}`} className="text-sm text-yellow-700 dark:text-yellow-300">
                    • {warning}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-green-800 dark:text-green-200">
              Security Verified
            </h4>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              Connection passed all security checks
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderLoadingStep = () => {
    if (loadingStep === 'connector' || (isLoadingConnector && !loadingStep)) {
      return (
        <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Loading wallet connector...
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                Please wait while we prepare the wallet connection.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (loadingStep === 'security') {
      return (
        <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Validating security...
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                Running security checks to protect your wallet.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  // Memoize wallet detection so it doesn't re-run on every render
  const installedWallets = useMemo(() => {
    const installed = new Set<SupportedWalletId>();
    
    // Detect MetaMask
    if (typeof window !== 'undefined' && window.ethereum?.isMetaMask) {
      installed.add('metamask');
    }
    
    // Detect Coinbase Wallet
    if (typeof window !== 'undefined' && window.ethereum?.isCoinbaseWallet) {
      installed.add('coinbase');
    }
    
    return installed;
  }, []);

  // The sorted list is rebuilt only when the set of detected wallets changes,
  // rather than on every render of the modal.
  const wallets = useMemo(
    () =>
      [...WALLET_OPTIONS].sort((a, b) => {
        // Sort installed wallets to top
        const aInstalled = installedWallets.has(a.id);
        const bInstalled = installedWallets.has(b.id);

        if (aInstalled && !bInstalled) return -1;
        if (!aInstalled && bInstalled) return 1;
        return 0;
      }),
    [installedWallets]
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <button
          ref={closeButtonRef}
          type="button"
          aria-label="Close wallet selector"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-xs p-1 opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close wallet selector</span>
        </button>
        <DialogHeader>
          <DialogTitle id="wallet-modal-title">Connect Wallet</DialogTitle>
          <DialogDescription id="wallet-modal-description">
            Choose a wallet to connect. Use Tab to move between options and Enter or Space to select.
          </DialogDescription>
        </DialogHeader>

        <div className="p-0">
          <div
            aria-live={error ? 'assertive' : 'polite'}
            className="sr-only"
          >
            {liveStatusText}
          </div>
          {renderLoadingStep()}
          {renderSecurityStatus()}
          
          {error && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-red-700 dark:text-red-300">
                    {error}
                  </p>
                  {error.includes('MetaMask is not installed') && (
                    <a
                      href="https://metamask.io/download/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline"
                    >
                      Click here to install MetaMask
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div className="space-y-3" role="list" aria-labelledby="wallet-modal-title">
            {wallets.map((wallet) => {
              const isInstalled = installedWallets.has(wallet.id);
              // Wallets without an install URL (WalletConnect) do not need a
              // browser extension, so they stay connectable when none is found.
              const isConnectable = isInstalled || !wallet.installUrl;
              
              if (isConnectable) {
                return (
                  <div key={wallet.id} role="listitem">
                    <button
                      type="button"
                      onClick={() => connectWallet(wallet.id)}
                      disabled={isConnecting || isLoadingConnector}
                      aria-label={`Connect with ${wallet.name}. ${wallet.description}`}
                      aria-describedby="wallet-modal-description"
                      className="w-full flex items-center gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className={`w-12 h-12 ${wallet.color} rounded-lg flex items-center justify-center text-white`} aria-hidden="true">
                        {wallet.icon}
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900 dark:text-white">
                            {wallet.name}
                          </span>
                          {isInstalled && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                              <CheckCircle2 className="w-3 h-3 mr-1" aria-hidden="true" />
                              Installed
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {wallet.description}
                        </div>
                      </div>
                      {(isConnecting || isLoadingConnector) && (
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      )}
                    </button>
                  </div>
                );
              } else {
                return (
                  <div
                    key={wallet.id}
                    role="listitem"
                    className="w-full flex items-center gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                  >
                    <div className={`w-12 h-12 ${wallet.color} rounded-lg flex items-center justify-center text-white opacity-60`} title={wallet.name} aria-label={`${wallet.name} wallet - not installed`}>
                      {wallet.icon}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {wallet.name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {wallet.description}
                      </div>
                    </div>
                    {wallet.installUrl && (
                      <a
                        href={wallet.installUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 dark:text-blue-400 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        aria-label={`Install ${wallet.name} (opens in a new tab)`}
                      >
                        Install
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    )}
                  </div>
                );
              }
            })}
          </div>

          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-200">
                <p className="font-medium mb-1">Enhanced Security Active</p>
                <p className="text-blue-700 dark:text-blue-300">
                  All connections are validated with domain verification, phishing protection, and security checks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
