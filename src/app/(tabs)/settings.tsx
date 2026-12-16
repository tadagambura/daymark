import { KitSettings } from '@/kit/Settings';
import { syncScheduled } from '@/kit/reminders';

export default function Settings() {
  return <KitSettings onDataDeleted={() => void syncScheduled('daymark-', [])} />;
}
