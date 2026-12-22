import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { SearchHistoryDropdown } from '@/components/search/SearchHistoryDropdown';

type HistoryItem = {
  id: string;
  query: string;
  timestamp: string;
  type: 'location' | 'property_type' | 'price_range' | 'general';
};

const mockRemoveFromHistory = jest.fn();
const mockClearHistory = jest.fn();
const mockState: { history: HistoryItem[] } = { history: [] };

jest.mock('@/hooks/useSearchHistory', () => ({
  useSearchHistory: () => ({
    searchHistory: mockState.history,
    removeFromHistory: mockRemoveFromHistory,
    clearHistory: mockClearHistory,
    getRecentSearches: (limit = 5) => mockState.history.slice(0, limit),
    formatTimestamp: () => 'Just now',
  }),
}));

const history: HistoryItem[] = [
  { id: 'h1', query: 'Miami condos', timestamp: '2024-01-01T00:00:00.000Z', type: 'location' },
  { id: 'h2', query: 'Brooklyn townhouses', timestamp: '2024-01-01T00:00:00.000Z', type: 'location' },
];

function renderDropdown(overrides: Record<string, unknown> = {}) {
  const onClose = jest.fn();
  const onSelect = jest.fn();
  const props = {
    isOpen: true,
    onClose,
    onSelect,
    searchTerm: '',
    ...overrides,
  };
  const utils = render(<SearchHistoryDropdown {...props} />);
  return { ...utils, onClose, onSelect, props };
}

describe('SearchHistoryDropdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.history = history;
  });

  it('renders nothing when closed', () => {
    const { container } = renderDropdown({ isOpen: false });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders recent searches and trending searches', () => {
    renderDropdown();

    expect(screen.getByText('Recent Searches')).toBeInTheDocument();
    expect(screen.getByText('Miami condos')).toBeInTheDocument();
    expect(screen.getByText('Brooklyn townhouses')).toBeInTheDocument();
    expect(screen.getByText('Trending Searches')).toBeInTheDocument();
    expect(screen.getByText('Miami beachfront')).toBeInTheDocument();
  });

  it('filters trending searches by the current term, ignoring case', () => {
    const { rerender } = renderDropdown({ searchTerm: 'MIAMI' });

    expect(screen.getByText('Miami beachfront')).toBeInTheDocument();
    expect(screen.queryByText('Chicago downtown')).not.toBeInTheDocument();

    rerender(
      <SearchHistoryDropdown
        isOpen
        onClose={jest.fn()}
        onSelect={jest.fn()}
        searchTerm="chicago"
      />,
    );

    expect(screen.getByText('Chicago downtown')).toBeInTheDocument();
    expect(screen.queryByText('Miami beachfront')).not.toBeInTheDocument();
  });

  it('shows the no-match message when no trending search matches', () => {
    renderDropdown({ searchTerm: 'xyz' });

    expect(screen.getByText('No trending searches match your query')).toBeInTheDocument();
  });

  it('shows the full empty state when there is no history and no match', () => {
    mockState.history = [];
    renderDropdown({ searchTerm: 'xyz' });

    expect(screen.getByText('No recent or trending searches')).toBeInTheDocument();
    expect(screen.getByText('Start searching to see your history here')).toBeInTheDocument();
  });

  it('selects a recent search and closes the dropdown', () => {
    const { onSelect, onClose } = renderDropdown();

    fireEvent.click(screen.getByText('Miami condos'));

    expect(onSelect).toHaveBeenCalledWith('Miami condos');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('selects a trending search and closes the dropdown', () => {
    const { onSelect, onClose } = renderDropdown();

    fireEvent.click(screen.getByText('Austin luxury homes'));

    expect(onSelect).toHaveBeenCalledWith('Austin luxury homes');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('removes a single history item without selecting it', () => {
    const { onSelect } = renderDropdown();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Miami condos from history' }));

    expect(mockRemoveFromHistory).toHaveBeenCalledWith('h1');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('clears all history and closes on Escape', () => {
    const { onClose } = renderDropdown();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search history' }));
    expect(mockClearHistory).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByText('Recent Searches'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
