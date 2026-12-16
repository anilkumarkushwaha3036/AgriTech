import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { MapPin, Search, Tractor, UserRound, X } from '../icons';
import { useApp } from '../app';
import { type Bookable, type Booking } from '../types';
import { Categories, ListAction } from '../marketplace';
import {
  canBook,
  type Category,
  categories,
  equipmentCatalog,
  matchesQuery,
} from '../marketplace/catalog';
import { ListingCard } from '../marketplace/ListingCard';
import { formatTime, labels, serviceName } from '../tracking/bookings';
import { colors, Button, Notice } from '../ui';

function Identity() {
  const { user, navigate } = useApp();
  if (!user)
    return (
      <View style={s.identity}>
        <View style={s.brand}>
          <Tractor size={31} color={colors.primary} strokeWidth={2.25} />
          <Text style={s.logo}>AgriTech</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign in"
          onPress={() => navigate('login')}
          style={s.signIn}
        >
          <UserRound size={19} color={colors.primary} />
          <Text style={s.link}>Sign in</Text>
        </Pressable>
      </View>
    );
  const first = user.name.trim().split(/\s+/)[0];
  return (
    <View style={s.identity}>
      <View style={s.grow}>
        <Text accessibilityRole="header" style={s.greeting} numberOfLines={1}>
          Hello, {first}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit village"
          style={s.village}
          onPress={() => navigate('dashboard', 'edit')}
        >
          <MapPin color={colors.primary} size={16} />
          <Text style={s.place} numberOfLines={1}>
            {user.location?.city || 'Add village'}
          </Text>
          <ChevronDown color={colors.muted} size={16} />
        </Pressable>
      </View>
      <Pressable
        style={s.touch}
        accessibilityRole="button"
        accessibilityLabel="Booking updates"
        onPress={() => navigate('updates')}
      >
        <Bell color={colors.text} size={24} />
      </Pressable>
      <Pressable
        style={s.touch}
        accessibilityRole="button"
        accessibilityLabel="Open profile"
        onPress={() => navigate('dashboard')}
      >
        <View style={s.initial}>
          <Text style={s.initialText}>{first.slice(0, 1).toUpperCase()}</Text>
        </View>
      </Pressable>
    </View>
  );
}

function nextActive(rows: Booking[] | undefined) {
  const now = Date.now();
  let next: Booking | undefined;
  let earliest = Infinity;
  for (const row of rows ?? []) {
    if (row.status !== 'pending' && row.status !== 'approved') continue;
    const start = Date.parse(row.startDate);
    if (start < earliest && Date.parse(row.endDate) > now) {
      next = row;
      earliest = start;
    }
  }
  return next;
}

