export interface ErrorBoundaryState {
  hasError: boolean;
}

export interface RouteConfig {
  path: string;
  label: string;
  end?: boolean;
  boundaryKey: string;
}

export const APP_ROUTES: RouteConfig[] = [
  { path: '/', label: 'Home', end: true, boundaryKey: 'home' },
  { path: '/profile', label: 'Profile', boundaryKey: 'profile' },
  { path: '/shop', label: 'Shop', boundaryKey: 'shop' },
];

export const ERROR_FALLBACK_HEADING = 'An error has occured.';

export function createInitialErrorState(): ErrorBoundaryState {
  return { hasError: false };
}

export function transitionToErrorState(): ErrorBoundaryState {
  return { hasError: true };
}