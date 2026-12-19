import { Avatar, Banner } from '@vkontakte/vkui';
import { Fuel } from 'lucide-react';
import { haptic } from '@/shared/utils/haptic.util';

export const FuelWidget = ({ onClick }: { onClick: () => void }) => (
  <Banner
    mode="tint"
    before={
      <Avatar size={40} style={{ background: 'var(--vkui--color_background_accent)' }}>
        <Fuel size={20} color="var(--vkui--color_background_contrast)" />
      </Avatar>
    }
    title="Топливо"
    subtitle="Цены на АЗС и уведомления об изменениях"
    after="chevron"
    onClick={() => {
      haptic.impact('light');
      onClick();
    }}
  />
);
