import React from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  QUERY_DEBOUNCE_MS,
  SearchFilterForm,
} from '@/components/forms/SearchFilterForm';
import i18n from '@/lib/i18n';
import { DEFAULT_FILTERS, type SearchFilters } from '@/types/property';

function renderFilters(filters: SearchFilters = DEFAULT_FILTERS) {
  const onApplyFilters = jest.fn();
  const onClearFilters = jest.fn();
  const utils = render(
    <SearchFilterForm
      filters={filters}
      onApplyFilters={onApplyFilters}
      onClearFilters={onClearFilters}
    />,
  );
  return { ...utils, onApplyFilters, onClearFilters };
}

const lastEmitted = (spy: jest.Mock) => spy.mock.calls.at(-1)?.[0] as SearchFilters;

describe('search filters and query sync', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await i18n.changeLanguage('en');
  });

  it('reflects incoming filters and syncs when the filters prop changes', () => {
    const { rerender, onApplyFilters, onClearFilters } = renderFilters();

    expect(screen.getByLabelText('Search query')).toHaveValue('');

    rerender(
      <SearchFilterForm
        filters={{
          ...DEFAULT_FILTERS,
          query: 'loft',
          blockchains: ['polygon'],
          status: ['sold'],
        }}
        onApplyFilters={onApplyFilters}
        onClearFilters={onClearFilters}
      />,
    );

    expect(screen.getByLabelText('Search query')).toHaveValue('loft');
    expect(screen.getByRole('checkbox', { name: 'Polygon' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Ethereum' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Sold' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Active' })).not.toBeChecked();
  });

  it('emits changed filters when options are toggled', async () => {
    const user = userEvent.setup();
    const { onApplyFilters } = renderFilters();
    await waitFor(() => expect(onApplyFilters).toHaveBeenCalled());

    await user.click(screen.getByRole('checkbox', { name: 'Commercial' }));
    expect(lastEmitted(onApplyFilters).propertyTypes).toEqual(['commercial']);

    await user.click(screen.getByRole('checkbox', { name: 'Commercial' }));
    expect(lastEmitted(onApplyFilters).propertyTypes).toEqual([]);
  });

  it('emits the updated query only after the debounce delay', async () => {
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      const { onApplyFilters } = renderFilters();
      onApplyFilters.mockClear();

      await user.type(screen.getByLabelText('Search query'), 'villa');
      expect(onApplyFilters).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(QUERY_DEBOUNCE_MS);
      });

      expect(onApplyFilters).toHaveBeenCalledTimes(1);
      expect(lastEmitted(onApplyFilters).query).toBe('villa');
    } finally {
      jest.useRealTimers();
    }
  });

  it('clears active filters and notifies the parent', async () => {
    const user = userEvent.setup();
    const filters: SearchFilters = { ...DEFAULT_FILTERS, bedrooms: [2], query: 'villa' };
    const { onClearFilters, onApplyFilters } = renderFilters(filters);
    await waitFor(() => expect(onApplyFilters).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(onClearFilters).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Search query')).toHaveValue('');
    expect(
      within(screen.getByRole('group', { name: 'Bedrooms' })).getByRole('checkbox', { name: '2+' }),
    ).not.toBeChecked();
    expect(onApplyFilters).toHaveBeenCalled();
  });
});
