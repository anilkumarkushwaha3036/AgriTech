import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Inbox from 'lucide-react-native/icons/inbox';
import Refresh from 'lucide-react-native/icons/refresh-cw';
import { useApp } from '../app';
import { Tractor, Users, Wrench } from '../icons';
import { Thumbnail } from '../marketplace/Thumbnail';
import { type Booking, money } from '../types';
import { Button, colors, Notice } from '../ui';
import { BookingDetails } from './BookingDetails';
import {
  type Entry,
  type Mode,
  changedAt,
  formatTime,
  labels,
  person,
  sectionsFor,
  serviceName,
  updateTitle,
} from './bookings';

type Props = { mode: Mode; selectedId?: string; onDismissDetails: () => void };

const empty = {
  mine: {
    icon: CalendarDays,
    title: 'No bookings yet',
    hint: 'Book machinery, tools or labour for your farm.',
  },
  incoming: {
    icon: Inbox,
    title: 'No requests yet',
    hint: 'Requests for your services will appear here.',
  },
  updates: {
    icon: Bell,
    title: 'No updates yet',
    hint: 'Booking updates will appear here.',
  },
};

function EmptyState({ mode }: { mode: Mode }) {
  const { navigate, user } = useApp();
  const { icon: Icon, title, hint } = empty[mode];
  const requests = mode === 'incoming';
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon size={32} color={colors.primary} />
      </View>
      <Text style={s.emptyTitle}>
        {user
          ? title
          : mode === 'updates'
          ? 'Sign in to see updates'
          : 'Sign in to see your bookings'}
      </Text>
      {!!user && <Text style={s.hint}>{hint}</Text>}
      {!user ? (
        <Button
          title="Sign in"
          onPress={() => navigate('login')}
          style={s.button}
        />
      ) : (
        mode !== 'updates' && (
          <Button
            title={requests ? 'Manage profile' : 'Find a service'}
            style={s.button}
            onPress={() => navigate(requests ? 'dashboard' : 'home')}
          />
        )
      )}
    </View>
  );
}

