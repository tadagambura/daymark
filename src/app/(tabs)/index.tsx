import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { track } from '@/kit/analytics';
import { ArcadeEntry } from '@/kit/arcade/screens';
import { useCelebrate } from '@/kit/celebrate';
import { formatDay, todayKey } from '@/kit/dates';
import { useFeedback } from '@/kit/feedback';
import { PaywallSheet } from '@/kit/Paywall';
import { usePremium } from '@/kit/premium';
import { spoken } from '@/kit/spoken';
import { Button, Card, Chip, Display, H1, Muted, ProgressBar, Row, Screen, Section, Stack, Strong } from '@/kit/ui';
import { FREE_COUNTDOWNS, inDays, occasionLine, read, sortCountdowns, toDay, unitFor, upcoming } from '@/domain/countdowns';
import { QUICK, type Quick } from '@/content/templates';
import { useDaymark } from '@/state/daymark';
import '@/arcade';

// Countdowns already celebrated since the app opened.
const cheered = new Set<string>();

export default function Countdowns() {
  const { countdowns, people, saveCountdown } = useDaymark();
  const { isPremium } = usePremium();
  const { toast } = useFeedback();
  const celebrate = useCelebrate();
  const [paywall, setPaywall] = useState(false);
  const today = todayKey();
  const list = sortCountdowns(countdowns, today);
  const soon = upcoming(people, today).filter((u) => u.days <= 14);
  const full = !isPremium && countdowns.length >= FREE_COUNTDOWNS;
  const arrived = list.find((c) => read(c, today).mode === 'today');

  useEffect(() => {
    if (!arrived || cheered.has(arrived.id + today)) return;
    cheered.add(arrived.id + today);
    celebrate({ scene: 'countdown-zero', emoji: arrived.emoji, title: `${arrived.name} is today!`, body: 'Kaos fires the confetti cannon.' });
  }, [arrived, today, celebrate]);

  const quick = (q: Quick) => {
    if (full) return setPaywall(true);
    const date = q.date ? toDay(q.date, today) : null;
    if (!date) return router.push({ pathname: '/countdown/[id]', params: { id: 'new', quick: q.name } });
    saveCountdown({ name: q.name, emoji: q.emoji, date, repeat: q.repeat, created: today, tasks: [] });
    track('core_action_completed', { what: 'countdown_added' });
    toast(`${q.name} added.`);
  };

  return (
    <Screen testID="countdowns">
      <H1>Daymark</H1>
      {list.length === 0 ? <Muted>Tap one to start, or make your own.</Muted> : null}
      <Stack gap={10}>
        {list.map((c) => {
          const r = read(c, today);
          const left = c.tasks.filter((t) => !t.done).length;
          const line = `${formatDay(r.date, 'long')}${c.tasks.length ? ` · ${left ? `${left} to do` : 'list done'}` : ''}`;
          return (
            <Card key={c.id} tone={r.mode === 'today' ? 'alt' : undefined} onPress={() => router.push(`/countdown/${c.id}`)} accessibilityLabel={spoken(c.name, r.mode === 'today' ? '' : String(r.days), unitFor(r), line)} testID={`countdown-${c.name}`}>
              <Strong>{`${c.emoji} ${c.name}`}</Strong>
              <Row gap={8} style={{ alignItems: 'baseline' }}>
                {r.mode === 'today' ? null : <Display>{r.days}</Display>}
                <Strong>{unitFor(r)}</Strong>
              </Row>
              <Muted>{line}</Muted>
              {r.progress != null ? <ProgressBar value={r.progress} label={`${c.name}, how far along`} height={8} /> : null}
            </Card>
          );
        })}
      </Stack>
      <Button title="New countdown" icon="add" onPress={() => (full ? setPaywall(true) : router.push('/countdown/new'))} testID="countdown-add" />
      <Row wrap gap={8}>
        {QUICK.filter((q) => !countdowns.some((c) => c.name === q.name)).map((q) => <Chip key={q.name} label={q.label} onPress={() => quick(q)} testID={`quick-${q.name}`} />)}
      </Row>
      {soon.length ? (
        <Section title="Coming up">
          {soon.map((u) => {
            const status = u.bought ? 'Bought ✓' : u.person.ideas.length ? `Ideas: ${u.person.ideas.map((i) => i.text).join(', ')}` : 'No gift idea yet';
            return (
              <Card key={u.person.id + u.kind} onPress={() => router.push(`/person/${u.person.id}`)} accessibilityLabel={spoken(u.person.name, inDays(u.days), occasionLine(u), status)} testID={`soon-${u.person.name}`}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Strong>{`${u.person.emoji} ${u.person.name}`}</Strong>
                  <Strong>{inDays(u.days)}</Strong>
                </Row>
                <Muted>{occasionLine(u)}</Muted>
                <Muted>{status}</Muted>
              </Card>
            );
          })}
        </Section>
      ) : null}
      <PaywallSheet visible={paywall} onClose={() => setPaywall(false)} reason={`Free Daymark has ${FREE_COUNTDOWNS} countdowns. Premium has no limit.`} />
      <ArcadeEntry />
    </Screen>
  );
}
