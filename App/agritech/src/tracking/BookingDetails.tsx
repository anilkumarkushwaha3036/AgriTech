import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Phone from 'lucide-react-native/icons/phone';
import { api } from '../api';
import { useApp } from '../app';
import { CircleCheck, X } from '../icons';
import { Thumbnail } from '../marketplace/Thumbnail';
import { type Booking, type BookingStatus, money } from '../types';
import { Button, colors, Notice } from '../ui';
import { errorMessage } from '../useResource';
import {
  type Entry,
  formatTime,
  labels,
  mergeStatus,
  nextSteps,
  paymentLabel,
  person,
  serviceName,
} from './bookings';

type Props = {
  entry?: Entry;
  loading: boolean;
  error: string;
  dismiss: () => void;
  reload: () => void;
};

function Progress({ status }: { status: BookingStatus }) {
  if (status === 'cancelled') {
    return (
      <Text accessibilityRole="alert" style={s.cancelled}>
        Booking cancelled
      </Text>
    );
  }
  const phases = ['pending', 'approved', 'completed'] as const;
  const current = phases.indexOf(status);
  return (
    <View
      style={s.progress}
      accessible
      accessibilityLabel={'Booking status, ' + labels[status]}
    >
      {phases.map((phase, index) => {
        const reached = index <= current;
        return (
          <View
            key={phase}
            style={[s.phase, { zIndex: phases.length - index }]}
          >
            {index > 0 && <View style={[s.line, reached && s.filled]} />}
            <View style={[s.dot, reached && s.filled]}>
              {reached && <CircleCheck color={colors.surface} size={18} />}
            </View>
            <Text style={[s.phaseLabel, index === current && s.current]}>
              {phase === 'pending' && current > 0 ? 'Requested' : labels[phase]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Contact({ entry }: { entry: Entry }) {
  const contact = person(entry);
  const dial = contact?.phone?.replace(/[\s().-]/g, '') || '';
  const canCall = /^\+?\d{3,15}$/.test(dial);
  const call = () =>
    Linking.openURL('tel:' + dial).catch(() => {
      Alert.alert('Could not open the phone app', contact?.phone);
    });
  return (
    <View style={s.contact}>
      <View style={s.contactInfo}>
        <Text style={s.label}>
          {entry.incoming ? 'Booked by' : 'Service provider'}
        </Text>
        <Text style={s.value}>{contact?.name || 'Contact unavailable'}</Text>
        {!!contact?.phone && (
          <Text selectable style={s.phone}>
            {contact.phone}
          </Text>
        )}
      </View>
      {canCall && (
        <Button
          title="Call"
          variant="secondary"
          onPress={call}
          icon={<Phone size={18} color={colors.primary} />}
        />
      )}
    </View>
  );
}

function Details({ entry }: { entry: Entry }) {
  const { booking } = entry;
  return (
    <View style={s.details}>
      <View style={s.service}>
        {booking.itemId &&
        'category' in booking.itemId &&
        booking.itemId.images?.length ? (
          <Thumbnail item={booking.itemId} size={64} />
        ) : null}
        <Text style={s.title}>{serviceName(booking)}</Text>
      </View>
      <Progress status={booking.status} />
      <View style={s.schedule}>
        <View style={s.row}>
          <Text style={s.label}>From</Text>
          <Text style={[s.value, s.right]}>
            {formatTime(booking.startDate)}
          </Text>
        </View>
        <View style={s.row}>
          <Text style={s.label}>Until</Text>
          <Text style={[s.value, s.right]}>{formatTime(booking.endDate)}</Text>
        </View>
        <View style={s.row}>
          <Text style={s.label}>{paymentLabel(booking)}</Text>
          <Text style={s.price}>{money(booking.totalAmount)}</Text>
        </View>
      </View>
      <Contact entry={entry} />
      <View>
        <Text style={s.label}>Booking ID</Text>
        <Text selectable style={s.reference}>
          {booking._id}
        </Text>
      </View>
    </View>
  );
}

const actionName = (status: BookingStatus, entry: Entry) => {
  if (status === 'approved') return 'Accept request';
  if (status === 'completed') return 'Mark work complete';
  return entry.incoming && entry.booking.status === 'pending'
    ? 'Decline request'
    : 'Cancel booking';
};

export function BookingDetails({
  entry,
  loading,
  error,
  dismiss,
  reload,
}: Props) {
  const insets = useSafeAreaInsets();
  const { user, mine, incoming } = useApp();
  const [saving, setSaving] = useState<BookingStatus>();
  const [failure, setFailure] = useState('');
  const busy = useRef(false);
  const close = () => {
    if (!busy.current) dismiss();
  };

  const change = async (status: BookingStatus) => {
    if (!entry || !user || busy.current || !nextSteps(entry).includes(status))
      return;
    const { booking } = entry;
    busy.current = true;
    setSaving(status);
    setFailure('');
    try {
      const saved = await api.put<Booking>(
        '/api/bookings/' + booking._id + '/status',
        { status },
        user.token,
      );
      if (saved._id !== booking._id || saved.status !== status)
        throw new Error('Refresh for the latest booking status.');
      const list = entry.incoming ? incoming : mine;
      list.update(rows => mergeStatus(rows, saved));
      const other = entry.incoming ? mine : incoming;
      if (other.data?.some(row => row._id === saved._id))
        other.update(rows => mergeStatus(rows, saved));
    } catch (reason) {
      setFailure(errorMessage(reason));
    } finally {
      busy.current = false;
      setSaving(undefined);
    }
  };

  const act = (status: BookingStatus) => {
    if (!entry || busy.current) return;
    if (status === 'approved') {
      change(status);
      return;
    }
    const title = actionName(status, entry);
    Alert.alert(
      title + '?',
      serviceName(entry.booking) + '\n' + formatTime(entry.booking.startDate),
      [
        { text: 'Go back', style: 'cancel' },
        {
          text: title,
          style: status === 'cancelled' ? 'destructive' : 'default',
          onPress: () => change(status),
        },
      ],
    );
  };

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
      animationType="slide"
    >
      <View
        style={[
          s.overlay,
          {
            paddingTop: insets.top + 12,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessible={false}
          onPress={close}
        />
        <View
          style={[s.sheet, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}
          accessibilityViewIsModal
        >
          <View style={s.heading}>
            <Text accessibilityRole="header" style={s.headingText}>
              Booking details
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close booking details"
              style={s.close}
              disabled={!!saving}
              onPress={close}
            >
              <X color={colors.text} size={23} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={s.body}
            refreshControl={
              <RefreshControl
                enabled={!saving}
                refreshing={loading && !!entry}
                onRefresh={reload}
              />
            }
          >
            {entry ? (
              <Details entry={entry} />
            ) : loading ? (
              <ActivityIndicator
                accessibilityLabel="Loading booking"
                color={colors.primary}
              />
            ) : (
              !error && (
                <Text style={s.label}>This booking could not be found.</Text>
              )
            )}
            {!!error && <Notice message={error} />}
            {!loading && (!entry || !!error) && (
              <Button title="Refresh" variant="secondary" onPress={reload} />
            )}
          </ScrollView>
          {!!failure && <Notice message={failure} />}
          {entry &&
            nextSteps(entry).map(status => (
              <Button
                key={status}
                title={actionName(status, entry)}
                variant={status === 'cancelled' ? 'text' : 'primary'}
                onPress={() => act(status)}
                disabled={loading || !!saving || !!error}
                loading={saving === status}
              />
            ))}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8,30,18,0.46)',
  },
  sheet: {
    maxWidth: 560,
    maxHeight: '100%',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 8,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
    gap: 6,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headingText: {
    flex: 1,
    fontSize: 16,
    color: colors.muted,
    fontWeight: '600',
  },
  close: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: -10,
  },
  body: { gap: 16, paddingBottom: 12 },
  details: { gap: 18 },
  service: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontSize: 24, fontWeight: '700', color: colors.text },
  progress: { flexDirection: 'row', paddingTop: 4 },
  phase: { flex: 1, alignItems: 'center', gap: 6 },
  phaseLabel: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  current: { color: colors.primary, fontWeight: '700' },
  line: {
    position: 'absolute',
    height: 2,
    top: 11,
    width: '100%',
    right: '50%',
    backgroundColor: colors.border,
  },
  dot: {
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.border,
  },
  filled: { backgroundColor: colors.primary },
  cancelled: { color: colors.error, fontSize: 16, fontWeight: '600' },
  schedule: {
    paddingVertical: 16,
    borderColor: colors.border,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  right: { textAlign: 'right', flexShrink: 1 },
  label: { color: colors.muted, fontSize: 15 },
  value: { color: colors.text, fontSize: 16, fontWeight: '600' },
  price: { fontSize: 20, fontWeight: '700', color: colors.text },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  contactInfo: { flex: 1, gap: 3 },
  phone: { color: colors.text, fontSize: 16 },
  reference: { color: colors.text, fontSize: 15, marginTop: 4 },
});
