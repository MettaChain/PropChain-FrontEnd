import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PropertySearch } from '@/components/PropertySearch';

jest.mock('@/hooks/useDebounce', () => ({
  useDebounce: (value: string) => value,
}));

jest.mock('@/hooks/usePropertySearchQuery', () => ({
  usePropertyAutocompleteQuery: jest.fn(),
}));

jest.mock('@/hooks/useSearchHistory', () => ({
  useSearchHistory: () => ({
    saveToHistory: jest.fn(),
  }),
}));

jest.mock('@/components/search/SearchHistoryDropdown', () => ({
  SearchHistoryDropdown: ({ onSelect }: { onSelect: (query: string) => void }) => (
    <div data-testid="history-dropdown">
      <button type="button" onClick={() => onSelect('Saved query')}>
        Saved query
      </button>
    </div>
  ),
}));

const { usePropertyAutocompleteQuery } = require('@/hooks/usePropertySearchQuery') as {
  usePropertyAutocompleteQuery: jest.Mock;
};

describe('PropertySearch query sync and empty results', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePropertyAutocompleteQuery.mockReturnValue({ data: [], isLoading: false });
  });

  it('renders the controlled query value and emits changes when typing', () => {
    const onChange = jest.fn();
    render(<PropertySearch value="miami" onChange={onChange} />);

    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('miami');

    fireEvent.change(input, { target: { value: 'miami beach' } });
    expect(onChange).toHaveBeenCalledWith('miami beach');
  });

  it('clears the query through the clear button', () => {
    const onChange = jest.fn();
    render(<PropertySearch value="miami" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button'));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('shows the no-results state when no suggestions match the query', () => {
    render(<PropertySearch value="zzz" onChange={jest.fn()} />);

    fireEvent.focus(screen.getByRole('combobox'));

    expect(screen.getByText('No results found')).toBeInTheDocument();
    expect(
      screen.getByText('No results for "zzz". Try a different search term.'),
    ).toBeInTheDocument();
  });

  it('shows suggestions and syncs the selected value', () => {
    usePropertyAutocompleteQuery.mockReturnValue({
      data: [
        { type: 'property', label: 'Sunset Villa', value: 'Sunset Villa' },
        { type: 'location', label: 'Miami, FL', value: 'Miami' },
      ],
      isLoading: false,
    });
    const onChange = jest.fn();
    render(<PropertySearch value="Sun" onChange={onChange} />);

    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.getByRole('option', { name: /Sunset Villa/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: /Miami, FL/ }));
    expect(onChange).toHaveBeenCalledWith('Miami');
  });

  it('shows the history dropdown when focused with a short query and selects an entry', () => {
    const onChange = jest.fn();
    render(<PropertySearch value="" onChange={onChange} />);

    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.getByTestId('history-dropdown')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Saved query'));
    expect(onChange).toHaveBeenCalledWith('Saved query');
  });

  it('shows a loading state while suggestions are fetching', () => {
    usePropertyAutocompleteQuery.mockReturnValue({ data: [], isLoading: true });
    render(<PropertySearch value="mi" onChange={jest.fn()} />);

    fireEvent.focus(screen.getByRole('combobox'));
    expect(screen.getByText('Searching...')).toBeInTheDocument();
  });
});
