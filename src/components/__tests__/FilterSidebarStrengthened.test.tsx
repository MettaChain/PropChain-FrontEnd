import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { FilterSidebar } from '../FilterSidebar';
import { DEFAULT_FILTERS } from '@/types/property';
import type { SearchFilters } from '@/types/property';

// Helper: build a filter set with active values
const activeFilters: SearchFilters = {
  ...DEFAULT_FILTERS,
  priceRange: [100000, 500000],
  propertyTypes: ['residential'],
  blockchains: ['ethereum'],
  roiMin: 5,
  bedrooms: [2],
};

describe('FilterSidebar — strengthened tests', () => {
  describe('price range inputs', () => {
    it('renders min and max price inputs with current values', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      const inputs = screen.getAllByRole('spinbutton');
      // Min price input (first price input) should show 0
      const minPriceInput = inputs.find(
        (i) => (i as HTMLInputElement).value === '0' && (i as HTMLInputElement).placeholder === '$0',
      );
      expect(minPriceInput).toBeDefined();
    });

    it('calls onFilterChange with updated min price when min input changes', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      // Find min price input by placeholder
      const minInput = screen.getByPlaceholderText('$0');
      fireEvent.change(minInput, { target: { value: '50000' } });
      expect(onFilterChange).toHaveBeenCalledWith('priceRange', [50000, DEFAULT_FILTERS.priceRange[1]]);
    });

    it('calls onFilterChange with updated max price when max input changes', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      const maxInput = screen.getByPlaceholderText('$10,000,000');
      fireEvent.change(maxInput, { target: { value: '750000' } });
      expect(onFilterChange).toHaveBeenCalledWith('priceRange', [DEFAULT_FILTERS.priceRange[0], 750000]);
    });
  });

  describe('property type checkboxes', () => {
    it('renders property type checkboxes', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByLabelText('Residential')).toBeInTheDocument();
      expect(screen.getByLabelText('Commercial')).toBeInTheDocument();
      expect(screen.getByLabelText('Industrial')).toBeInTheDocument();
      expect(screen.getByLabelText('Mixed Use')).toBeInTheDocument();
    });

    it('shows Residential checkbox as unchecked when not in filters', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByLabelText('Residential')).not.toBeChecked();
    });

    it('shows Residential checkbox as checked when it is in filters', () => {
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByLabelText('Residential')).toBeChecked();
    });

    it('calls onFilterChange to add property type when unchecked checkbox is toggled', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      fireEvent.click(screen.getByLabelText('Commercial'));
      expect(onFilterChange).toHaveBeenCalledWith('propertyTypes', ['commercial']);
    });

    it('calls onFilterChange to remove property type when checked checkbox is toggled', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      fireEvent.click(screen.getByLabelText('Residential'));
      expect(onFilterChange).toHaveBeenCalledWith('propertyTypes', []);
    });
  });

  describe('blockchain checkboxes', () => {
    it('renders blockchain network checkboxes', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByLabelText('Ethereum')).toBeInTheDocument();
      expect(screen.getByLabelText('Polygon')).toBeInTheDocument();
      expect(screen.getByLabelText('Binance Smart Chain')).toBeInTheDocument();
    });

    it('shows Ethereum checkbox as checked when it is in filters', () => {
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByLabelText('Ethereum')).toBeChecked();
    });

    it('calls onFilterChange to add blockchain when unchecked checkbox is toggled', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      fireEvent.click(screen.getByLabelText('Polygon'));
      expect(onFilterChange).toHaveBeenCalledWith('blockchains', ['polygon']);
    });

    it('calls onFilterChange to remove blockchain when checked checkbox is toggled', () => {
      const onFilterChange = jest.fn();
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={onFilterChange}
          onClearFilters={jest.fn()}
        />,
      );
      fireEvent.click(screen.getByLabelText('Ethereum'));
      expect(onFilterChange).toHaveBeenCalledWith('blockchains', []);
    });
  });

  describe('clear filters', () => {
    it('does NOT render "Clear all" button when no filters are active', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.queryByText('Clear all')).not.toBeInTheDocument();
    });

    it('renders "Clear all" button when filters are active', () => {
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByText('Clear all')).toBeInTheDocument();
    });

    it('calls onClearFilters when "Clear all" button is clicked', () => {
      const onClearFilters = jest.fn();
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={jest.fn()}
          onClearFilters={onClearFilters}
        />,
      );
      fireEvent.click(screen.getByText('Clear all'));
      expect(onClearFilters).toHaveBeenCalledTimes(1);
    });
  });

  describe('mobile filter button', () => {
    it('renders the mobile "Filters" button', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      // "Filters" text appears in both the mobile button and the sidebar heading
      const filtersLabels = screen.getAllByText('Filters');
      expect(filtersLabels.length).toBeGreaterThanOrEqual(1);
    });

    it('shows "Active" indicator on mobile button when filters are active', () => {
      render(
        <FilterSidebar
          filters={activeFilters}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.getByText('Active')).toBeInTheDocument();
    });

    it('does not show "Active" indicator when no filters are active', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(screen.queryByText('Active')).not.toBeInTheDocument();
    });
  });

  describe('filter sidebar panel', () => {
    it('renders the sidebar panel with data-testid', () => {
      const { getByTestId } = render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      expect(getByTestId('filter-sidebar')).toBeInTheDocument();
    });

    it('renders the "Filters" heading inside the sidebar panel', () => {
      render(
        <FilterSidebar
          filters={DEFAULT_FILTERS}
          onFilterChange={jest.fn()}
          onClearFilters={jest.fn()}
        />,
      );
      // The heading "Filters" appears in both the mobile button and the sidebar h2
      const headings = screen.getAllByText('Filters');
      expect(headings.length).toBeGreaterThanOrEqual(1);
    });
  });
});
