/**
 * Filters a list of country names using a case-insensitive prefix match,
 * sorted alphabetically. Returns an empty array for empty queries.
 */
export function filterCountrySuggestions(
  query: string,
  countryList: readonly string[]
): string[] {
  if (!query || query.length === 0) {
    return [];
  }

  const normalizedQuery = query.toLowerCase();
  return [...countryList]
    .sort((a, b) => a.localeCompare(b))
    .filter((country) => country.toLowerCase().startsWith(normalizedQuery));
}