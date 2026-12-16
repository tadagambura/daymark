import { persisted, uid } from '@/kit/store';
import type { DayKey } from '@/kit/dates';
import type { Countdown, Person } from '@/domain/countdowns';

type State = {
  countdowns: Countdown[];
  people: Person[];
  remind: boolean;
  saveCountdown: (c: Omit<Countdown, 'id'>, id?: string) => string;
  removeCountdown: (id: string) => void;
  toggleTask: (id: string, taskId: string) => void;
  savePerson: (p: Omit<Person, 'id' | 'ideas' | 'bought'>, id?: string) => string;
  removePerson: (id: string) => void;
  addIdea: (id: string, text: string) => void;
  removeIdea: (id: string, ideaId: string) => void;
  toggleBought: (id: string, date: DayKey) => void;
  setRemind: (on: boolean) => void;
};

export const useDaymark = persisted<State>('daymark.data', 1, (set) => {
  const person = (id: string, change: (p: Person) => Partial<Person>) => set((s) => ({ people: s.people.map((p) => (p.id === id ? { ...p, ...change(p) } : p)) }));
  return {
    countdowns: [],
    people: [],
    remind: false,
    saveCountdown: (c, id) => {
      const key = id ?? uid('c');
      set((s) => ({ countdowns: id ? s.countdowns.map((x) => (x.id === id ? { ...c, id } : x)) : [...s.countdowns, { ...c, id: key }] }));
      return key;
    },
    removeCountdown: (id) => set((s) => ({ countdowns: s.countdowns.filter((c) => c.id !== id) })),
    toggleTask: (id, taskId) => set((s) => ({ countdowns: s.countdowns.map((c) => (c.id === id ? { ...c, tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) } : c)) })),
    savePerson: (p, id) => {
      const key = id ?? uid('p');
      if (id) person(id, () => p);
      else set((s) => ({ people: [...s.people, { ...p, id: key, ideas: [], bought: [] }] }));
      return key;
    },
    removePerson: (id) => set((s) => ({ people: s.people.filter((p) => p.id !== id) })),
    addIdea: (id, text) => person(id, (p) => ({ ideas: [...p.ideas, { id: uid('i'), text }] })),
    removeIdea: (id, ideaId) => person(id, (p) => ({ ideas: p.ideas.filter((i) => i.id !== ideaId) })),
    toggleBought: (id, date) => person(id, (p) => ({ bought: p.bought.includes(date) ? p.bought.filter((d) => d !== date) : [...p.bought, date] })),
    setRemind: (remind) => set({ remind }),
  };
});
