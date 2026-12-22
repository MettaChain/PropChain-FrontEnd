/**
 * Strengthened analytics/event-logging tests — issue #1582
 *
 * There is no dedicated analytics module in this project.  Analytics-style
 * event instrumentation lives in src/utils/structuredLogger.ts via the domain
 * helpers: performance(), network(), web3(), transaction(), component().
 *
 * These tests cover:
 * - Event payload structure (fields present, types correct)
 * - No-op behaviour when the relevant feature flag is disabled
 *   (enablePerformanceMonitoring, enableNetworkLogging, enableWeb3Logging)
 * - Correct function signatures (helper functions logNetworkRequest,
 *   logWeb3Activity, logTransaction, createPerformanceTracker)
 * - Buffer management and flush behaviour
 */

import {
  createStructuredLogger,
  logNetworkRequest,
  logWeb3Activity,
  logTransaction,
  createPerformanceTracker,
  StructuredLogEntry,
  StructuredLoggerConfig,
} from '../../utils/structuredLogger';

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../../utils/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    getCorrelationId: jest.fn(() => 'corr-test-123'),
  },
  createLogger: jest.fn(),
  configureLogger: jest.fn(),
  getLoggerConfig: jest.fn(),
  createRequestLogger: jest.fn(),
  replaceConsole: jest.fn(),
  createPerformanceLogger: jest.fn(),
  LogLevel: { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 },
}));

