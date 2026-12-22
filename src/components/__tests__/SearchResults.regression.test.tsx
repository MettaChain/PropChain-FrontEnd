import React from 'react';
import { render, screen } from '@testing-library/react';
import { SearchResults } from '../SearchResults';
import type { Property, SearchFilters, SortOption } from '@/types/property';

jest.mock('../PropertyCard', () => ({
  PropertyCard: ({ property }: { property: Property }) => (
    <div data-testid="property-card">{property.name}</div>
  ),
}));

jest.mock('../SaveSearchButton', () => ({
  SaveSearchButton: () => <div data-testid="save-search-button" />,
}));

jest.mock('../ComparisonBar', () => ({
  ComparisonBar: () => <div data-testid="comparison-bar" />,
}));

jest.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: () => ({
    getVirtualItems: () => [],
    getTotalSize: () => 0,
    measureElement: jest.fn(),
  }),
}));

const filters: SearchFilters = {
  query: '',
  location: '',
  propertyTypes: [],
  priceRange: [0, 10000000],
};

const baseProps = {
  properties: [] as Property[],
  totalResults: 0,
  isLoading: false,
  error: null as string | null,
  viewMode: 'grid' as const,
  sortBy: 'newest' as SortOption,
  page: 1,
  totalPages: 1,
  filters,
  onViewModeChange: jest.fn(),
  onSortChange: jest.fn(),
  onPageChange: jest.fn(),
};

describe('SearchResults regression: loading, empty and error UI states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the loading state while a search is in progress', () => {
    render(<SearchResults {...baseProps} isLoading={true} />);

    expect(screen.getByRole('heading', { name: 'Searching...' })).toBeInTheDocument();
    expect(screen.queryByText('No properties found')).not.toBeInTheDocument();
    expect(screen.queryByTestId('property-card')).not.toBeInTheDocument();
  });

  it('shows the empty state when no properties match the search', () => {
    render(<SearchResults {...baseProps} />);

    expect(screen.getByRole('heading', { name: '0 Properties Found' })).toBeInTheDocument();
    expect(screen.getByText('No properties found')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Try adjusting your filters or search criteria to find more properties.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByTestId('property-card')).not.toBeInTheDocument();
  });

  it('shows the error state and hides the empty state when a search fails', () => {
    render(<SearchResults {...baseProps} error="Failed to load properties" />);

    expect(
      screen.getByRole('heading', { name: 'Oops! Something went wrong' })
    ).toBeInTheDocument();
    expect(screen.getByText('Failed to load properties')).toBeInTheDocument();
    expect(screen.queryByText('No properties found')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Searching...' })).not.toBeInTheDocument();
  });
});
