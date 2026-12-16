import { nextYearly, nudges, occasionLine, parseDate, read, shareLine, showDate, sortCountdowns, target, toDay, upcoming, type Countdown, type Person, type Repeat } from '../countdowns';

const TODAY = '2026-12-16';
const cd = (date: string, repeat: Repeat = 'none', created = '2026-12-06'): Countdown => ({ id: date + repeat, name: 'Trip', emoji: '✈️', date, repeat, created, tasks: [] });
const person = (over: Partial<Person> = {}): Person => ({ id: 'p', name: 'Ama', emoji: '🙂', occasions: [{ kind: 'birthday', day: 1, month: 1, year: 1990 }], ideas: [{ id: 'i', text: 'Pottery class' }], budget: null, bought: [], ...over });

describe('typing dates', () => {
  test.each([
    ['25/12/2026', { day: 25, month: 12, year: 2026 }],
    ['5-1-27', { day: 5, month: 1, year: 2027 }],
    ['25 Dec', { day: 25, month: 12, year: null }],
    ['3rd March 2027', { day: 3, month: 3, year: 2027 }],
    ['1 August', { day: 1, month: 8, year: null }],
    ['29/2', { day: 29, month: 2, year: null }],
  ])('%s', (text, want) => expect(parseDate(text)).toEqual(want));
  test.each(['', 'soon', '31/4/2026', '29/2/2027', '12/25/2026', '25 Foo', '1/1/1800'])('not a date: %s', (text) => expect(parseDate(text)).toBeNull());
  test('no year means the next one, and dates survive a round trip', () => {
    expect(toDay('25 Dec', TODAY)).toBe('2026-12-25');
    expect(toDay('1 Dec', TODAY)).toBe('2027-12-01');
    expect(toDay(showDate('2026-03-09'), TODAY)).toBe('2026-03-09');
  });
});

describe('what it counts to', () => {
  test.each<[string, Repeat, string]>([
    ['2026-12-02', 'weekly', '2026-12-16'],
    ['2026-12-03', 'weekly', '2026-12-17'],
    ['2026-12-01', 'fortnightly', '2026-12-29'],
    ['2026-01-31', 'monthly', '2026-12-31'],
    ['2026-11-15', 'monthly', '2027-01-15'],
    ['2026-11-16', 'monthly', '2026-12-16'],
    ['2020-12-25', 'yearly', '2026-12-25'],
    ['2027-06-01', 'weekly', '2027-06-01'],
    ['2026-01-01', 'none', '2026-01-01'],
  ])('%s %s → %s', (date, repeat, want) => expect(target({ date, repeat }, TODAY)).toBe(want));
  test('the 31st comes back after a short month', () => {
    expect(target({ date: '2026-01-31', repeat: 'monthly' }, '2027-02-10')).toBe('2027-02-28');
    expect(target({ date: '2026-01-31', repeat: 'monthly' }, '2027-03-01')).toBe('2027-03-31');
  });
  test('29 February', () => {
    expect(nextYearly(2, 29, '2027-01-01')).toBe('2027-02-28');
    expect(nextYearly(2, 29, '2028-01-01')).toBe('2028-02-29');
  });
  test('until, today and since', () => {
    expect(read(cd('2026-12-26'), TODAY)).toMatchObject({ days: 10, mode: 'until', progress: 0.5 });
    expect(read(cd(TODAY), TODAY)).toMatchObject({ days: 0, mode: 'today' });
    expect(read(cd('2026-12-15'), TODAY)).toMatchObject({ days: 1, mode: 'since', progress: null });
    expect(shareLine(cd('2026-12-17'), TODAY)).toBe('✈️ 1 day until Trip');
    expect(shareLine(cd('2026-12-01'), TODAY)).toBe('✈️ 15 days since Trip');
  });
  test('soonest first, days-since last', () => {
    expect(sortCountdowns([cd('2026-12-15'), cd('2027-01-01'), cd(TODAY)], TODAY).map((c) => c.date)).toEqual([TODAY, '2027-01-01', '2026-12-15']);
  });
});

describe('people', () => {
  test('age is worked out for the next birthday, and only when the year is known', () => {
    expect(occasionLine(upcoming([person()], TODAY)[0])).toBe('Turns 37 · Fri 1 Jan');
    expect(occasionLine(upcoming([person({ occasions: [{ kind: 'birthday', day: 1, month: 1, year: null }] })], TODAY)[0])).toBe('Birthday · Fri 1 Jan');
  });
  test('reminders: two weeks, two days and the day, with ideas in them', () => {
    const n = nudges([cd('2026-12-20'), cd('2026-12-01')], [person()], TODAY);
    expect(n.map((x) => x.day)).toEqual(['2026-12-18', '2026-12-20', '2026-12-30', '2027-01-01']);
    expect(n[0].body).toContain('Pottery class');
    expect(new Set(n.map((x) => x.id)).size).toBe(n.length);
  });
  test('once it is bought, only the day itself is left; next year starts fresh', () => {
    const p = person({ bought: ['2027-01-01'] });
    expect(nudges([], [p], TODAY).map((x) => x.day)).toEqual(['2027-01-01']);
    expect(upcoming([p], '2027-01-02')[0].bought).toBe(false);
  });
});
