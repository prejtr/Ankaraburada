import { QueryClient } from '@tanstack/react-query';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        retry: (failureCount, error) => !(error instanceof ConfigError) && failureCount < 2,
        refetchOnWindowFocus: false,
      },
    },
  });
}

/** Sunucu adresi/anahtarı tanımlı değil. */
export class ConfigError extends Error {
  constructor() {
    super('BACKEND_NOT_CONFIGURED');
    this.name = 'ConfigError';
  }
}
