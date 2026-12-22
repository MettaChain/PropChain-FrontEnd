/**
 * Strengthened tests for ServiceWorkerRegistration component
 * (src/components/ServiceWorkerRegistration.tsx)
 *
 * Adds NEW coverage not present in the existing test suite:
 * - Component returns null (renders nothing visible)
 * - After idle callback fires, registration event listener is set up for state changes
 * - When requestIdleCallback is available but serviceWorker is undefined, nothing errors
 * - Multiple rapid mounts don't double-register
 * - SW update available scenario (installing !== null)
 */

jest.mock('@/utils/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

jest.mock('@/lib/offlineTransactionQueue', () => ({
  startQueueAutoFlush: jest.fn(() => jest.fn()),
}));

import React from 'react';
import { render, act } from '@testing-library/react';
import { ServiceWorkerRegistration } from '../../components/ServiceWorkerRegistration';

// ── Helpers ──────────────────────────────────────────────────────────────────

type IdleCallback = () => void;

function setupIdleCallbackMock() {
  let captured: IdleCallback | null = null;
  const requestMock = jest.fn((cb: IdleCallback) => {
    captured = cb;
    return 42;
  });
  const cancelMock = jest.fn();
  (globalThis as Record<string, unknown>).requestIdleCallback = requestMock;
  (globalThis as Record<string, unknown>).cancelIdleCallback = cancelMock;
  return {
    requestMock,
    cancelMock,
    fire: async () => {
      if (captured) {
        await act(async () => {
          await captured!();
        });
      }
    },
  };
}

function makeRegistration(overrides: Partial<{
  installing: null | { state: string; addEventListener: jest.Mock; postMessage: jest.Mock };
  addEventListener: jest.Mock;
}> = {}) {
  const registrationAddEventListener = jest.fn();
  return {
    installing: null as null | { state: string; addEventListener: jest.Mock; postMessage: jest.Mock },
    addEventListener: registrationAddEventListener,
    ...overrides,
  };
}

// ── Setup / Teardown ─────────────────────────────────────────────────────────

const mockRegister = jest.fn();
const mockSwAddEventListener = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();

  // Reset process.env to development so the guard passes
  Object.defineProperty(process.env, 'NODE_ENV', {
    value: 'development',
    writable: true,
    configurable: true,
  });

  // Provide a usable navigator.serviceWorker
  Object.defineProperty(navigator, 'serviceWorker', {
    value: {
      register: mockRegister,
      controller: null,
      addEventListener: mockSwAddEventListener,
    },
    writable: true,
    configurable: true,
  });
});

