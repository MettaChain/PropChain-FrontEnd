import type {
  BlockchainNetwork,
  Property,
  PropertyStatus,
  PropertyType,
  SearchFilters,
  PropertySearchResult,
  SortOption,
  AutocompleteResult,
  SavedSearch,
  NotificationFrequency,
} from '@/types/property';
import { MOCK_PROPERTIES, getUniqueLocations } from './mockData';
import { logger } from '@/utils/logger';
import {
  isBlockchainNetwork,
  isPropertyStatus,
  isPropertyType,
  isSortOption,
  isNotificationFrequency,
} from '@/types/property';
import { isRecord } from '@/utils/typeGuards';
import {
  getCachedProperty,
  setCachedProperty,
  getCachedSearchResult,
  cacheSearchResult,
} from './propertyCache';
import { isNetworkOnline } from './cacheManager';
import { generateSecureId } from '@/utils/secureId';
import { genId } from '@/utils/genId';
import { savedSearchesKey } from './storageKeys';
import { safeLocalStorage } from '@/utils/safeLocalStorage';

async function getRedisCacheService(): Promise<typeof import('./redisCache').redisCacheService | null> {
  if (typeof window !== 'undefined') {
    return null;
  }
  try {
    const mod = await import('./redisCache');
    return mod.redisCacheService;
  } catch {
    return null;
  }
}

/**
 * Property Service
 * Handles property search, filtering, and data operations
 */

class PropertyService {
  /**
   * Search properties with filters and sorting
   * Implements stale-while-revalidate caching strategy
   */
  async searchProperties(
    filters: SearchFilters,
    sortBy: SortOption = 'newest',
    page: number = 1,
    resultsPerPage: number = 12,
    options: { useCache?: boolean; strategy?: 'cache-first' | 'network-first' | 'stale-while-revalidate' } = {}
  ): Promise<PropertySearchResult> {
    const { useCache = true, strategy = 'stale-while-revalidate' } = options;
    const cacheKey = { filters, sortBy, page, resultsPerPage };

    // Try Redis cache first if enabled
    if (useCache) {
      try {
        const redisCached = await (
          await getRedisCacheService()
        )?.getPropertyListings(filters, sortBy, page);
        if (redisCached) {
          // For cache-first, return immediately
          if (strategy === 'cache-first') {
            return redisCached;
          }
          
          // For stale-while-revalidate, return cache but refresh in background
          if (strategy === 'stale-while-revalidate' && isNetworkOnline()) {
            this.fetchAndCacheSearch(filters, sortBy, page, resultsPerPage).catch((error) => {
              // Silent fail for background refresh
              logger.warn('Background refresh failed:', error);
            });
          }
          
          return redisCached;
        }
      } catch (redisError) {
        logger.warn('Redis cache error, falling back to local cache:', redisError);
      }

      // Fallback to local cache if Redis fails
      const localCached = await getCachedSearchResult(filters, sortBy);
      
      if (localCached) {
        // For cache-first, return immediately
        if (strategy === 'cache-first') {
          return localCached;
        }
        
        // For stale-while-revalidate, return cache but refresh in background
        if (strategy === 'stale-while-revalidate' && isNetworkOnline()) {
          this.fetchAndCacheSearch(filters, sortBy, page, resultsPerPage).catch((error) => {
            // Silent fail for background refresh
            logger.warn('Background refresh failed:', error);
          });
        }
        
        return localCached;
      }
    }

    // If offline and no cache, we can't fetch
    if (!isNetworkOnline() && strategy !== 'cache-first') {
      throw new Error('No network connection and no cached data available');
    }

    // Fetch from network
    return this.fetchAndCacheSearch(filters, sortBy, page, resultsPerPage);
  }

