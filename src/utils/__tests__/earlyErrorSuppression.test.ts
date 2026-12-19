/* eslint-disable no-console */
import type * as EarlyErrorSuppressionModule from '../earlyErrorSuppression';

type ConsoleError = typeof console.error;
type ConsoleWarn = typeof console.warn;

describe('earlyErrorSuppression', () => {
  let originalConsoleError: ConsoleError;
  let originalConsoleWarn: ConsoleWarn;
  let originalWindowOnError: OnErrorEventHandler;
  let activeCleanup: (() => void) | null = null;

  const loadModule = (): typeof EarlyErrorSuppressionModule => {
    jest.resetModules();
    const mod = require('../earlyErrorSuppression') as typeof EarlyErrorSuppressionModule;
    activeCleanup = mod.cleanupEarlyErrorSuppression;
    return mod;
  };

  beforeEach(() => {
    originalConsoleError = console.error;
    originalConsoleWarn = console.warn;
    originalWindowOnError = window.onerror;
  });

  afterEach(() => {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    jest.resetModules();
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
    window.onerror = originalWindowOnError;
  });

  it('suppresses matching console patterns case-insensitively and keeps real errors', () => {
    const consoleErrorSpy = jest.fn();
    const consoleWarnSpy = jest.fn();
    console.error = consoleErrorSpy;
    console.warn = consoleWarnSpy;

    loadModule();

    expect(console.error).not.toBe(consoleErrorSpy);
    expect(console.warn).not.toBe(consoleWarnSpy);

    // Wallet extension noise is hidden, regardless of case.
    console.error('Uncaught Error: EVMASK.JS failed to inject');
    console.warn('warning with selectExtension pattern');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();

    // Real application errors are still reported, with their original arguments.
    const payload = { code: 500 };
    console.error('some normal error', payload);
    console.warn('normal warning');
    expect(consoleErrorSpy).toHaveBeenCalledWith('some normal error', payload);
    expect(consoleWarnSpy).toHaveBeenCalledWith('normal warning');
  });

  it('supports non-string arguments without crashing or hiding real errors', () => {
    const consoleErrorSpy = jest.fn();
    console.error = consoleErrorSpy;

    loadModule();

    const realError = new Error('network request failed');
    console.error(realError);
    expect(consoleErrorSpy).toHaveBeenCalledWith(realError);

    console.error('evmAsk.js', null);
    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
  });

  it('restores console methods and stops suppressing after cleanup', () => {
    const consoleErrorSpy = jest.fn();
    const consoleWarnSpy = jest.fn();
    console.error = consoleErrorSpy;
    console.warn = consoleWarnSpy;

    const { cleanupEarlyErrorSuppression } = loadModule();

    console.error('evmAsk.js');
    expect(consoleErrorSpy).not.toHaveBeenCalled();

    cleanupEarlyErrorSuppression();
    activeCleanup = null;

    expect(console.error).toBe(consoleErrorSpy);
    expect(console.warn).toBe(consoleWarnSpy);

    console.error('evmAsk.js');
    console.warn('selectExtension');
    expect(consoleErrorSpy).toHaveBeenCalledWith('evmAsk.js');
    expect(consoleWarnSpy).toHaveBeenCalledWith('selectExtension');
  });

  it('cleans up listeners and window.onerror handlers', () => {
    const addSpy = jest.spyOn(window, 'addEventListener');
    const removeSpy = jest.spyOn(window, 'removeEventListener');

    const { cleanupEarlyErrorSuppression } = loadModule();

    expect(addSpy).toHaveBeenCalledWith('error', expect.any(Function), true);
    expect(addSpy).toHaveBeenCalledWith('unhandledrejection', expect.any(Function));

    cleanupEarlyErrorSuppression();
    activeCleanup = null;

    expect(removeSpy).toHaveBeenCalledWith('error', expect.any(Function), true);
    expect(removeSpy).toHaveBeenCalledWith('unhandledrejection', expect.any(Function));
    expect(window.onerror).toBe(originalWindowOnError);

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it('allows cleanup to be called more than once safely', () => {
    const { cleanupEarlyErrorSuppression } = loadModule();

    expect(() => cleanupEarlyErrorSuppression()).not.toThrow();
    expect(() => cleanupEarlyErrorSuppression()).not.toThrow();
    activeCleanup = null;
    expect(console.error).toBe(originalConsoleError);
  });

  it('suppresses matching global error events and lets real errors through', () => {
    loadModule();

    const suppressed = new ErrorEvent('error', {
      message: 'Uncaught Error: evmAsk.js',
      error: new Error('evmAsk.js'),
      filename: 'chrome-extension://abc/evmAsk.js',
    });
    const suppressedPrevent = jest.spyOn(suppressed, 'preventDefault');
    const suppressedStop = jest.spyOn(suppressed, 'stopPropagation');
    window.dispatchEvent(suppressed);

    expect(suppressedPrevent).toHaveBeenCalledTimes(1);
    expect(suppressedStop).toHaveBeenCalledTimes(1);

    const realError = new ErrorEvent('error', {
      message: 'Uncaught TypeError: cannot read property of undefined',
      error: new TypeError('cannot read property of undefined'),
      filename: 'app.js',
    });
    const realPrevent = jest.spyOn(realError, 'preventDefault');
    const realStop = jest.spyOn(realError, 'stopPropagation');
    window.dispatchEvent(realError);

    expect(realPrevent).not.toHaveBeenCalled();
    expect(realStop).not.toHaveBeenCalled();
  });

  it('suppresses matching unhandled promise rejections and keeps real ones', () => {
    loadModule();

    const suppressed = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.defineProperty(suppressed, 'reason', {
      value: new Error('selectExtension rejected'),
    });
    const suppressedPrevent = jest.spyOn(suppressed, 'preventDefault');
    const suppressedStop = jest.spyOn(suppressed, 'stopPropagation');
    window.dispatchEvent(suppressed);

    expect(suppressedPrevent).toHaveBeenCalledTimes(1);
    expect(suppressedStop).toHaveBeenCalledTimes(1);

    const real = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.defineProperty(real, 'reason', {
      value: new Error('payment request failed'),
    });
    const realPrevent = jest.spyOn(real, 'preventDefault');
    const realStop = jest.spyOn(real, 'stopPropagation');
    window.dispatchEvent(real);

    expect(realPrevent).not.toHaveBeenCalled();
    expect(realStop).not.toHaveBeenCalled();
  });

  it('overrides window.onerror only for matching patterns and delegates the rest', () => {
    const previousHandler = jest.fn(() => false);
    window.onerror = previousHandler as unknown as OnErrorEventHandler;

    const { cleanupEarlyErrorSuppression } = loadModule();

    const currentOnError = window.onerror as unknown as (
      message: string,
      source?: string,
      lineno?: number,
      colno?: number,
      error?: unknown,
    ) => unknown;

    expect(currentOnError('Uncaught Error: evmAsk.js', 'extension.js', 1, 1, null)).toBe(true);
    expect(previousHandler).not.toHaveBeenCalled();

    const realError = new Error('boom');
    expect(currentOnError('Uncaught Error: boom', 'app.js', 10, 2, realError)).toBe(false);
    expect(previousHandler).toHaveBeenCalledWith(
      'Uncaught Error: boom',
      'app.js',
      10,
      2,
      realError,
    );

    cleanupEarlyErrorSuppression();
    activeCleanup = null;
    expect(window.onerror).toBe(previousHandler);
  });

  it('returns false from window.onerror when there is no earlier handler and error is real', () => {
    window.onerror = null;
    loadModule();

    const currentOnError = window.onerror as unknown as (
      message: string,
      source?: string,
      lineno?: number,
      colno?: number,
      error?: unknown,
    ) => unknown;

    expect(currentOnError('Uncaught Error: real failure')).toBe(false);
  });

  it('exposes initializeEarlyErrorSuppression as a safe no-op', () => {
    const { initializeEarlyErrorSuppression } = loadModule();

    expect(() => initializeEarlyErrorSuppression()).not.toThrow();
    // Suppression stays active after initialization.
    const consoleErrorSpy = jest.fn();
    expect(console.error).not.toBe(originalConsoleError);
    console.error('evmAsk.js');
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });
});
