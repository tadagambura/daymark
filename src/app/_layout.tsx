import { Righteous_400Regular, useFonts } from '@expo-google-fonts/righteous';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { FirstRun, IntroEmoji } from '@/kit/Intro';
import { prefsStore } from '@/kit/prefs';
import { KitRoot } from '@/kit/Root';
import { useTheme } from '@/kit/theme';
import { brand } from '@/brand';
import { useDaymark } from '@/state/daymark';
import { syncReminders } from '@/state/reminders';

SplashScreen.preventAutoHideAsync().catch(() => {});
const usePrefs = prefsStore('daymark');

function Shell() {
  const { c } = useTheme();
  const onboarded = usePrefs((s) => s.onboarded);
  const { countdowns, people, remind } = useDaymark();
  useEffect(() => {
    void syncReminders();
  }, [countdowns, people, remind]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FirstRun
        show={!onboarded}
        onDone={() => usePrefs.getState().setOnboarded()}
        title="What are you looking forward to?"
        body="Count down to the good stuff, and keep birthdays and gift ideas in one place."
        art={<IntroEmoji>🎉</IntroEmoji>}
        points={[{ emoji: '🎁', text: 'Jot down gift ideas all year, then get a nudge two weeks before.' }]}
        cta="Start counting"
      >
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="countdown/[id]" options={{ headerShown: true, title: 'Countdown', headerTintColor: c.text, headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false }} />
          <Stack.Screen name="person/[id]" options={{ headerShown: true, title: 'Person', headerTintColor: c.text, headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false }} />
        </Stack>
      </FirstRun>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Righteous_400Regular });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <KitRoot brand={brand}>
      <Shell />
    </KitRoot>
  );
}
