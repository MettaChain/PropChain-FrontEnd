import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PropertyCard } from '@/components/PropertyCard';
import type { Property } from '@/types/property';

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => {
    return <img {...props} />;
  },
}));

jest.mock('@/components/property/ShareButton', () => ({
  ShareButton: () => <button type="button">Share</button>,
}));

jest.mock('@/components/property/CurrencyToggle', () => ({
  CurrencyToggle: ({ ethAmount }: { ethAmount: number }) => <span>{ethAmount} ETH</span>,
}));

jest.mock('@/store/cartStore', () => {
  const addItem = jest.fn();
  return {
    useCartStore: () => ({ addItem }),
    __addItem: addItem,
  };
});

jest.mock('@/store/compareStore', () => {
  const state = {
    selectedIds: [] as string[],
    toggleProperty: jest.fn(),
  };
  return {
    MAX_COMPARE: 3,
    useCompareStore: (selector?: (s: typeof state) => unknown) =>
      typeof selector === 'function' ? selector(state) : state,
    __compareState: state,
  };
});

jest.mock('@/store/favoritesStore', () => {
  const addFavorite = jest.fn();
  const removeFavorite = jest.fn();
  const isFavorite = jest.fn().mockReturnValue(false);
  return {
    useFavoritesStore: () => ({ addFavorite, removeFavorite, isFavorite }),
    __addFavorite: addFavorite,
    __removeFavorite: removeFavorite,
    __isFavorite: isFavorite,
  };
});

const cartMocks = require('@/store/cartStore') as { __addItem: jest.Mock };
const compareMocks = require('@/store/compareStore') as {
  __compareState: { selectedIds: string[]; toggleProperty: jest.Mock };
};
const favoriteMocks = require('@/store/favoritesStore') as {
  __addFavorite: jest.Mock;
  __removeFavorite: jest.Mock;
  __isFavorite: jest.Mock;
};

const baseProperty: Property = {
  id: 'prop-1',
  name: 'Sunset Villa',
  description: 'A spacious villa with panoramic views',
  location: {
    address: '123 Main St',
    city: 'Los Angeles',
    state: 'California',
    country: 'USA',
    zipCode: '90001',
    coordinates: { lat: 34.05, lng: -118.25 },
  },
  price: { total: 500, perToken: 50, currency: 'ETH' },
  propertyType: 'residential',
  blockchain: 'ethereum',
  tokenInfo: {
    totalSupply: 1000,
    available: 500,
    sold: 500,
    contractAddress: '0xabc',
    tokenSymbol: 'PROP',
  },
  metrics: { roi: 8.5, annualReturn: 42500, transactionVolume: 1000000, appreciationRate: 5.2 },
  details: { bedrooms: 4, bathrooms: 3, squareFeet: 2500, yearBuilt: 2020, amenities: ['pool'] },
  images: ['https://example.com/image1.jpg'],
  listedDate: '2024-01-01',
  status: 'active',
  featured: true,
  verified: true,
};

describe('PropertyCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    compareMocks.__compareState.selectedIds = [];
    compareMocks.__compareState.toggleProperty.mockClear();
    favoriteMocks.__isFavorite.mockReturnValue(false);
  });

  it('renders property details, badges, and links in grid view', () => {
    render(<PropertyCard property={baseProperty} />);

    expect(screen.getByRole('link', { name: 'Sunset Villa' })).toHaveAttribute(
      'href',
      '/properties/prop-1',
    );
    expect(screen.getByRole('link', { name: 'View details for Sunset Villa' })).toHaveAttribute(
      'href',
      '/properties/prop-1',
    );
    expect(screen.getByLabelText('Location: Los Angeles, California')).toBeInTheDocument();
    expect(screen.getByLabelText('Featured property')).toBeInTheDocument();
    expect(screen.getByLabelText('Verified property')).toBeInTheDocument();
    expect(screen.getByLabelText(/Return on investment: 8\.5%/)).toBeInTheDocument();
    expect(screen.getByLabelText('Blockchain: Ethereum')).toBeInTheDocument();
    expect(screen.getByText('4 bed')).toBeInTheDocument();
    expect(screen.getByText('3 bath')).toBeInTheDocument();
    expect(screen.getByText('2,500 sqft')).toBeInTheDocument();
    // Description is only shown in list view.
    expect(screen.queryByText(baseProperty.description)).not.toBeInTheDocument();
  });

  it('renders a list layout with the description when viewMode is list', () => {
    render(<PropertyCard property={baseProperty} viewMode="list" />);

    expect(screen.getByText(baseProperty.description)).toBeInTheDocument();
    expect(screen.getByRole('article').className).toMatch(/flex-row/);
  });

  it('shows a placeholder when the property has no image', () => {
    render(<PropertyCard property={{ ...baseProperty, images: [] }} />);

    const media = screen.getByTestId('property-card-media');
    expect(media).toHaveAttribute('data-status', 'placeholder');
    expect(screen.getByRole('img', { name: /Sunset Villa/ })).toBeInTheDocument();
  });

  it('adds and removes favorites through the favorite store', () => {
    const { rerender } = render(<PropertyCard property={baseProperty} />);

    const addButton = screen.getByRole('button', {
      name: 'Add Sunset Villa to favorites',
    });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(addButton);
    expect(favoriteMocks.__addFavorite).toHaveBeenCalledWith(baseProperty);

    favoriteMocks.__isFavorite.mockReturnValue(true);
    rerender(<PropertyCard property={{ ...baseProperty }} />);

    const removeButton = screen.getByRole('button', {
      name: 'Remove Sunset Villa from favorites',
    });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(removeButton);
    expect(favoriteMocks.__removeFavorite).toHaveBeenCalledWith('prop-1');
  });

  it('toggles comparison and reflects the selected state', () => {
    const { rerender } = render(<PropertyCard property={baseProperty} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Add to comparison list' });
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(compareMocks.__compareState.toggleProperty).toHaveBeenCalledWith(baseProperty);

    compareMocks.__compareState.selectedIds = ['prop-1'];
    rerender(<PropertyCard property={{ ...baseProperty }} />);

    expect(
      screen.getByRole('checkbox', { name: 'Remove from comparison list' }),
    ).toBeChecked();
    expect(screen.getByText('Selected')).toBeInTheDocument();
  });

  it('announces and blocks the compare action when the limit is reached', () => {
    compareMocks.__compareState.selectedIds = ['other-1', 'other-2', 'other-3'];
    render(<PropertyCard property={baseProperty} />);

    const checkbox = screen.getByRole('checkbox', {
      name: /compare limit reached/i,
    });
    expect(checkbox).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(/Compare limit reached\. Only 3 properties/)).toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(compareMocks.__compareState.toggleProperty).not.toHaveBeenCalled();
  });

  it('adds the property to the cart and disables the action when sold out', () => {
    const { rerender } = render(<PropertyCard property={baseProperty} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Sunset Villa to cart' }));
    expect(cartMocks.__addItem).toHaveBeenCalledWith(baseProperty, 1);

    rerender(
      <PropertyCard
        property={{
          ...baseProperty,
          tokenInfo: { ...baseProperty.tokenInfo, available: 0 },
        }}
      />,
    );

    expect(screen.getByRole('button', { name: 'No tokens available' })).toBeDisabled();
  });
});
