import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/api.client';
import type { FuelPrices } from '../model/fuel.types';

export function useGetFuelPrices(chatId?: number) {
  return useQuery<FuelPrices, Error>({
    queryKey: ['fuel-prices', chatId],
    queryFn: async () => {
      const response = await apiClient.get<FuelPrices>('/fuel/prices', {
        params: chatId ? { chatId } : {},
      });
      return response.data;
    },
    // 404 («цены ещё не собраны») — штатное состояние, ретраи не нужны
    retry: false,
    staleTime: 60_000,
    enabled: chatId !== undefined,
  });
}
