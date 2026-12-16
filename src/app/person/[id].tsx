import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { track } from '@/kit/analytics';
import { useCelebrate } from '@/kit/celebrate';
import { todayKey } from '@/kit/dates';
import { useFeedback } from '@/kit/feedback';
import { MoneyField } from '@/kit/inputs';
import { formatGBP, type Pence } from '@/kit/money';
import { usePremium } from '@/kit/premium';
import { Body, Button, Card, Chip, Field, IconButton, Muted, Row, Screen, Section, Stack, Strong, Toggle } from '@/kit/ui';
import { FACES } from '@/content/templates';
import { FREE_PEOPLE, inDays, nameError, occasionLine, parseDate, upcoming, type Occasion, type OccasionKind } from '@/domain/countdowns';
import { useDaymark } from '@/state/daymark';

const show = (o?: Occasion) => (o ? [o.day, o.month, o.year].filter(Boolean).join('/') : '');

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, savePerson, removePerson, addIdea, removeIdea, toggleBought } = useDaymark();
  const { isPremium } = usePremium();
  const { confirm, toast } = useFeedback();
  const celebrate = useCelebrate();
  const saved = people.find((p) => p.id === id);
  const of = (kind: OccasionKind) => saved?.occasions.find((o) => o.kind === kind);
  const [name, setName] = useState(saved?.name ?? '');
  const [emoji, setEmoji] = useState(saved?.emoji ?? FACES[0]);
  const [birthday, setBirthday] = useState(show(of('birthday')));
  const [anniversary, setAnniversary] = useState(show(of('anniversary')));
  const [budget, setBudget] = useState<Pence | null>(saved?.budget ?? null);
  const [idea, setIdea] = useState('');
  const [errors, setErrors] = useState<{ name?: string | null; birthday?: string | null; anniversary?: string | null }>({});
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));

  if (!saved && id !== 'new') return <Screen edges={[]}><Muted>This person has been deleted.</Muted><Button title="Back to people" onPress={() => router.replace('/people')} /></Screen>;

  const save = () => {
    const b = parseDate(birthday);
    const a = parseDate(anniversary);
    const bad = 'Type a date, like 14 March or 14/3/1990.';
    const e = { name: nameError(name), birthday: birthday.trim() ? (b ? null : bad) : anniversary.trim() ? null : 'Add a birthday or an anniversary.', anniversary: anniversary.trim() && !a ? bad : null };
    if (!saved && !isPremium && people.length >= FREE_PEOPLE) e.name = `Free Daymark holds ${FREE_PEOPLE} people.`;
    setErrors(e);
    if (e.name || e.birthday || e.anniversary) return;
    const occasions: Occasion[] = [];
    if (b) occasions.push({ kind: 'birthday', ...b });
    if (a) occasions.push({ kind: 'anniversary', ...a });
    const key = savePerson({ name: name.trim(), emoji, occasions, budget }, saved?.id);
    track('core_action_completed', { what: saved ? 'person_edited' : 'person_added' });
    if (saved) back();
    else router.replace(`/person/${key}`);
    toast(saved ? 'Saved.' : 'Saved. Got a gift idea? Add it now.');
  };
  const add = () => {
    if (!saved || !idea.trim()) return;
    addIdea(saved.id, idea.trim());
    setIdea('');
  };
  const remove = async () => {
    if (!saved || !(await confirm({ title: `Delete ${saved.name}?`, body: 'Their dates and gift ideas go too.', confirmLabel: 'Delete', destructive: true }))) return;
    removePerson(saved.id);
    back();
  };

  return (
    <Screen edges={['bottom']} testID="person-edit" footer={<Button title="Save person" onPress={save} testID="person-save" />}>
      {saved
        ? upcoming([saved], todayKey()).map((u) => (
            <Card key={u.kind} tone="alt" testID={`next-${u.kind}`}>
              <Strong>{`${inDays(u.days)}${u.days > 1 ? ' to go' : ''}`}</Strong>
              <Muted>{`${occasionLine(u)}${saved.budget ? ` · budget ${formatGBP(saved.budget)}` : ''}`}</Muted>
              <Toggle
                label={u.kind === 'birthday' ? 'Birthday present bought' : 'Anniversary present bought'}
                value={u.bought}
                onChange={(on) => {
                  toggleBought(saved.id, u.date);
                  if (on) celebrate({ scene: 'gift-sorted', emoji: '🎁', title: `${saved.name} is sorted`, body: 'Kaos ties the ribbon. Badly.' });
                }}
                testID={`bought-${u.kind}`}
              />
            </Card>
          ))
        : null}
      {saved ? (
        <Section title="Gift ideas">
          <Stack gap={4}>
            {saved.ideas.map((i) => (
              <Row key={i.id} style={{ justifyContent: 'space-between' }}>
                <Body style={{ flex: 1 }}>{i.text}</Body>
                <IconButton icon="close" label={`Remove ${i.text}`} onPress={() => removeIdea(saved.id, i.id)} />
              </Row>
            ))}
          </Stack>
          <Field label="New idea" value={idea} onChangeText={setIdea} onSubmitEditing={add} maxLength={80} placeholder="e.g. Mentioned a pottery class" testID="idea-input" />
          <Button variant="secondary" small title="Add idea" disabled={!idea.trim()} onPress={add} testID="idea-add" />
        </Section>
      ) : null}
      <Field label="Name" value={name} onChangeText={setName} error={errors.name} maxLength={40} testID="person-name" />
      <Field label="Birthday" value={birthday} onChangeText={setBirthday} error={errors.birthday} hint="The year is optional." placeholder="14 March" testID="person-birthday" />
      <Field label="Anniversary (optional)" value={anniversary} onChangeText={setAnniversary} error={errors.anniversary} placeholder="6/8/2015" testID="person-anniversary" />
      <MoneyField label="Gift budget (optional)" value={budget} onChange={setBudget} testID="person-budget" />
      <Section title="Picture">
        <Row wrap gap={6}>{FACES.map((e) => <Chip key={e} label={e} selected={e === emoji} onPress={() => setEmoji(e)} />)}</Row>
      </Section>
      {saved ? <Button variant="danger" title="Delete person" onPress={remove} testID="person-delete" /> : null}
    </Screen>
  );
}
