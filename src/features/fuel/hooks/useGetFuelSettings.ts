import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/api.client';
import type { FuelSettings } from '../model/fuel.types';

export function useGetFuelSettings(chatId?: number) {
  return useQuery<FuelSettings, Error>({
    queryKey: ['fuel-settings', chatId],
    queryFn: async () => {
      const response = await apiClient.get<FuelSettings>(`/fuel/settings/${chatId}`);
      return response.data;
    },
    enabled: chatId !== undefined,
  });
}
