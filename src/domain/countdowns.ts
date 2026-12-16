// Countdowns, repeating dates and birthdays. Everything here is plain date maths on local days.
import { addDays, addMonths, diffDays, formatDay, isDayKey, type DayKey } from '@/kit/dates';
import type { Pence } from '@/kit/money';

export type Repeat = 'none' | 'weekly' | 'fortnightly' | 'monthly' | 'yearly';
export const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'none', label: 'Once' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'fortnightly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];
export type Task = { id: string; text: string; done: boolean };
export type Countdown = { id: string; name: string; emoji: string; date: DayKey; repeat: Repeat; created: DayKey; tasks: Task[] };

export type OccasionKind = 'birthday' | 'anniversary';
/** `year` is only there if they told us, and is only used to say how old or how many years. */
export type Occasion = { kind: OccasionKind; month: number; day: number; year: number | null };
export type Idea = { id: string; text: string };
export type Person = { id: string; name: string; emoji: string; occasions: Occasion[]; ideas: Idea[]; budget: Pence | null; bought: DayKey[] };

export const FREE_COUNTDOWNS = 3;
export const FREE_PEOPLE = 5;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const key = (y: number, m: number, d: number): DayKey => `${y}-${pad(m)}-${pad(d)}`;

/** Reads UK dates: 25/12/2026, 25-12-26, 25 Dec 2026, 25 December. The year can be left out. */
export function parseDate(text: string): { day: number; month: number; year: number | null } | null {
  const t = text.trim().toLowerCase().replace(/(\d)(st|nd|rd|th)\b/, '$1');
  const m = t.match(/^(\d{1,2})[\s/.-]+(\d{1,2}|[a-z]{3,9})\.?(?:[\s/.,-]+(\d{4}|\d{2}))?$/);
  if (!m) return null;
  const word = /^[a-z]/.test(m[2]);
  const month = word ? MONTHS.indexOf(m[2].slice(0, 3)) + 1 : Number(m[2]);
  const day = Number(m[1]);
  const year = !m[3] ? null : m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  if (year != null && (year < 1900 || year > 2199)) return null;
  // 2024 is a leap year, so 29 Feb is fine when no year is given.
  return isDayKey(key(year ?? 2024, month, day)) ? { day, month, year } : null;
}

/** A full date; with no year it means the next time that date comes round. */
export function toDay(text: string, today: DayKey): DayKey | null {
  const p = parseDate(text);
  if (!p) return null;
  return p.year ? key(p.year, p.month, p.day) : nextYearly(p.month, p.day, today);
}

export const showDate = (k: DayKey): string => k.split('-').reverse().join('/');

/** 29 February falls on the 28th in other years. */
export function nextYearly(month: number, day: number, today: DayKey): DayKey {
  const on = (y: number) => {
    const k = key(y, month, day);
    return isDayKey(k) ? k : key(y, month, 28);
  };
  const y = Number(today.slice(0, 4));
  return diffDays(today, on(y)) >= 0 ? on(y) : on(y + 1);
}

/** The date being counted to: the next one for repeating dates, or the date itself. */
export function target(c: Pick<Countdown, 'date' | 'repeat'>, today: DayKey): DayKey {
  const behind = diffDays(c.date, today);
  if (c.repeat === 'none' || behind <= 0) return c.date;
  if (c.repeat === 'yearly') return nextYearly(Number(c.date.slice(5, 7)), Number(c.date.slice(8)), today);
  if (c.repeat === 'monthly') {
    const months = (Number(today.slice(0, 4)) - Number(c.date.slice(0, 4))) * 12 + Number(today.slice(5, 7)) - Number(c.date.slice(5, 7));
    const k = addMonths(c.date, months);
    return diffDays(today, k) >= 0 ? k : addMonths(c.date, months + 1);
  }
  const step = c.repeat === 'weekly' ? 7 : 14;
  return addDays(c.date, Math.ceil(behind / step) * step);
}

export type Reading = { days: number; date: DayKey; mode: 'until' | 'today' | 'since'; progress: number | null };

