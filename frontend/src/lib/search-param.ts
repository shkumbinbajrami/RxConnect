/**
 * Reads a query-string value once, when a client-only workspace view first mounts.
 * Lets overview links open a list already filtered (e.g. `?status=PLANNED`) or with a panel open.
 */
export function initialParam(name: string) {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

/** Returns the initial value only if it is one of the allowed options. */
export function initialChoice<T extends string>(name: string, allowed: readonly T[]): T | '' {
  const value = initialParam(name);
  return value && (allowed as readonly string[]).includes(value) ? value as T : '';
}
