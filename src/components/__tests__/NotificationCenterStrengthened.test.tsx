import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { NotificationCenter } from '@/components/NotificationCenter';
import type { PropertyAlert, Property } from '@/types/property';

// --- Mock UI components (same pattern as NotificationCenter.test.tsx) ---

jest.mock('@/components/ui/button', () => ({
  Button: ({
    children,
    onClick,
    variant,
    size,
    className,
    ...props
  }: React.PropsWithChildren<Record<string, unknown>>) => (
    <button
      onClick={onClick as React.MouseEventHandler}
      className={className as string}
      data-variant={variant as string}
      data-size={size as string}
      {...props}
    >
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/card', () => ({
  Card: ({ children, className }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={className} data-testid="card">{children}</div>
  ),
  CardContent: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <div data-testid="card-content">{children}</div>
  ),
  CardDescription: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <p data-testid="card-description">{children}</p>
  ),
  CardHeader: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <div data-testid="card-header">{children}</div>
  ),
  CardTitle: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <h3 data-testid="card-title">{children}</h3>
  ),
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({
    children,
    variant,
    className,
  }: React.PropsWithChildren<{ variant?: string; className?: string }>) => (
    <span className={className} data-variant={variant}>
      {children}
    </span>
  ),
}));

jest.mock('@/components/ui/sheet', () => ({
  Sheet: ({
    children,
    open,
  }: React.PropsWithChildren<{ open?: boolean; onOpenChange?: (open: boolean) => void }>) => (
    <div data-testid="sheet" data-open={open}>{children}</div>
  ),
  SheetContent: ({ children, className }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={className} data-testid="sheet-content">{children}</div>
  ),
  SheetDescription: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <p data-testid="sheet-description">{children}</p>
  ),
  SheetHeader: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <div data-testid="sheet-header">{children}</div>
  ),
  SheetTitle: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <h2 data-testid="sheet-title">{children}</h2>
  ),
  SheetTrigger: ({ children }: React.PropsWithChildren<Record<string, unknown>>) => (
    <div data-testid="sheet-trigger">{children}</div>
  ),
}));

jest.mock('@/components/ui/scroll-area', () => ({
  ScrollArea: ({ children, className }: React.PropsWithChildren<{ className?: string }>) => (
    <div className={className} data-testid="scroll-area">{children}</div>
  ),
}));