  /**
   * Fetch search results from network and cache them
   * Implements server-side pagination: only returns the requested page
   */
  private async fetchAndCacheSearch(
    filters: SearchFilters,
    sortBy: SortOption,
    page: number,
    resultsPerPage: number
  ): Promise<PropertySearchResult> {
    // Simulate API delay
    await this.delay(300);

    // Apply filters to all data (in a real DB, this would be WHERE clause)
    let results = this.applyFilters([...MOCK_PROPERTIES], filters);

    // Apply sorting (in a real DB, this would be ORDER BY)
    results = this.applySorting(results, sortBy);

    // Server-side pagination: calculate total and slice before returning
    const total = results.length;
    const totalPages = Math.ceil(total / resultsPerPage);
    
    // Validate page number
    const validPage = Math.max(1, Math.min(page, totalPages || 1));
    const startIndex = (validPage - 1) * resultsPerPage;
    const endIndex = startIndex + resultsPerPage;
    
    // Only return the requested page of data (server-side pagination)
    const paginatedResults = results.slice(startIndex, endIndex);

    const result: PropertySearchResult = {
      properties: paginatedResults,
      total,
      page: validPage,
      totalPages,
    };

    // Cache the result in both Redis and local cache
    try {
      // Cache in Redis first (primary cache)
      await (await getRedisCacheService())?.setPropertyListings(filters, sortBy, validPage, result);
      
      // Also cache in local cache as fallback
      await cacheSearchResult(filters, sortBy, result);
    } catch (error) {
      // Non-critical: log but don't fail
      logger.warn('Failed to cache search result:', error);
    }

    return result;
  }

  /**
   * Get a single property by ID
   * Implements cache-first strategy with fallback to network
   */
  async getPropertyById(
    id: string,
    options: { useCache?: boolean; strategy?: 'cache-first' | 'network-first' | 'stale-while-revalidate' } = {}
  ): Promise<Property | null> {
    const { useCache = true, strategy = 'cache-first' } = options;

    // Try Redis cache first if enabled
    if (useCache) {
      try {
        const redisCached = await (await getRedisCacheService())?.getProperty(id);
        if (redisCached) {
          // Return fresh cache immediately
          if (strategy === 'cache-first') {
            return redisCached;
          }
          
          // For stale-while-revalidate, return cache but refresh in background
          if (strategy === 'stale-while-revalidate' && isNetworkOnline()) {
            this.fetchAndCacheProperty(id).catch(() => {
              // Silent fail for background refresh
            });
          }
          
          return redisCached;
        }
      } catch (redisError) {
        logger.warn('Redis cache error, falling back to local cache:', redisError);
      }

      // Fallback to local cache if Redis fails
      const localCached = await getCachedProperty(id);
      
      if (localCached.data) {
        // Return fresh cache immediately
        if (!localCached.stale || strategy === 'cache-first') {
          return localCached.data;
        }
        
        // For stale-while-revalidate, return stale but refresh in background
        if (strategy === 'stale-while-revalidate' && isNetworkOnline()) {
          this.fetchAndCacheProperty(id).catch(() => {
            // Silent fail for background refresh
          });
        }
        
        return localCached.data;
      }
    }

    // If offline and no cache, we can't fetch
    if (!isNetworkOnline()) {
      return null;
    }

    // Fetch from network
    return this.fetchAndCacheProperty(id);
  }

  /**
   * Fetch property from network and cache it
   */
  private async fetchAndCacheProperty(id: string): Promise<Property | null> {
    await this.delay(200);
    const property = MOCK_PROPERTIES.find(p => p.id === id) || null;
    
    if (property) {
      try {
        // Cache in Redis first (primary cache)
        await (await getRedisCacheService())?.setProperty(property);
        
        // Also cache in local cache as fallback
        await setCachedProperty(property);
      } catch (error) {
        // Non-critical: log but don't fail
        logger.warn('Failed to cache property:', error);
      }
    }
    
    return property;
  }

  /**
   * Get autocomplete suggestions
   */
  async getAutocompleteSuggestions(query: string): Promise<AutocompleteResult[]> {
    if (!query || query.length < 2) return [];

    await this.delay(150);

    const results: AutocompleteResult[] = [];
    const lowerQuery = query.toLowerCase();

    // Search property names
    MOCK_PROPERTIES.forEach(property => {
      if (property.name.toLowerCase().includes(lowerQuery)) {
        results.push({
          type: 'property',
          value: property.name,
          label: property.name,
          id: property.id,
        });
      }
    });

    // Search locations
    const locations = getUniqueLocations();
    locations.forEach(location => {
      if (location.toLowerCase().includes(lowerQuery)) {
        results.push({
          type: 'location',
          value: location,
          label: location,
        });
      }
    });

    return results.slice(0, 8); // Limit to 8 suggestions
  }

