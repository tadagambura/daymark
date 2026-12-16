import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { track } from '@/kit/analytics';
import { todayKey, formatDay } from '@/kit/dates';
import { useFeedback } from '@/kit/feedback';
import { usePremium } from '@/kit/premium';
import { shareText } from '@/kit/share';
import { uid } from '@/kit/store';
import { useTheme } from '@/kit/theme';
import { Body, Button, Chip, Field, IconButton, Muted, Note, Row, Screen, Section, Stack } from '@/kit/ui';
import { EMOJI, LISTS, QUICK } from '@/content/templates';
import { FREE_COUNTDOWNS, nameError, REPEATS, shareLine, showDate, toDay, type Task } from '@/domain/countdowns';
import { useDaymark } from '@/state/daymark';

export default function CountdownScreen() {
  const { id, quick } = useLocalSearchParams<{ id: string; quick?: string }>();
  const { countdowns, saveCountdown, removeCountdown, toggleTask } = useDaymark();
  const { isPremium } = usePremium();
  const { confirm, toast } = useFeedback();
  const { c } = useTheme();
  const today = todayKey();
  const saved = countdowns.find((x) => x.id === id);
  const q = QUICK.find((x) => x.name === quick);
  const [name, setName] = useState(saved?.name ?? q?.name ?? '');
  const [emoji, setEmoji] = useState(saved?.emoji ?? q?.emoji ?? EMOJI[0]);
  const [date, setDate] = useState(saved ? showDate(saved.date) : '');
  const [repeat, setRepeat] = useState(saved?.repeat ?? q?.repeat ?? 'none');
  const [draft, setDraft] = useState<Task[]>(() => (q?.list ? LISTS[q.list].tasks.map((text) => ({ id: uid('t'), text, done: false })) : []));
  const [task, setTask] = useState('');
  const [errors, setErrors] = useState<{ name?: string | null; date?: string | null }>({});
  const tasks = saved ? saved.tasks : draft;
  const day = toDay(date, today);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!saved && id !== 'new') return <Screen edges={[]}><Muted>This countdown has been deleted.</Muted><Button title="Back to countdowns" onPress={() => router.replace('/')} /></Screen>;

  // A saved countdown's list changes straight away; a new one's list waits for Save.
  const setTasks = (next: Task[]) => (saved ? saveCountdown({ ...saved, tasks: next }, saved.id) : setDraft(next));
  const addTasks = (texts: string[]) => setTasks([...tasks, ...texts.map((text) => ({ id: uid('t'), text, done: false }))]);
  const tick = (t: Task) => (saved ? toggleTask(saved.id, t.id) : setDraft(draft.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))));

  const save = () => {
    const e = { name: nameError(name), date: day ? null : 'Type a date, like 25/12/2026 or 25 Dec.' };
    if (!saved && !isPremium && countdowns.length >= FREE_COUNTDOWNS) e.name = `Free Daymark has ${FREE_COUNTDOWNS} countdowns.`;
    setErrors(e);
    if (e.name || e.date || !day) return;
    // A new date starts the progress bar again.
    saveCountdown({ name: name.trim(), emoji, date: day, repeat, created: saved && saved.date === day ? saved.created : today, tasks }, saved?.id);
    track('core_action_completed', { what: saved ? 'countdown_edited' : 'countdown_added' });
    back();
    toast('Countdown saved.');
  };
  const remove = async () => {
    if (!saved || !(await confirm({ title: `Delete ${saved.name}?`, confirmLabel: 'Delete', destructive: true }))) return;
    removeCountdown(saved.id);
    back();
  };

  return (
    <Screen edges={['bottom']} testID="countdown-edit" footer={<Button title="Save countdown" onPress={save} testID="countdown-save" />}>
      <Field label="What is it?" value={name} onChangeText={setName} error={errors.name} maxLength={40} placeholder="e.g. Lisbon with the girls" testID="countdown-name" />
      <Field label="Date" value={date} onChangeText={setDate} error={errors.date} hint={day ? `${formatDay(day, 'long')} ${day.slice(0, 4)}` : 'A date in the past counts the days since.'} placeholder="25/12/2026" testID="countdown-date" />
      <Section title="Repeats">
        <Row wrap gap={6}>{REPEATS.map((r) => <Chip key={r.value} label={r.label} selected={r.value === repeat} onPress={() => setRepeat(r.value)} testID={`repeat-${r.value}`} />)}</Row>
      </Section>
      <Section title="Picture">
        <Row wrap gap={6}>{EMOJI.map((e) => <Chip key={e} label={e} selected={e === emoji} onPress={() => setEmoji(e)} />)}</Row>
      </Section>
      <Section title="To do before then">
        <Stack gap={4}>
          {tasks.map((t) => (
            <Row key={t.id} gap={4}>
              <Pressable accessibilityRole="checkbox" aria-checked={t.done} accessibilityState={{ checked: t.done }} accessibilityLabel={t.text} onPress={() => tick(t)} testID={`task-${t.text}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
                <Ionicons name={t.done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={t.done ? c.success : c.textMuted} />
                <Body style={{ flex: 1, color: t.done ? c.textMuted : c.text, textDecorationLine: t.done ? 'line-through' : 'none' }}>{t.text}</Body>
              </Pressable>
              <IconButton icon="close" label={`Remove ${t.text}`} onPress={() => setTasks(tasks.filter((x) => x.id !== t.id))} />
            </Row>
          ))}
        </Stack>
        {tasks.length ? null : <Row wrap gap={6}>{(['trip', 'move'] as const).map((k) => <Chip key={k} label={LISTS[k].label} icon="add" onPress={() => addTasks(LISTS[k].tasks)} testID={`list-${k}`} />)}</Row>}
        <Field label="Add something" value={task} onChangeText={setTask} maxLength={80} testID="task-input" />
        <Button variant="secondary" small title="Add to list" disabled={!task.trim()} onPress={() => { addTasks([task.trim()]); setTask(''); }} testID="task-add" />
      </Section>
      {repeat !== 'none' && day ? <Note>It starts again by itself after each date.</Note> : null}
      {saved ? (
        <>
          <Button variant="secondary" title="Share this countdown" icon="share-outline" onPress={async () => { if (await shareText(shareLine(saved, today), 'countdown')) toast('Ready to send.'); }} testID="countdown-share" />
          <Button variant="danger" title="Delete countdown" onPress={remove} testID="countdown-delete" />
        </>
      ) : null}
    </Screen>
  );
}
