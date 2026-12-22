'use client';

import React, { useCallback, useMemo, useState, useRef, useEffect, useId } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { usePropertyAutocompleteQuery } from '@/hooks/usePropertySearchQuery';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import { SearchHistoryDropdown } from './search/SearchHistoryDropdown';
import type { AutocompleteResult } from '@/types/property';
import { logger } from '@/utils/logger';
import { ErrorBoundary } from './ui/SimpleErrorBoundary';
import { SearchEmptyState } from '@/components/ui/EmptyState';

const EMPTY_SUGGESTIONS: AutocompleteResult[] = [];

interface PropertySearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const PropertySearchInner = ({
  value,
  onChange,
  placeholder = 'Search properties, locations...',
}: PropertySearchProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const { saveToHistory } = useSearchHistory();

  const debouncedValue = useDebounce(value, 300);

  // Use React Query for autocomplete suggestions
  const { data: suggestions = EMPTY_SUGGESTIONS, isLoading } = usePropertyAutocompleteQuery(debouncedValue);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    setSelectedIndex(-1);
    if (e.target.value.length > 2) {
      setShowHistory(false);
    }
  }, [onChange]);

  const handleSuggestionClick = useCallback((suggestion: AutocompleteResult) => {
    onChange(suggestion.value);
    setIsFocused(false);
    saveToHistory(suggestion.value, suggestion.type === 'property' ? 'property_type' : 'location');
  }, [onChange, saveToHistory]);

  const handleSearchSelect = useCallback((query: string) => {
    onChange(query);
    setIsFocused(false);
    setShowHistory(false);
    saveToHistory(query);
  }, [onChange, saveToHistory]);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    if (value.length <= 2) {
      setShowHistory(true);
    }
  }, [value]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestions.length) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev: number) => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev: number) => (prev > 0 ? prev - 1 : -1));
        break;
      
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
          handleSuggestionClick(suggestions[selectedIndex]);
        }
        break;
      
      case 'Escape':
        setIsFocused(false);
        break;
    }
  }, [suggestions, selectedIndex, handleSuggestionClick]);

  const handleClear = useCallback(() => {
    onChange('');
    inputRef.current?.focus();
  }, [onChange]);

  const showDropdown = useMemo(
    () =>
      isFocused &&
      (suggestions.length > 0 ||
        isLoading ||
        showHistory ||
        debouncedValue.trim().length >= 2),
    [isFocused, suggestions.length, isLoading, showHistory, debouncedValue]
  );
  const activeOptionId = useMemo(
    () => (selectedIndex >= 0 ? `${listboxId}-option-${selectedIndex}` : undefined),
    [listboxId, selectedIndex]
  );
  // Keep the input and suggestion list in sync for assistive technologies.

  return (
    <div className="relative w-full">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <svg
            className="w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={showDropdown ? listboxId : undefined}
          aria-expanded={showDropdown}
          aria-activedescendant={activeOptionId}
          aria-haspopup="listbox"
          data-tour="browse-properties"
          className="w-full pl-12 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
        />

        {value && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          id={listboxId}
          role="listbox"
          className="absolute z-50 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl max-h-96 overflow-y-auto"
        >
          {showHistory && !isLoading && suggestions.length === 0 ? (
            <SearchHistoryDropdown
              isOpen={showHistory}
              onClose={() => setShowHistory(false)}
              onSelect={handleSearchSelect}
              searchTerm={value}
            />
          ) : isLoading ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              <div className="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="ml-2">Searching...</span>
            </div>
          ) : suggestions.length === 0 && debouncedValue.trim().length >= 2 ? (
            <SearchEmptyState query={debouncedValue.trim()} />
          ) : (
            <div className="py-2">
              {suggestions.map((suggestion, index) => (
                <button
                  key={`${suggestion.type}-${suggestion.value}-${index}`}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={index === selectedIndex}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    index === selectedIndex ? 'bg-gray-100 dark:bg-gray-700' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      {suggestion.type === 'property' ? (
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {suggestion.label}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {suggestion.type === 'property' ? 'Property' : 'Location'}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Public entry point for the property search box.
 *
 * The search input and its autocomplete dropdown render behind an error
 * boundary so a failure while querying or rendering suggestions falls back to
 * a retryable panel instead of blanking the surrounding search page.
 */
export const PropertySearch = (props: PropertySearchProps) => (
  <ErrorBoundary>
    <PropertySearchInner {...props} />
  </ErrorBoundary>
);