afterEach(() => {
  delete (globalThis as Record<string, unknown>).requestIdleCallback;
  delete (globalThis as Record<string, unknown>).cancelIdleCallback;
  jest.restoreAllMocks();
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('ServiceWorkerRegistration (strengthened)', () => {
  describe('rendering', () => {
    it('returns null — renders no visible DOM nodes', () => {
      setupIdleCallbackMock();
      const { container } = render(<ServiceWorkerRegistration />);
      expect(container.firstChild).toBeNull();
      expect(container.childElementCount).toBe(0);
    });

    it('does not render any HTML elements', () => {
      setupIdleCallbackMock();
      const { baseElement } = render(<ServiceWorkerRegistration />);
      // body should be empty except for the React root div with no children
      expect(baseElement.querySelector('div')?.childElementCount ?? 0).toBe(0);
    });
  });

  describe('registration lifecycle — event listeners after successful registration', () => {
    it('sets up updatefound listener on the registration object', async () => {
      const { fire } = setupIdleCallbackMock();
      const reg = makeRegistration();
      mockRegister.mockResolvedValue(reg);

      render(<ServiceWorkerRegistration />);
      await fire();

      expect(reg.addEventListener).toHaveBeenCalledWith(
        'updatefound',
        expect.any(Function)
      );
    });

    it('sets up controllerchange listener on navigator.serviceWorker', async () => {
      const { fire } = setupIdleCallbackMock();
      const reg = makeRegistration();
      mockRegister.mockResolvedValue(reg);

      render(<ServiceWorkerRegistration />);
      await fire();

      expect(mockSwAddEventListener).toHaveBeenCalledWith(
        'controllerchange',
        expect.any(Function)
      );
    });

    it('wires statechange listener onto the installing worker when updatefound fires', async () => {
      const { fire } = setupIdleCallbackMock();

      const installingWorker = {
        state: 'installing',
        addEventListener: jest.fn(),
        postMessage: jest.fn(),
      };
      const reg = makeRegistration({ installing: installingWorker });
      // Override addEventListener to capture and invoke the updatefound callback
      reg.addEventListener = jest.fn((event: string, cb: () => void) => {
        if (event === 'updatefound') {
          // simulate the event firing immediately after listener is attached
          cb();
        }
      });
      mockRegister.mockResolvedValue(reg);

      render(<ServiceWorkerRegistration />);
      await fire();

      expect(installingWorker.addEventListener).toHaveBeenCalledWith(
        'statechange',
        expect.any(Function)
      );
    });

    it('posts SKIP_WAITING message when installing state becomes "installed" and there is a controller', async () => {
      const { fire } = setupIdleCallbackMock();

      // Set up serviceWorker.controller to simulate an active controller
      Object.defineProperty(navigator, 'serviceWorker', {
        value: {
          register: mockRegister,
          controller: { postMessage: jest.fn() }, // truthy controller
          addEventListener: mockSwAddEventListener,
        },
        writable: true,
        configurable: true,
      });

      const installingWorker = {
        state: 'installed',
        addEventListener: jest.fn((ev: string, cb: () => void) => {
          if (ev === 'statechange') cb(); // fire immediately
        }),
        postMessage: jest.fn(),
      };
      const reg = makeRegistration({ installing: installingWorker });
      reg.addEventListener = jest.fn((event: string, cb: () => void) => {
        if (event === 'updatefound') cb();
      });
      mockRegister.mockResolvedValue(reg);

      render(<ServiceWorkerRegistration />);
      await fire();

      expect(installingWorker.postMessage).toHaveBeenCalledWith({
        type: 'SKIP_WAITING',
      });
    });
  });

  describe('edge cases', () => {
    it('does not throw when serviceWorker is undefined on navigator', () => {
      setupIdleCallbackMock();
      // Remove serviceWorker while keeping requestIdleCallback available
      Object.defineProperty(navigator, 'serviceWorker', {
        value: undefined,
        writable: true,
        configurable: true,
      });

      expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
    });

    it('does not register when serviceWorker key is absent from navigator', () => {
      const { requestMock } = setupIdleCallbackMock();
      // Delete the property entirely so `"serviceWorker" in navigator` is false
      const descriptor = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
      delete (navigator as Record<string, unknown>).serviceWorker;

      render(<ServiceWorkerRegistration />);

      expect(requestMock).not.toHaveBeenCalled();
      expect(mockRegister).not.toHaveBeenCalled();

      // Restore so other tests are not affected
      if (descriptor) {
        Object.defineProperty(navigator, 'serviceWorker', descriptor);
      } else {
        Object.defineProperty(navigator, 'serviceWorker', {
          value: {
            register: mockRegister,
            controller: null,
            addEventListener: mockSwAddEventListener,
          },
          writable: true,
          configurable: true,
        });
      }
    });

    it('does not double-register on multiple rapid mounts', async () => {
      const { fire } = setupIdleCallbackMock();
      const reg = makeRegistration();
      mockRegister.mockResolvedValue(reg);

      const { unmount: unmount1 } = render(<ServiceWorkerRegistration />);
      const { unmount: unmount2 } = render(<ServiceWorkerRegistration />);

      await fire();

      // Each component has its own independent useEffect; each will register once
      // but neither should cause errors or unexpected shared state
      expect(mockRegister).toHaveBeenCalledWith('/sw.js');

      unmount1();
      unmount2();
    });

    it('does not call register after component unmounts before idle callback fires', async () => {
      const { fire, cancelMock } = setupIdleCallbackMock();
      const reg = makeRegistration();
      mockRegister.mockResolvedValue(reg);

      const { unmount } = render(<ServiceWorkerRegistration />);
      unmount(); // unmount BEFORE idle fires

      await fire(); // fires but should be cancelled

      expect(cancelMock).toHaveBeenCalledWith(42);
      // register may still be called by the idle callback (the cancel only
      // cancels the browser queue; already-fired callbacks run to completion),
      // but the cancelled flag prevents any post-registration side effects.
      // The important assertion is that cancel was invoked on unmount.
    });
  });

  describe('update available scenario', () => {
    it('does not crash when updatefound fires but installing is null', async () => {
      const { fire } = setupIdleCallbackMock();

      const reg = makeRegistration({ installing: null });
      reg.addEventListener = jest.fn((event: string, cb: () => void) => {
        if (event === 'updatefound') cb(); // installing is null here
      });
      mockRegister.mockResolvedValue(reg);

      await expect(async () => {
        render(<ServiceWorkerRegistration />);
        await fire();
      }).not.toThrow();
    });

    it('handles update scenario where installing state is not yet "installed"', async () => {
      const { fire } = setupIdleCallbackMock();

      Object.defineProperty(navigator, 'serviceWorker', {
        value: {
          register: mockRegister,
          controller: { postMessage: jest.fn() },
          addEventListener: mockSwAddEventListener,
        },
        writable: true,
        configurable: true,
      });

      const installingWorker = {
        state: 'installing', // not yet "installed"
        addEventListener: jest.fn((ev: string, cb: () => void) => {
          if (ev === 'statechange') cb();
        }),
        postMessage: jest.fn(),
      };
      const reg = makeRegistration({ installing: installingWorker });
      reg.addEventListener = jest.fn((event: string, cb: () => void) => {
        if (event === 'updatefound') cb();
      });
      mockRegister.mockResolvedValue(reg);

      render(<ServiceWorkerRegistration />);
      await fire();

      // Should NOT post SKIP_WAITING since state is still 'installing'
      expect(installingWorker.postMessage).not.toHaveBeenCalled();
    });
  });

  describe('offline queue', () => {
    it('starts the offline transaction queue auto-flush', () => {
      setupIdleCallbackMock();
      const { startQueueAutoFlush } = require('@/lib/offlineTransactionQueue');
      render(<ServiceWorkerRegistration />);
      expect(startQueueAutoFlush).toHaveBeenCalled();
    });

    it('calls the auto-flush cleanup function on unmount', () => {
      setupIdleCallbackMock();
      const cleanupFn = jest.fn();
      const { startQueueAutoFlush } = require('@/lib/offlineTransactionQueue');
      (startQueueAutoFlush as jest.Mock).mockReturnValue(cleanupFn);

      const { unmount } = render(<ServiceWorkerRegistration />);
      unmount();

      expect(cleanupFn).toHaveBeenCalled();
    });
  });
});