jest.mock('../../utils/errorReporting', () => ({
  errorReporting: { reportError: jest.fn() },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeLogger(overrides?: Partial<StructuredLoggerConfig>) {
  return createStructuredLogger({
    enablePerformanceMonitoring: true,
    enableNetworkLogging: true,
    enableWeb3Logging: true,
    enableErrorTracking: false,
    enableRemote: false,
    maxLogEntries: 100,
    flushInterval: 60_000, // prevent auto-flush during tests
    ...overrides,
  });
}

// ── Test suites ───────────────────────────────────────────────────────────────

describe('StructuredLogger — analytics event payloads (strengthened)', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── performance events ──────────────────────────────────────────────────

  describe('performance events', () => {
    it('buffers a performance event with the correct payload structure', () => {
      const sl = makeLogger();
      sl.performance('property-search', 123);

      const buf = sl.getBuffer();
      expect(buf).toHaveLength(1);

      const entry = buf[0];
      expect(entry.message).toBe('Performance: property-search');
      expect(entry.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(entry.sessionId).toBeDefined();
      expect(entry.correlationId).toBe('corr-test-123');

      sl.destroy();
    });

    it('includes the operation name and duration in the nested metadata', () => {
      const sl = makeLogger();
      sl.performance('load-listings', 456);

      const entry = sl.getBuffer()[0];
      const perfData = (entry.metadata as Record<string, unknown>)?.performance as Record<string, unknown>;
      expect(perfData).toBeDefined();
      expect(perfData.operation).toBe('load-listings');
      expect(perfData.duration).toBe(456);

      sl.destroy();
    });

    it('is a no-op when enablePerformanceMonitoring is false', () => {
      const sl = makeLogger({ enablePerformanceMonitoring: false });
      sl.performance('should-not-log', 100);

      expect(sl.getBuffer()).toHaveLength(0);
      sl.destroy();
    });

    it('createPerformanceTracker returns a numeric duration on end()', () => {
      const tracker = createPerformanceTracker('token-fetch');
      const duration = tracker.end();
      expect(typeof duration).toBe('number');
      expect(duration).toBeGreaterThanOrEqual(0);
    });
  });

  // ── network events ──────────────────────────────────────────────────────

  describe('network events', () => {
    it('buffers a network event with url, method, status, responseTime', () => {
      const sl = makeLogger();
      sl.network('https://api.propchain.com/properties', 'GET', 200, 85);

      const entry = sl.getBuffer()[0];
      expect(entry.network).toEqual({
        url: 'https://api.propchain.com/properties',
        method: 'GET',
        status: 200,
        responseTime: 85,
      });

      sl.destroy();
    });

    it('logs a network 4xx response as an error-level entry', () => {
      const sl = makeLogger({ enableErrorTracking: false });
      sl.network('https://api.propchain.com/missing', 'GET', 404, 30);

      const entry = sl.getBuffer()[0];
      // The underlying logger.error should be called (via the error() method)
      const { logger } = require('../../utils/logger');
      expect(logger.error).toHaveBeenCalled();

      sl.destroy();
    });

    it('logs a 5xx response as an error-level entry', () => {
      const sl = makeLogger({ enableErrorTracking: false });
      sl.network('https://api.propchain.com/crash', 'POST', 500, 1000);

      const { logger } = require('../../utils/logger');
      expect(logger.error).toHaveBeenCalled();

      sl.destroy();
    });

    it('logs a 2xx response as an info-level entry', () => {
      const sl = makeLogger();
      sl.network('https://api.propchain.com/properties', 'POST', 201, 50);

      const { logger } = require('../../utils/logger');
      expect(logger.info).toHaveBeenCalled();

      sl.destroy();
    });

    it('is a no-op when enableNetworkLogging is false', () => {
      const sl = makeLogger({ enableNetworkLogging: false });
      sl.network('https://api.propchain.com/properties', 'GET', 200, 10);

      expect(sl.getBuffer()).toHaveLength(0);
      sl.destroy();
    });

    it('logNetworkRequest helper forwards to the singleton without throwing', () => {
      expect(() =>
        logNetworkRequest('https://api.propchain.com/test', 'DELETE', 204, 15)
      ).not.toThrow();
    });
  });

  // ── web3 events ─────────────────────────────────────────────────────────

  describe('web3 events', () => {
    it('buffers a web3 event with chainId and truncated account', () => {
      const sl = makeLogger();
      sl.web3('wallet-connected', 1, '0xAbCd1234AbCd1234AbCd1234AbCd1234AbCd1234');

      const entry = sl.getBuffer()[0];
      expect(entry.web3?.chainId).toBe(1);
      // Account should be truncated: first 6 + ... + last 4 chars
      expect(entry.web3?.account).toBe('0xAbCd...1234');

      sl.destroy();
    });

    it('buffers a web3 event without account when account is undefined', () => {
      const sl = makeLogger();
      sl.web3('chain-switched', 137);

      const entry = sl.getBuffer()[0];
      expect(entry.web3?.chainId).toBe(137);
      expect(entry.web3?.account).toBeUndefined();

      sl.destroy();
    });

    it('is a no-op when enableWeb3Logging is false', () => {
      const sl = makeLogger({ enableWeb3Logging: false });
      sl.web3('wallet-connected', 1, '0x1234');

      expect(sl.getBuffer()).toHaveLength(0);
      sl.destroy();
    });

    it('logWeb3Activity helper forwards to the singleton without throwing', () => {
      expect(() => logWeb3Activity('swap', 1, '0x0000000000000000000000000000000000001234')).not.toThrow();
    });
  });

  // ── transaction events ──────────────────────────────────────────────────

  describe('transaction events', () => {
    it('buffers a transaction event with hash, chainId and gasUsed', () => {
      const sl = makeLogger();
      const txHash = '0xdeadbeefdeadbeefdeadbeefdeadbeef';
      sl.transaction(txHash, 1, '21000');

      const entry = sl.getBuffer()[0];
      expect(entry.message).toBe(`Transaction: ${txHash}`);
      expect(entry.web3?.transactionHash).toBe(txHash);
      expect(entry.web3?.chainId).toBe(1);
      expect(entry.web3?.gasUsed).toBe('21000');

      sl.destroy();
    });

    it('is a no-op when enableWeb3Logging is false', () => {
      const sl = makeLogger({ enableWeb3Logging: false });
      sl.transaction('0xabc', 1, '21000');

      expect(sl.getBuffer()).toHaveLength(0);
      sl.destroy();
    });

    it('logTransaction helper forwards to the singleton without throwing', () => {
      expect(() => logTransaction('0xdeadbeef', 56, '50000')).not.toThrow();
    });
  });

  // ── component events ────────────────────────────────────────────────────

  describe('component events', () => {
    it('buffers a component event with correct component and action fields', () => {
      const sl = makeLogger();
      sl.component('PropertyCard', 'mounted');

      const entry = sl.getBuffer()[0];
      expect(entry.component).toBe('PropertyCard');
      expect(entry.action).toBe('mounted');
      expect(entry.message).toBe('Component: PropertyCard - mounted');

      sl.destroy();
    });
  });

  // ── common payload fields ───────────────────────────────────────────────

  describe('common event payload fields', () => {
    it('every event includes a timestamp in ISO-8601 format', () => {
      const sl = makeLogger();
      sl.info('test-event');

      const entry = sl.getBuffer()[0];
      expect(entry.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);

      sl.destroy();
    });

    it('every event includes a sessionId', () => {
      const sl = makeLogger();
      sl.info('another-event');

      const entry = sl.getBuffer()[0];
      expect(entry.sessionId).toMatch(/^sess_\d+_[a-f0-9]+$/);

      sl.destroy();
    });

    it('every event includes a correlationId when one is active', () => {
      const sl = makeLogger();
      sl.info('correlation-event');

      const entry = sl.getBuffer()[0];
      expect(entry.correlationId).toBe('corr-test-123');

      sl.destroy();
    });
  });

  // ── buffer management ───────────────────────────────────────────────────

  describe('buffer management', () => {
    it('clearBuffer empties all buffered events', () => {
      const sl = makeLogger();
      sl.info('evt1');
      sl.info('evt2');
      expect(sl.getBuffer()).toHaveLength(2);

      sl.clearBuffer();
      expect(sl.getBuffer()).toHaveLength(0);

      sl.destroy();
    });

    it('respects maxLogEntries cap', () => {
      const sl = makeLogger({ maxLogEntries: 3 });
      sl.info('a');
      sl.info('b');
      sl.info('c');
      sl.info('d'); // should evict 'a'

      const buf = sl.getBuffer();
      expect(buf).toHaveLength(3);
      expect(buf[0].message).toBe('b');

      sl.destroy();
    });

    it('flush() resolves as a Promise', async () => {
      const sl = makeLogger();
      sl.info('pre-flush');
      await expect(sl.flush()).resolves.toBeUndefined();
      sl.destroy();
    });

    it('setUserId attaches userId to subsequent events', () => {
      const sl = makeLogger();
      sl.setUserId('user-42');
      sl.info('after-set-user');

      const entry = sl.getBuffer()[0];
      expect(entry.userId).toBe('user-42');

      sl.destroy();
    });
  });
});
