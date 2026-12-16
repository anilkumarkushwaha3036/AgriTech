import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import { ArrowLeft, House, UserRound } from './icons';
import { useApp } from './app';
import type { Route } from './types';
import { colors } from './ui';

const tabs = [
  { route: 'home', title: 'Home', icon: House },
  { route: 'bookings', title: 'My Bookings', icon: CalendarDays },
  { route: 'dashboard', title: 'Profile', icon: UserRound },
] as const;

function pageTitle(route: Route, fromTools?: boolean) {
  switch (route) {
    case 'register':
      return 'Create account';
    case 'login':
      return 'Sign in';
    case 'updates':
      return 'Booking updates';
    case 'add-equipment':
      return fromTools ? 'List a tool' : 'List equipment';
  }
}

export function Header({
  route,
  fromTools,
}: {
  route: Route;
  fromTools?: boolean;
}) {
  const { back } = useApp();
  const title = pageTitle(route, fromTools);
  if (!title) return null;
  return (
    <View style={s.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={back}
        style={s.back}
        android_ripple={{ color: colors.light, borderless: true }}
      >
        <ArrowLeft color={colors.text} size={24} />
      </Pressable>
      <Text accessibilityRole="header" style={s.title}>
        {title}
      </Text>
    </View>
  );
}

export function Tabs({ route }: { route: Route }) {
  const { navigate } = useApp();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setTyping(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (typing || pageTitle(route)) return null;
  const active =
    route === 'requests' || route === 'bookings'
      ? 'bookings'
      : route === 'dashboard'
      ? 'dashboard'
      : 'home';
  return (
    <View style={s.bar}>
      {tabs.map(({ route: target, title, icon: Icon }) => {
        const selected = target === active;
        const color = selected ? colors.primary : colors.muted;
        return (
          <Pressable
            key={target}
            accessibilityRole="tab"
            accessibilityLabel={title}
            accessibilityState={{ selected }}
            onPress={() => navigate(target)}
            style={s.tab}
            android_ripple={{ color: colors.light }}
          >
            <View style={[s.pill, selected && s.active]}>
              <Icon
                size={23}
                color={color}
                strokeWidth={selected ? 2.35 : 1.85}
              />
            </View>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[s.label, { color }, selected && s.bold]}
            >
              {title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const s = StyleSheet.create({
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 8,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: colors.text,
    flex: 1,
  },
  back: {
    height: 48,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flexDirection: 'row',
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 70,
    paddingVertical: 8,
  },
  pill: {
    width: 64,
    height: 32,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: colors.light },
  label: { fontWeight: '500', fontSize: 13 },
  bold: { fontWeight: '700' },
});
