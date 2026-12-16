import { todayKey } from '@/kit/dates';
import { syncScheduled } from '@/kit/reminders';
import { nudges } from '@/domain/countdowns';
import { useDaymark } from './daymark';

const HOUR = 9;

/** Puts every reminder in step with what's saved. Safe to call often. */
export function syncReminders(ask = false): Promise<number> {
  const { countdowns, people, remind } = useDaymark.getState();
  const items = remind ? nudges(countdowns, people, todayKey()) : [];
  return syncScheduled(
    'daymark-',
    items.map((n) => {
      const [y, m, d] = n.day.split('-').map(Number);
      return { id: n.id, at: new Date(y, m - 1, d, HOUR), title: n.title, body: n.body };
    }),
    ask,
  );
}
