import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { AppContext, type AppActions } from './src/app';
import { BookingSheet } from './src/booking/BookingSheet';
import { Dashboard } from './src/dashboard';
import { AddEquipment } from './src/marketplace/AddEquipment';
import { Header, Tabs } from './src/navigation';
import { useSession } from './src/session';
import { useResources } from './src/resources';
import { Bookings } from './src/tracking';
import type { Bookable, Registration, Route, User } from './src/types';
import { colors } from './src/ui';
import { Home, Login, Register } from './src/welcome';

type Page = { route: Route; query?: string; fromTools?: boolean };
const home: Page = { route: 'home' };

function Screen({
  page: { route, query, fromTools },
  user,
  dismissDetails,
}: {
  page: Page;
  user: User | null;
  dismissDetails: () => void;
}) {
  switch (route) {
    case 'login':
      return <Login />;
    case 'register':
      return <Register />;
    case 'dashboard':
      return user ? (
        <Dashboard user={user} editAccount={query === 'edit'} />
      ) : (
        <Login />
      );
    case 'add-equipment':
      return <AddEquipment fromTools={fromTools} />;
    case 'bookings':
    case 'requests':
    case 'updates':
      return (
        <Bookings
          key={route}
          mode={
            route === 'bookings'
              ? 'mine'
              : route === 'requests'
              ? 'incoming'
              : 'updates'
          }
          selectedId={query}
          onDismissDetails={dismissDetails}
        />
      );
    default:
      return <Home category={route} initialQuery={query} />;
  }
}

function Shell() {
  const [pages, setPages] = useState<Page[]>([home]);
  const [booking, setBooking] = useState<Bookable | null>(null);
  const page = pages[pages.length - 1];
  const signingIn = page.route === 'login' || page.route === 'register';
  const onExit = useCallback((expired: boolean) => {
    setBooking(null);
    setPages(expired ? [home, { route: 'login' }] : [home]);
  }, []);
  const session = useSession(onExit);
  const { ready, authenticate, cancelLogin, logout } = session;
  const resources = useResources(session.user);
  const account = session.user;
  const worker =
    account?.role === 'laborer' &&
    resources.labor.data?.find(person => person._id === account._id);
  const user =
    worker && account
      ? {
          ...account,
          location: worker.location?.city ? worker.location : account.location,
          avatar: worker.avatar ?? account.avatar,
          dailyWage: worker.dailyWage ?? account.dailyWage,
          isAvailable: worker.isAvailable ?? account.isAvailable,
        }
      : account;

  const back = useCallback(() => {
    cancelLogin();
    Keyboard.dismiss();
    setPages(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, [cancelLogin]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (pages.length === 1) return false;
        back();
        return true;
      },
    );
    return () => subscription.remove();
  }, [back, pages.length]);

  function navigate(target: Route, query?: string) {
    Keyboard.dismiss();
    const route = target === 'dashboard' && !user ? 'login' : target;
    if (page.route === route && query === page.query) return;
    if (signingIn) cancelLogin();
    if (route === 'login' || route === 'register') {
      const previous = signingIn ? pages.slice(0, -1) : pages;
      setPages([...previous, { route, query }]);
    } else if (route === 'add-equipment' || route === 'updates') {
      setPages([...pages, { route, fromTools: page.route === 'tools' }]);
    } else {
      setBooking(null);
      setPages(route === 'home' ? [home] : [home, { route, query }]);
    }
  }

  async function signIn(
    credentials: Registration | { phone: string; password: string },
  ) {
    if (!(await authenticate(credentials))) return;
    if ('role' in credentials && credentials.role === 'laborer') {
      resources.labor.reload();
    }
    const previous = pages[pages.length - 2];
    if (
      booking ||
      previous?.route === 'add-equipment' ||
      previous?.route === 'bookings' ||
      previous?.route === 'requests'
    ) {
      back();
    } else setPages([home]);
  }

  const actions: AppActions = {
    ...resources,
    user,
    navigate,
    back,
    book: setBooking,
    logout,
    login: (phone, password) => signIn({ phone, password }),
    register: signIn,
    updateProfile: async data => {
      const result = await session.updateProfile(data);
      if (result.role === 'laborer') {
        const { _id, name, phone, avatar, dailyWage, isAvailable, location } =
          result;
        // Keep the private session out of the public worker list.
        if (resources.labor.data?.some(row => row._id === _id)) {
          resources.labor.update(rows =>
            rows?.map(row =>
              row._id === _id
                ? {
                    ...row,
                    name,
                    phone,
                    avatar,
                    dailyWage,
                    isAvailable,
                    location: { city: location?.city },
                  }
                : row,
            ),
          );
        } else resources.labor.reload();
      }
      if (data.name) resources.equipment.reload();
      return result;
    },
  };

  if (!ready)
    return <ActivityIndicator style={styles.body} color={colors.primary} />;
  return (
    <AppContext.Provider value={actions}>
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.shell}>
          <Header route={page.route} fromTools={page.fromTools} />
          <View style={styles.body}>
            <Screen
              page={page}
              user={user}
              dismissDetails={() =>
                setPages(prev =>
                  prev.map((p, i) =>
                    i === prev.length - 1 ? { ...p, query: undefined } : p,
                  ),
                )
              }
            />
          </View>
          <Tabs route={page.route} />
        </SafeAreaView>
      </KeyboardAvoidingView>
      {booking && (
        <BookingSheet
          item={booking}
          visible={!signingIn}
          close={() => setBooking(null)}
          signIn={() => navigate('login')}
          onBooked={() => resources.mine.reload()}
          onViewBooking={id => navigate('bookings', id)}
        />
      )}
    </AppContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle="dark-content" />
      <Shell />
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: colors.surface },
  body: { flex: 1, backgroundColor: colors.background },
});
