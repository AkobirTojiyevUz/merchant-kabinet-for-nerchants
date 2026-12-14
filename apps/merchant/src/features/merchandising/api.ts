import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';

export interface Material {
  id: 'entranceSticker' | 'cashDeskSticker' | 'termsPlate' | 'leaflet' | 'cashierGuide';
  format: 'A4' | 'A5' | 'A6';
}

export const merchandisingQueries = {
  materials: () =>
    queryOptions({
      queryKey: ['materials'],
      queryFn: () => unwrap(http.get<Material[]>('/materials')),
      staleTime: 30 * 60_000,
    }),
};

export const materialUrl = (id: string) => `/materials/${id}.pdf`;
