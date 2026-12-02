export const env = {
  apiUrl: import.meta.env.VITE_API_URL || '/api/v1',
  useMocks: import.meta.env.VITE_API_MOCK === 'true',
} as const;
