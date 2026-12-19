import React from 'react';
import { render, screen } from '@testing-library/react';
import MapCanvas, { type MapProperty } from '@/components/property/MapCanvas';

jest.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ title, children }: { title: string; children?: React.ReactNode }) => (
    <div data-testid="map-marker" title={title}>
      {children}
    </div>
  ),
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock('react-leaflet-cluster', () => {
  const ReactActual = require('react');
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement('div', { 'data-testid': 'marker-cluster' }, children),
  };
});

const properties: MapProperty[] = [
  { id: 'p1', lat: 40.7128, lng: -74.006, price: 500000, address: '1 Wall St, New York' },
  { id: 'p2', lat: 40.758, lng: -73.9855, price: 750000, address: '5 Times Sq, New York' },
];

describe('MapCanvas', () => {
  it('exposes the map as a labelled region with instructions', () => {
    render(<MapCanvas properties={properties} />);

    const region = screen.getByRole('region', { name: 'Property map' });
    expect(region).toHaveAccessibleDescription(
      'Use the arrow keys to pan the map, plus and minus to zoom, and Tab to move between property markers.',
    );
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
    expect(screen.getByTestId('tile-layer')).toBeInTheDocument();
  });

  it('renders one marker per property with title and popup content', () => {
    render(<MapCanvas properties={properties} />);

    const markers = screen.getAllByTestId('map-marker');
    expect(markers).toHaveLength(2);
    expect(markers[0]).toHaveAttribute('title', '1 Wall St, New York — $500,000');
    expect(screen.getByText('$500,000')).toBeInTheDocument();
    expect(screen.getByText('1 Wall St, New York')).toBeInTheDocument();
    expect(screen.getByText('$750,000')).toBeInTheDocument();
  });

  it('shows an empty state notice when there are no properties', () => {
    render(<MapCanvas properties={[]} />);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('No properties to show on the map');
    expect(screen.queryByTestId('map-marker')).not.toBeInTheDocument();
  });
});