function NextBooking() {
  const { user, mine, incoming, navigate } = useApp();
  if (!user) return null;
  const own = nextActive(mine.data);
  const request = nextActive(incoming.data);
  const showIncoming =
    request &&
    (!own || Date.parse(request.startDate) < Date.parse(own.startDate));
  const selected = showIncoming ? request : own;
  if (!selected) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${
        showIncoming ? 'request' : 'booking'
      } for ${serviceName(selected)}`}
      style={s.next}
      onPress={() =>
        navigate(showIncoming ? 'requests' : 'bookings', selected._id)
      }
    >
      <CalendarDays size={25} color={colors.primary} />
      <View style={s.grow}>
        <Text style={s.status}>
          {showIncoming ? 'Service request' : 'Your booking'} ·{' '}
          {labels[selected.status]}
        </Text>
        <Text style={s.nextName} numberOfLines={1}>
          {serviceName(selected)}
        </Text>
        <Text style={s.meta}>{formatTime(selected.startDate)}</Text>
      </View>
      <ChevronRight size={21} color={colors.primary} />
    </Pressable>
  );
}

type Props = { category: 'home' | 'search' | Category; initialQuery?: string };
export function Home({ category, initialQuery = '' }: Props) {
  const { navigate, equipment, labor, refreshCatalog, user, mine, incoming } =
    useApp();
  const [query, setQuery] = useState(initialQuery);
  const { width, fontScale } = useWindowDimensions();
  const columns = width >= 740 * fontScale ? 2 : 1;
  const list = useRef<FlatList<Bookable>>(null);
  const active =
    category === 'home' || category === 'search' ? undefined : category;
  const term = query.trim();
  const includeLabor = !active || active === 'labor';
  const includeEquipment = active !== 'labor';
  const loading =
    (includeLabor && labor.loading) || (includeEquipment && equipment.loading);
  const errors = [
    includeLabor && labor.error,
    includeEquipment && equipment.error,
  ].filter(Boolean);
  const rows = useMemo(() => {
    const machines = includeEquipment
      ? (equipment.data || []).filter(
          item => !active || equipmentCatalog(item.category) === active,
        )
      : [];
    const people = includeLabor ? labor.data || [] : [];
    const merged: Bookable[] = [...machines, ...people];
    return merged
      .filter(item => !term || matchesQuery(item, term))
      .sort((a, b) => Number(canBook(b)) - Number(canBook(a)));
  }, [
    equipment.data,
    labor.data,
    includeEquipment,
    includeLabor,
    active,
    term,
  ]);

  useEffect(() => {
    setQuery(initialQuery);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [category, initialQuery]);
  const select = (kind?: Category) => {
    Keyboard.dismiss();
    setQuery('');
    navigate(kind ?? 'home');
  };
  const refresh = () => {
    refreshCatalog();
    if (user) {
      mine.reload();
      incoming.reload();
    }
  };
  const categoryTitle = categories.find(c => c.kind === active)?.title;
  const heading = term ? 'Search results' : categoryTitle ?? 'All services';
  const empty = term
    ? 'No matching services'
    : active === 'labor'
    ? 'No workers listed yet'
    : 'No services listed yet';
  return (
    <FlatList
      ref={list}
      key={columns}
      data={rows}
      style={s.surface}
      contentContainerStyle={s.container}
      numColumns={columns}
      columnWrapperStyle={columns > 1 ? s.columns : undefined}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      keyExtractor={item => item._id}
      renderItem={({ item }) => (
        <View style={columns > 1 ? s.half : undefined}>
          <ListingCard item={item} />
        </View>
      )}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          colors={[colors.primary]}
          refreshing={loading && !!rows.length}
          onRefresh={refresh}
        />
      }
      ListHeaderComponent={
        <View>
          <Identity />
          <View style={s.search}>
            <Search color={colors.muted} size={21} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              autoCorrect={false}
              autoCapitalize="none"
              style={s.input}
              placeholderTextColor={colors.muted}
              accessibilityLabel="Search services"
              placeholder={
                active
                  ? 'Search ' + categoryTitle?.toLowerCase()
                  : 'Search tractors, tools or labour'
              }
            />
            {!!query && (
              <Pressable
                style={s.touch}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
              >
                <X size={20} color={colors.muted} />
              </Pressable>
            )}
          </View>
          <View style={s.headingRow}>
            <Text style={s.heading} accessibilityRole="header">
              Book a service
            </Text>
            {!!active && (
              <Pressable
                accessibilityRole="button"
                style={s.clear}
                onPress={() => select()}
              >
                <Text style={s.link}>Show all</Text>
              </Pressable>
            )}
          </View>
          <Categories active={active} onSelect={select} />
          {!active && !term && <NextBooking />}
          <View style={[s.headingRow, s.results]}>
            <Text accessibilityRole="header" style={s.heading}>
              {heading}
            </Text>
            <ListAction active={active} />
          </View>
          {!!errors.length && (
            <>
              <Notice
                message={
                  rows.length
                    ? 'Some services could not be refreshed.'
                    : String(errors[0])
                }
              />
              <Button
                title="Try again"
                onPress={refreshCatalog}
                variant="text"
              />
            </>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={s.empty}>
          {loading ? (
            <ActivityIndicator
              accessibilityLabel="Loading services"
              color={colors.primary}
              size="large"
            />
          ) : (
            !errors.length && (
              <>
                <Text style={s.meta}>{empty}</Text>
                {!!(term || active) && (
                  <Button
                    variant="text"
                    title="Browse all services"
                    onPress={() => select()}
                  />
                )}
              </>
            )
          )}
        </View>
      }
    />
  );
}
const s = StyleSheet.create({
  grow: { flex: 1 },
  surface: { backgroundColor: colors.surface },
  container: {
    width: '100%',
    maxWidth: 990,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  columns: { gap: '4%' },
  half: { width: '48%' },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 80,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: {
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.primary,
  },
  signIn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  greeting: {
    fontSize: 25,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.6,
  },
  initial: {
    backgroundColor: colors.light,
    borderRadius: 22,
    height: 40,
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialText: { color: colors.primary, fontWeight: '700', fontSize: 19 },
  touch: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  village: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 48,
    alignSelf: 'flex-start',
    marginBottom: -8,
  },
  place: {
    color: colors.muted,
    fontSize: 15,
    flexShrink: 1,
    fontWeight: '500',
  },
  search: {
    flexDirection: 'row',
    gap: 10,
    paddingLeft: 16,
    borderRadius: 26,
    backgroundColor: '#EFF3EF',
    alignItems: 'center',
    marginBottom: 12,
  },
  input: {
    flex: 1,
    minHeight: 52,
    padding: 0,
    paddingRight: 8,
    color: colors.text,
    fontSize: 16,
  },
  headingRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  clear: { minHeight: 48, justifyContent: 'center' },
  heading: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.55,
    flexShrink: 1,
  },
  link: { fontWeight: '600', color: colors.primary, fontSize: 15 },
  results: { marginTop: 14, minHeight: 44 },
  next: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    backgroundColor: '#EFF7F0',
    borderRadius: 16,
    padding: 15,
    marginTop: 20,
  },
  status: { fontSize: 14, fontWeight: '600', color: colors.primary },
  nextName: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 17,
    marginVertical: 3,
  },
  meta: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  empty: {
    alignItems: 'center',
    paddingVertical: 36,
    justifyContent: 'center',
  },
});