jest.mock('@/components/ui/EmptyState', () => ({
  EmptyState: ({ title, description }: { title: string; description: string }) => (
    <div data-testid="empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  ),
}));

jest.mock('date-fns', () => ({
  formatDistanceToNow: () => '2 days ago',
}));

// --- Helpers ---

const makeProperty = (overrides: Partial<Property> & Pick<Property, 'id' | 'name'>): Property => ({
  id: overrides.id,
  name: overrides.name,
  description: 'A test property',
  location: {
    address: '123 Main St',
    city: 'Miami',
    state: 'FL',
    country: 'USA',
    zipCode: '33101',
    coordinates: { lat: 25.77, lng: -80.19 },
  },
  price: { total: 300000, perToken: 30000, currency: 'USD' },
  propertyType: 'residential',
  blockchain: 'ethereum',
  tokenInfo: {
    totalSupply: 1000,
    available: 500,
    sold: 500,
    contractAddress: '0xABC',
    tokenSymbol: 'PROP',
  },
  metrics: { roi: 6.0, annualReturn: 18000, transactionVolume: 500000, appreciationRate: 3.0 },
  details: { squareFeet: 1200, yearBuilt: 2018, amenities: [] },
  images: [],
  listedDate: '2025-01-01',
  status: 'active',
  ...overrides,
});

const makeAlert = (overrides: Partial<PropertyAlert> = {}): PropertyAlert => ({
  id: 'alert-1',
  savedSearchId: 'search-1',
  savedSearchName: 'Downtown Condos',
  matchingProperties: [],
  newPropertiesCount: 3,
  createdAt: new Date().toISOString(),
  isRead: false,
  userId: 'user-1',
  ...overrides,
});

const defaultProps = {
  alerts: [] as PropertyAlert[],
  onMarkAsRead: jest.fn(),
  onMarkAllAsRead: jest.fn(),
  onClearAlert: jest.fn(),
};

// --- Tests ---

describe('NotificationCenter — strengthened tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('empty state', () => {
    it('renders the EmptyState component when alerts array is empty', () => {
      render(<NotificationCenter {...defaultProps} alerts={[]} />);
      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
      expect(screen.getByText('No alerts yet')).toBeInTheDocument();
    });

    it('does not render any Card elements when alerts is empty', () => {
      render(<NotificationCenter {...defaultProps} alerts={[]} />);
      expect(screen.queryByTestId('card')).not.toBeInTheDocument();
    });
  });

  describe('unread count badge', () => {
    it('shows no badge when all alerts are read', () => {
      const alerts = [
        makeAlert({ id: '1', isRead: true }),
        makeAlert({ id: '2', isRead: true }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.queryByText('1')).not.toBeInTheDocument();
      expect(screen.queryByText('2')).not.toBeInTheDocument();
    });

    it('shows correct badge count for one unread alert', () => {
      const alerts = [
        makeAlert({ id: '1', isRead: false }),
        makeAlert({ id: '2', isRead: true }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('shows correct badge count for multiple unread alerts', () => {
      const alerts = [
        makeAlert({ id: '1', isRead: false }),
        makeAlert({ id: '2', isRead: false }),
        makeAlert({ id: '3', isRead: false }),
        makeAlert({ id: '4', isRead: true }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('shows "99+" badge when unread count exceeds 99', () => {
      const alerts = Array.from({ length: 100 }, (_, i) =>
        makeAlert({ id: `a${i}`, isRead: false }),
      );
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('99+')).toBeInTheDocument();
    });
  });

  describe('read vs unread visual distinction', () => {
    it('shows "New" badge only on unread alerts', () => {
      const alerts = [
        makeAlert({ id: '1', isRead: false, savedSearchName: 'UnreadSearch' }),
        makeAlert({ id: '2', isRead: true, savedSearchName: 'ReadSearch' }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      // "New" badge should appear exactly once
      const newBadges = screen.getAllByText('New');
      expect(newBadges).toHaveLength(1);
    });

    it('does not show "New" badge on read alerts', () => {
      const alerts = [makeAlert({ isRead: true })];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.queryByText('New')).not.toBeInTheDocument();
    });

    it('shows "Mark as read" button only for unread alerts', () => {
      const alerts = [
        makeAlert({ id: '1', isRead: false }),
        makeAlert({ id: '2', isRead: true }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      const markAsReadButtons = screen.getAllByText('Mark as read');
      expect(markAsReadButtons).toHaveLength(1);
    });
  });

  describe('markAllAsRead', () => {
    it('shows "Mark all as read" button when unread alerts exist', () => {
      const alerts = [makeAlert({ isRead: false })];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('Mark all as read')).toBeInTheDocument();
    });

    it('does not show "Mark all as read" button when all alerts are read', () => {
      const alerts = [makeAlert({ isRead: true })];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.queryByText('Mark all as read')).not.toBeInTheDocument();
    });

    it('calls onMarkAllAsRead when "Mark all as read" is clicked', () => {
      const onMarkAllAsRead = jest.fn();
      const alerts = [makeAlert({ isRead: false })];
      render(
        <NotificationCenter
          {...defaultProps}
          alerts={alerts}
          onMarkAllAsRead={onMarkAllAsRead}
        />,
      );
      fireEvent.click(screen.getByText('Mark all as read'));
      expect(onMarkAllAsRead).toHaveBeenCalledTimes(1);
    });
  });

  describe('markAsRead', () => {
    it('calls onMarkAsRead with the correct alert id when "Mark as read" is clicked', () => {
      const onMarkAsRead = jest.fn();
      const alerts = [makeAlert({ id: 'alert-xyz', isRead: false })];
      render(
        <NotificationCenter
          {...defaultProps}
          alerts={alerts}
          onMarkAsRead={onMarkAsRead}
        />,
      );
      fireEvent.click(screen.getByText('Mark as read'));
      expect(onMarkAsRead).toHaveBeenCalledWith('alert-xyz');
    });

    it('calls onMarkAsRead with the correct id when multiple unread alerts are present', () => {
      const onMarkAsRead = jest.fn();
      const alerts = [
        makeAlert({ id: 'first-alert', isRead: false, savedSearchName: 'First Search' }),
        makeAlert({ id: 'second-alert', isRead: false, savedSearchName: 'Second Search' }),
      ];
      render(
        <NotificationCenter
          {...defaultProps}
          alerts={alerts}
          onMarkAsRead={onMarkAsRead}
        />,
      );
      const markAsReadButtons = screen.getAllByText('Mark as read');
      fireEvent.click(markAsReadButtons[0]);
      expect(onMarkAsRead).toHaveBeenCalledWith('first-alert');

      fireEvent.click(markAsReadButtons[1]);
      expect(onMarkAsRead).toHaveBeenCalledWith('second-alert');
    });
  });

  describe('clearAlert', () => {
    it('calls onClearAlert with the correct alert id when the clear button is clicked', () => {
      const onClearAlert = jest.fn();
      const alerts = [makeAlert({ id: 'clear-me', isRead: false })];
      const { container } = render(
        <NotificationCenter
          {...defaultProps}
          alerts={alerts}
          onClearAlert={onClearAlert}
        />,
      );
      // The clear button has class "h-6 w-6 p-0 text-gray-500 hover:text-red-600"
      const clearBtn = container.querySelector('button.h-6');
      expect(clearBtn).not.toBeNull();
      fireEvent.click(clearBtn!);
      expect(onClearAlert).toHaveBeenCalledWith('clear-me');
    });
  });

  describe('error fallback — alert with 0 matching properties', () => {
    it('renders gracefully when newPropertiesCount is 0 and matchingProperties is empty', () => {
      const alerts = [
        makeAlert({
          id: 'zero-props',
          newPropertiesCount: 0,
          matchingProperties: [],
        }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      // Should not throw; card should still render
      expect(screen.getByTestId('card')).toBeInTheDocument();
      // "0 new properties match your search" should appear
      expect(screen.getByText('0 new properties match your search')).toBeInTheDocument();
    });

    it('does not render "New properties:" section when matchingProperties is empty', () => {
      const alerts = [
        makeAlert({
          id: 'zero-props',
          newPropertiesCount: 0,
          matchingProperties: [],
        }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.queryByText('New properties:')).not.toBeInTheDocument();
    });
  });

  describe('alert with matching properties', () => {
    it('renders property names inside the alert card', () => {
      const alerts = [
        makeAlert({
          matchingProperties: [
            makeProperty({ id: 'p1', name: 'Ocean View Suite' }),
          ],
          newPropertiesCount: 1,
        }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('Ocean View Suite')).toBeInTheDocument();
    });

    it('shows "+N more properties" label when there are more than 3 matching properties', () => {
      const properties = Array.from({ length: 5 }, (_, i) =>
        makeProperty({ id: `p${i}`, name: `Property ${i}` }),
      );
      const alerts = [
        makeAlert({ matchingProperties: properties, newPropertiesCount: 5 }),
      ];
      render(<NotificationCenter {...defaultProps} alerts={alerts} />);
      expect(screen.getByText('+2 more properties')).toBeInTheDocument();
    });
  });
});
