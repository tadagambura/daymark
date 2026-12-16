import { router } from 'expo-router';
import { useState } from 'react';
import { AdBanner } from '@/kit/ads';
import { todayKey } from '@/kit/dates';
import { useFeedback } from '@/kit/feedback';
import { PaywallSheet } from '@/kit/Paywall';
import { usePremium } from '@/kit/premium';
import { remindersSupported } from '@/kit/reminders';
import { spoken } from '@/kit/spoken';
import { Button, Card, EmptyState, H1, Muted, Row, Screen, Stack, Strong, Toggle } from '@/kit/ui';
import { FREE_PEOPLE, inDays, occasionLine, upcoming } from '@/domain/countdowns';
import { useDaymark } from '@/state/daymark';
import { syncReminders } from '@/state/reminders';

export default function People() {
  const { people, remind, setRemind } = useDaymark();
  const { isPremium } = usePremium();
  const { toast } = useFeedback();
  const [paywall, setPaywall] = useState(false);
  const list = upcoming(people, todayKey());

  const toggle = async (on: boolean) => {
    setRemind(on);
    if (!on) return;
    if (!remindersSupported) return toast('Reminders work in the phone app.');
    if ((await syncReminders(true)) === 0 && list.length) toast('No reminders set. Check that notifications are allowed for Daymark.');
  };

  return (
    <Screen testID="people" banner={<AdBanner placement="people_banner" />}>
      <H1>People</H1>
      <Muted testID="people-count">{isPremium ? `${people.length} people` : `${people.length} of ${FREE_PEOPLE} free people`}</Muted>
      <Button title="Add a person" icon="person-add-outline" onPress={() => (!isPremium && people.length >= FREE_PEOPLE ? setPaywall(true) : router.push('/person/new'))} testID="person-add" />
      {list.length ? null : <EmptyState icon="gift-outline" title="Whose birthday do you always nearly forget?" body="Add them once, and note gift ideas when they mention something." />}
      <Stack gap={8}>
        {list.map((u) => {
          const ideas = u.bought ? 'Bought ✓' : `${u.person.ideas.length} ${u.person.ideas.length === 1 ? 'idea' : 'ideas'}`;
          return (
            <Card key={u.person.id + u.kind} onPress={() => router.push(`/person/${u.person.id}`)} accessibilityLabel={spoken(u.person.name, inDays(u.days), occasionLine(u), ideas)} testID={`person-${u.person.name}-${u.kind}`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Strong>{`${u.person.emoji} ${u.person.name}`}</Strong>
                <Strong>{inDays(u.days)}</Strong>
              </Row>
              <Muted>{`${occasionLine(u)} · ${ideas}`}</Muted>
            </Card>
          );
        })}
      </Stack>
      <Toggle label="Remind me" hint="Two weeks and two days before, and on the day, at 9am. Countdowns too." value={remind} onChange={toggle} testID="remind" />
      <PaywallSheet visible={paywall} onClose={() => setPaywall(false)} reason={`Free Daymark holds ${FREE_PEOPLE} people. Premium has no limit.`} />
    </Screen>
  );
}