export function read(c: Countdown, today: DayKey): Reading {
  const date = target(c, today);
  const n = diffDays(today, date);
  const whole = diffDays(c.created, date);
  return {
    days: Math.abs(n),
    date,
    mode: n === 0 ? 'today' : n > 0 ? 'until' : 'since',
    progress: c.repeat === 'none' && n >= 0 && whole > 0 ? Math.min(1, Math.max(0, (whole - n) / whole)) : null,
  };
}

export function unitFor(r: Reading): string {
  return r.mode === 'today' ? 'Today!' : `${r.days === 1 ? 'day' : 'days'} ${r.mode === 'until' ? 'to go' : 'since'}`;
}

export function shareLine(c: Countdown, today: DayKey): string {
  const r = read(c, today);
  if (r.mode === 'today') return `${c.emoji} ${c.name} is today!`;
  const days = `${r.days} ${r.days === 1 ? 'day' : 'days'}`;
  return r.mode === 'until' ? `${c.emoji} ${days} until ${c.name}` : `${c.emoji} ${days} since ${c.name}`;
}

/** Today, then soonest first, then the "days since" ones, newest first. */
export function sortCountdowns(list: Countdown[], today: DayKey): Countdown[] {
  return [...list].sort((a, b) => {
    const [x, y] = [read(a, today), read(b, today)];
    if ((x.mode === 'since') !== (y.mode === 'since')) return x.mode === 'since' ? 1 : -1;
    return x.days - y.days;
  });
}

export type Upcoming = { person: Person; kind: OccasionKind; date: DayKey; days: number; turning: number | null; bought: boolean };

export function upcoming(people: Person[], today: DayKey): Upcoming[] {
  return people
    .flatMap((person) =>
      person.occasions.map((o) => {
        const date = nextYearly(o.month, o.day, today);
        const years = o.year ? Number(date.slice(0, 4)) - o.year : null;
        return { person, kind: o.kind, date, days: diffDays(today, date), turning: years && years > 0 ? years : null, bought: person.bought.includes(date) };
      }),
    )
    .sort((a, b) => a.days - b.days || a.person.name.localeCompare(b.person.name));
}

export function occasionLine(u: Upcoming): string {
  const what = u.kind === 'birthday' ? (u.turning ? `Turns ${u.turning}` : 'Birthday') : u.turning ? `${u.turning}-year anniversary` : 'Anniversary';
  return `${what} · ${formatDay(u.date)}`;
}

export const inDays = (n: number): string => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`);

export type Nudge = { id: string; day: DayKey; title: string; body: string };

/** Two weeks and two days before each birthday (unless it's bought), and on the day for countdowns. */
export function nudges(countdowns: Countdown[], people: Person[], today: DayKey): Nudge[] {
  const out: Nudge[] = [];
  for (const u of upcoming(people, today)) {
    const what = `${u.person.name}'s ${u.kind}`;
    const ideas = u.person.ideas.map((i) => i.text).slice(0, 2).join(', ');
    if (!u.bought) {
      out.push({ id: `daymark-p-${u.person.id}-${u.kind}-14`, day: addDays(u.date, -14), title: `${what} is in two weeks`, body: ideas ? `Your ideas: ${ideas}` : 'Got an idea yet? Jot one down.' });
      out.push({ id: `daymark-p-${u.person.id}-${u.kind}-2`, day: addDays(u.date, -2), title: `${what} is in two days`, body: ideas ? `Your ideas: ${ideas}` : 'A card still counts.' });
    }
    out.push({ id: `daymark-p-${u.person.id}-${u.kind}-0`, day: u.date, title: `It's ${what} today`, body: 'Send them something nice.' });
  }
  for (const c of countdowns) {
    const r = read(c, today);
    if (r.mode !== 'since') out.push({ id: `daymark-c-${c.id}`, day: r.date, title: `${c.emoji} ${c.name}`, body: "It's today!" });
  }
  return out.filter((n) => diffDays(today, n.day) >= 0).sort((a, b) => diffDays(b.day, a.day));
}

export function nameError(name: string): string | null {
  return name.trim() ? null : 'Give it a name.';
}