  /**
   * Get saved searches for a user
   */
  async getSavedSearches(userId: string): Promise<SavedSearch[]> {
    await this.delay(200);
    
    // Get from localStorage
    const saved = safeLocalStorage.get(savedSearchesKey(userId));
    return parseSavedSearches(saved);
  }

  /**
   * Save a search for a user
   */
  async saveSearch(
    userId: string,
    name: string,
    filters: SearchFilters,
    sortBy: SortOption,
    notificationFrequency: NotificationFrequency = 'daily',
    emailNotifications: boolean = true,
    inAppNotifications: boolean = true
  ): Promise<SavedSearch> {
    await this.delay(200);

    const savedSearch: SavedSearch = {
      id: this.generateId(),
      name,
      filters,
      sortBy,
      createdAt: new Date().toISOString(),
      userId,
      notificationFrequency,
      emailNotifications,
      inAppNotifications,
      isActive: true,
    };

    const existing = await this.getSavedSearches(userId);
    const updated = [...existing, savedSearch];
    safeLocalStorage.set(savedSearchesKey(userId), JSON.stringify(updated));

    return savedSearch;
  }

  /**
   * Delete a saved search
   */
  async deleteSavedSearch(userId: string, searchId: string): Promise<void> {
    await this.delay(200);

    const existing = await this.getSavedSearches(userId);
    const updated = existing.filter(s => s.id !== searchId);
    safeLocalStorage.set(savedSearchesKey(userId), JSON.stringify(updated));
  }

  /**
   * Apply filters to properties
   */
  private applyFilters(properties: Property[], filters: SearchFilters): Property[] {
    return properties.filter(property => {
      // Query filter (search in name, description, location)
      if (filters.query) {
        const query = filters.query.toLowerCase();
        const searchableText = `
          ${property.name} 
          ${property.description} 
          ${property.location.city} 
          ${property.location.state}
          ${property.location.address}
        `.toLowerCase();
        
        if (!searchableText.includes(query)) return false;
      }

      // Price range filter
      if (property.price.total < filters.priceRange[0] || 
          property.price.total > filters.priceRange[1]) {
        return false;
      }

      // Property type filter
      if (filters.propertyTypes.length > 0 && 
          !filters.propertyTypes.includes(property.propertyType)) {
        return false;
      }

      // Blockchain filter
      if (filters.blockchains.length > 0 && 
          !filters.blockchains.includes(property.blockchain)) {
        return false;
      }

      // ROI filter
      if (property.metrics.roi < filters.roiMin || 
          property.metrics.roi > filters.roiMax) {
        return false;
      }

      // Location filter
      if (filters.location) {
        const locationQuery = filters.location.toLowerCase();
        const propertyLocation = `${property.location.city}, ${property.location.state}`.toLowerCase();
        if (!propertyLocation.includes(locationQuery)) return false;
      }

      // Bedrooms filter
      if (filters.bedrooms.length > 0 && property.details.bedrooms) {
        if (!filters.bedrooms.includes(property.details.bedrooms)) return false;
      }

      // Bathrooms filter
      if (filters.bathrooms.length > 0 && property.details.bathrooms) {
        if (!filters.bathrooms.includes(property.details.bathrooms)) return false;
      }

      // Square feet filter
      if (property.details.squareFeet < filters.squareFeetRange[0] || 
          property.details.squareFeet > filters.squareFeetRange[1]) {
        return false;
      }

      // Status filter
      if (filters.status.length > 0 && !filters.status.includes(property.status)) {
        return false;
      }

      return true;
    });
  }

  /**
   * Apply sorting to properties
   */
  private applySorting(properties: Property[], sortBy: SortOption): Property[] {
    const sorted = [...properties];

    switch (sortBy) {
      case 'price-asc':
        return sorted.sort((a, b) => a.price.total - b.price.total);
      
      case 'price-desc':
        return sorted.sort((a, b) => b.price.total - a.price.total);
      
      case 'roi-desc':
        return sorted.sort((a, b) => b.metrics.roi - a.metrics.roi);
      
      case 'roi-asc':
        return sorted.sort((a, b) => a.metrics.roi - b.metrics.roi);
      
      case 'newest':
        return sorted.sort((a, b) => 
          new Date(b.listedDate).getTime() - new Date(a.listedDate).getTime()
        );
      
      case 'oldest':
        return sorted.sort((a, b) => 
          new Date(a.listedDate).getTime() - new Date(b.listedDate).getTime()
        );
      
      case 'volume-desc':
        return sorted.sort((a, b) => 
          b.metrics.transactionVolume - a.metrics.transactionVolume
        );
      
      default:
        return sorted;
    }
  }

