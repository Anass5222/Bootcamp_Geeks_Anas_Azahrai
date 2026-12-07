import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_ROUTES,
  createInitialErrorState,
  ERROR_FALLBACK_HEADING,
  transitionToErrorState,
} from './errorBoundaryState';

test('initial ErrorBoundary state has hasError set to false', () => {
  assert.deepEqual(createInitialErrorState(), { hasError: false });
});

test('error transition sets hasError to true', () => {
  assert.deepEqual(transitionToErrorState(), { hasError: true });
});

test('fallback heading matches expected error message', () => {
  assert.equal(ERROR_FALLBACK_HEADING, 'An error has occured.');
});

test('app routes cover /, /profile, and /shop with unique boundary keys', () => {
  assert.deepEqual(
    APP_ROUTES.map((route) => route.path),
    ['/', '/profile', '/shop'],
  );
  const keys = new Set(APP_ROUTES.map((route) => route.boundaryKey));
  assert.equal(keys.size, APP_ROUTES.length);
});