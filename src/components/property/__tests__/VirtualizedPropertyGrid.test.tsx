import React from 'react';
import { render, screen } from '@testing-library/react';
import { VirtualizedPropertyGrid } from '@/components/VirtualizedPropertyGrid';
import type { Property } from '@/types/property';

jest.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        index,
        start: index * 450,
        size: 450,
      })),
    getTotalSize: () => count * 450,
  }),
}));

jest.mock('@/components/PropertyCard', () => ({
  PropertyCard: ({ property, viewMode }: { property: Property; viewMode: string }) => (
    <div
      data-testid="property-card"
      data-property-id={property.id}
      data-view-mode={viewMode}
    >
      {property.name}
    </div>
  ),
}));

const makeProperty = (id: string, name: string): Property => ({
  id,
  name,
  description: '',
  location: {
    address: '1 Test St',
    city: 'Testville',
    state: 'TS',
    country: 'USA',
    zipCode: '00000',
    coordinates: { lat: 0, lng: 0 },
  },
  price: { total: 1, perToken: 1, currency: 'ETH' },
  propertyType: 'residential',
  blockchain: 'ethereum',
  tokenInfo: { totalSupply: 100, available: 50, sold: 50, contractAddress: '0xabc', tokenSymbol: 'TST' },
  metrics: { roi: 5, annualReturn: 1, transactionVolume: 0, appreciationRate: 0 },
  details: { squareFeet: 1000, yearBuilt: 2020, amenities: [] },
  images: [],
  listedDate: '2024-01-01',
  status: 'active',
});

describe('VirtualizedPropertyGrid', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1280,
    });
  });

  it('shows the empty state when there are no properties', () => {
    render(<VirtualizedPropertyGrid properties={[]} />);

    expect(screen.getByText('No properties found')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders an accessible list with each property card', () => {
    const properties = [makeProperty('1', 'Alpha'), makeProperty('2', 'Beta')];
    render(<VirtualizedPropertyGrid properties={properties} />);

    const list = screen.getByRole('list', { name: 'Property listings, 2 items' });
    expect(list).toBeInTheDocument();

    const cards = screen.getAllByTestId('property-card');
    expect(cards).toHaveLength(2);
    expect(cards.map((card) => card.textContent)).toEqual(['Alpha', 'Beta']);
  });

  it('uses a singular label for a single listing', () => {
    render(<VirtualizedPropertyGrid properties={[makeProperty('1', 'Alpha')]} />);

    expect(
      screen.getByRole('list', { name: 'Property listings, 1 item' }),
    ).toBeInTheDocument();
  });

  it('passes the selected view mode to each card', () => {
    render(
      <VirtualizedPropertyGrid
        properties={[makeProperty('1', 'Alpha')]}
        viewMode="list"
      />,
    );

    expect(screen.getByTestId('property-card')).toHaveAttribute('data-view-mode', 'list');
  });
});