  /**
   * Simulate API delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return genId(`${Date.now()}`);
    return generateSecureId();
  }
}

// Export singleton instance
export const propertyService = new PropertyService();

const toNumberArray = (value: unknown): number[] =>
  Array.isArray(value) ? value.filter((item): item is number => typeof item === 'number') : [];

const toTuple = (value: unknown, fallback: [number, number]): [number, number] => {
  if (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number'
  ) {
    return [value[0], value[1]];
  }

  return fallback;
};

const isSearchFilters = (value: unknown): value is SearchFilters => {
  if (!isRecord(value)) return false;

  const propertyTypes = Array.isArray(value.propertyTypes)
    ? value.propertyTypes.filter(
        (item): item is PropertyType => typeof item === 'string' && isPropertyType(item)
      )
    : [];

  const blockchains = Array.isArray(value.blockchains)
    ? value.blockchains.filter(
        (item): item is BlockchainNetwork =>
          typeof item === 'string' && isBlockchainNetwork(item)
      )
    : [];

  const status = Array.isArray(value.status)
    ? value.status.filter(
        (item): item is PropertyStatus => typeof item === 'string' && isPropertyStatus(item)
      )
    : [];

  return (
    typeof value.query === 'string' &&
    typeof value.roiMin === 'number' &&
    typeof value.roiMax === 'number' &&
    typeof value.location === 'string' &&
    propertyTypes.length === (Array.isArray(value.propertyTypes) ? value.propertyTypes.length : 0) &&
    blockchains.length === (Array.isArray(value.blockchains) ? value.blockchains.length : 0) &&
    status.length === (Array.isArray(value.status) ? value.status.length : 0) &&
    Array.isArray(value.priceRange) &&
    Array.isArray(value.squareFeetRange) &&
    Array.isArray(value.bedrooms) &&
    Array.isArray(value.bathrooms)
  );
};

const normalizeFilters = (value: SearchFilters): SearchFilters => ({
  query: value.query,
  priceRange: toTuple(value.priceRange, [0, 10000000]),
  propertyTypes: value.propertyTypes.filter(isPropertyType),
  blockchains: value.blockchains.filter(isBlockchainNetwork),
  roiMin: value.roiMin,
  roiMax: value.roiMax,
  location: value.location,
  bedrooms: toNumberArray(value.bedrooms),
  bathrooms: toNumberArray(value.bathrooms),
  squareFeetRange: toTuple(value.squareFeetRange, [0, 50000]),
  status: value.status.filter(isPropertyStatus),
});

const toSavedSearch = (value: unknown): SavedSearch | null => {
  if (!isRecord(value) || !isSearchFilters(value.filters)) {
    return null;
  }

  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.createdAt !== 'string' ||
    typeof value.userId !== 'string' ||
    typeof value.sortBy !== 'string' ||
    !isSortOption(value.sortBy) ||
    typeof value.notificationFrequency !== 'string' ||
    !isNotificationFrequency(value.notificationFrequency) ||
    typeof value.emailNotifications !== 'boolean' ||
    typeof value.inAppNotifications !== 'boolean' ||
    typeof value.isActive !== 'boolean'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    filters: normalizeFilters(value.filters),
    sortBy: value.sortBy,
    createdAt: value.createdAt,
    userId: value.userId,
    notificationFrequency: value.notificationFrequency,
    emailNotifications: value.emailNotifications,
    inAppNotifications: value.inAppNotifications,
    isActive: value.isActive,
    lastNotified: typeof value.lastNotified === 'string' ? value.lastNotified : undefined,
  };
};

const parseSavedSearches = (raw: string | null): SavedSearch[] => {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item) => toSavedSearch(item))
      .filter((item): item is SavedSearch => item !== null);
  } catch {
    return [];
  }
};