function BookingTabs({ mode, refresh }: { mode: Mode; refresh?: () => void }) {
  const { navigate, incoming, user } = useApp();
  const pending = incoming.data?.filter(
    item => item.status === 'pending',
  ).length;
  if (mode === 'updates') return null;
  return (
    <View style={s.header}>
      <View style={s.headRow}>
        <Text style={s.title} accessibilityRole="header">
          My bookings
        </Text>
        {!!refresh && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh bookings"
            style={s.refresh}
            onPress={refresh}
          >
            <Refresh color={colors.primary} size={21} />
          </Pressable>
        )}
      </View>
      {!!user && (
        <View style={s.tabs}>
          {(['mine', 'incoming'] as const).map(key => {
            const selected = key === mode;
            const requests = key === 'incoming';
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) navigate(requests ? 'requests' : 'bookings');
                }}
                style={[s.tab, selected && s.selected]}
              >
                <Text style={[s.tabName, selected && s.selectedName]}>
                  {requests ? 'Requests' : 'Booked by me'}
                </Text>
                {requests && !!pending && (
                  <Text
                    accessibilityLabel={pending + ' pending requests'}
                    style={s.count}
                  >
                    {pending}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function BookingRow({
  entry,
  updates,
  open,
}: {
  entry: Entry;
  updates: boolean;
  open: () => void;
}) {
  const { booking } = entry;
  const { itemId, status } = booking;
  const Icon =
    booking.itemType === 'User'
      ? Users
      : itemId && 'category' in itemId && itemId.category === 'Small Tool'
      ? Wrench
      : Tractor;
  const contact = person(entry)?.name;
  const title = serviceName(booking);
  const subtitle =
    contact && contact !== title ? title + ' · ' + contact : title;
  const statusColor =
    status === 'pending'
      ? colors.gold
      : status === 'cancelled'
      ? colors.error
      : colors.primary;
  const time = formatTime(updates ? changedAt(booking) : booking.startDate);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Open booking details"
      style={({ pressed }) => [s.item, pressed && s.pressed]}
      onPress={open}
    >
      <View style={s.icon}>
        {itemId && 'category' in itemId && itemId.images?.length ? (
          <Thumbnail item={itemId} size={44} />
        ) : (
          <Icon color={colors.primary} size={23} />
        )}
      </View>
      <View style={s.content}>
        <Text style={s.name} numberOfLines={2}>
          {updates ? updateTitle(entry) : title}
        </Text>
        {updates ? (
          <Text style={s.meta} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : (
          !!contact &&
          contact !== title && (
            <Text style={s.meta} numberOfLines={1}>
              {contact}
            </Text>
          )
        )}
        {!!time && <Text style={s.meta}>{time}</Text>}
        {!updates && (
          <View style={s.priceRow}>
            <Text style={[s.status, { color: statusColor }]}>
              {labels[status]}
            </Text>
            <Text style={s.amount}>{money(booking.totalAmount)}</Text>
          </View>
        )}
      </View>
      <ChevronRight size={20} color={colors.muted} />
    </Pressable>
  );
}

export function Bookings({ mode, selectedId, onDismissDetails }: Props) {
  const { user, mine, incoming } = useApp();
  const [opened, setOpened] = useState<{ id: string; incoming: boolean }>();
  const updates = mode === 'updates';
  const active = mode === 'incoming' ? incoming : mine;
  const loading = updates ? mine.loading || incoming.loading : active.loading;
  const error = updates ? mine.error || incoming.error : active.error;
  const sections = useMemo(
    () => sectionsFor(mode, mine.data, incoming.data),
    [mode, mine.data, incoming.data],
  );

  if (!user)
    return (
      <ScrollView contentContainerStyle={s.page}>
        <BookingTabs mode={mode} />
        <EmptyState mode={mode} />
      </ScrollView>
    );

  const refresh = () => {
    if (mode !== 'incoming') mine.reload();
    if (mode !== 'mine') incoming.reload();
  };
  const id = selectedId || opened?.id;
  const request = opened?.incoming ?? mode === 'incoming';
  const find = (items?: Booking[]) => items?.find(row => row._id === id);
  const made = id ? find(mine.data) : undefined;
  const received = id ? find(incoming.data) : undefined;
  const showIncoming = received ? request || !made : !made && request;
  const resource = showIncoming ? incoming : mine;
  const current = showIncoming ? received : made;
  const close = () => {
    setOpened(undefined);
    if (selectedId) onDismissDetails();
  };

  return (
    <View style={s.page}>
      <BookingTabs mode={mode} refresh={refresh} />
      <SectionList
        key={mode}
        sections={sections}
        keyExtractor={entry => entry.booking._id}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text style={s.section} accessibilityRole="header">
              {section.title}
            </Text>
          ) : null
        }
        stickySectionHeadersEnabled={false}
        renderItem={({ item }) => (
          <BookingRow
            entry={item}
            updates={updates}
            open={() =>
              setOpened({ id: item.booking._id, incoming: item.incoming })
            }
          />
        )}
        initialNumToRender={7}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshing={loading && !!sections.length}
        onRefresh={refresh}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          error ? (
            <View style={s.feedback}>
              <Notice message={error} />
              <Button
                title="Try again"
                variant="text"
                onPress={refresh}
                disabled={loading}
              />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={s.feedback}
              accessibilityLabel="Loading bookings"
            />
          ) : !error ? (
            <EmptyState mode={mode} />
          ) : undefined
        }
      />
      {!!id && (
        <BookingDetails
          key={id}
          entry={current && { booking: current, incoming: showIncoming }}
          loading={
            current ? resource.loading : mine.loading || incoming.loading
          }
          error={current ? resource.error : mine.error || incoming.error}
          reload={
            current
              ? resource.reload
              : () => {
                  mine.reload();
                  incoming.reload();
                }
          }
          dismiss={close}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    flexShrink: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  header: { paddingTop: 12, paddingHorizontal: 20, gap: 12, paddingBottom: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: colors.text,
    flex: 1,
  },
  refresh: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: -10,
  },
  tabs: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#BACBC1',
    borderRadius: 28,
    overflow: 'hidden',
  },
  tab: {
    minHeight: 48,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    padding: 6,
  },
  selected: { backgroundColor: colors.light },
  tabName: {
    fontWeight: '600',
    fontSize: 15,
    textAlign: 'center',
    color: colors.muted,
    flexShrink: 1,
  },
  selectedName: { color: colors.primary },
  count: {
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: colors.primary,
    color: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 22,
    textAlign: 'center',
    borderRadius: 12,
    overflow: 'hidden',
  },
  list: { paddingBottom: 24, flexGrow: 1 },
  section: {
    fontWeight: '600',
    fontSize: 16,
    color: colors.muted,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 20,
  },
  item: {
    backgroundColor: colors.surface,
    paddingVertical: 16,
    paddingLeft: 20,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.light },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    alignSelf: 'flex-start',
  },
  content: { flex: 1, gap: 4 },
  name: { fontWeight: '700', fontSize: 17, color: colors.text },
  meta: { fontSize: 15, color: colors.muted },
  priceRow: {
    marginTop: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: { fontWeight: '600', fontSize: 15 },
  amount: { fontWeight: '700', fontSize: 17, color: colors.text },
  feedback: { padding: 20 },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 56,
    gap: 10,
  },
  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    textAlign: 'center',
    fontSize: 21,
    color: colors.text,
    fontWeight: '700',
  },
  hint: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.muted,
    textAlign: 'center',
  },
  button: { marginTop: 10, minWidth: 180 },
});
