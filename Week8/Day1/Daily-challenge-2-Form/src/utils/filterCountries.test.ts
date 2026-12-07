import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCountrySuggestions } from './filterCountries';
import countries from '../countries.js';

test('returns empty array when query is empty', () => {
  assert.deepEqual(filterCountrySuggestions('', countries), []);
});

test('returns exactly 11 countries starting with "a" (case-insensitive)', () => {
  const lower = filterCountrySuggestions('a', countries);
  const upper = filterCountrySuggestions('A', countries);

  assert.equal(lower.length, 11);
  assert.deepEqual(lower, upper);
  assert.equal(lower[0], 'Afghanistan');
  assert.equal(lower[5], 'Antigua & Deps');
  assert.equal(lower[6], 'Argentina');
  assert.equal(lower[10], 'Azerbaijan');
});

test('narrows down suggestions as more letters are typed', () => {
  const results = filterCountrySuggestions('arg', countries);
  assert.deepEqual(results, ['Argentina']);
});

test('returns empty array when no countries match', () => {
  assert.deepEqual(filterCountrySuggestions('xyz', countries), []);
});

test('safely handles regex metacharacters without throwing', () => {
  assert.doesNotThrow(() => {
    const result = filterCountrySuggestions('[a.(', countries);
    assert.deepEqual(result, []);
  });
});