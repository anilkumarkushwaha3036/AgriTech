import React, { useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import { Clock, Minus, Plus } from '../icons';
import { colors, Notice } from '../ui';

type Props = {
  start: Date;
  setStart: (start: Date) => void;
  amount: string;
  setAmount: (value: string) => void;
  unit: 'hour' | 'day';
  locked: boolean;
};

function dateLabel(start: Date) {
  const now = new Date();
  if (start.toDateString() === now.toDateString()) return 'Today';
  now.setDate(now.getDate() + 1);
  if (start.toDateString() === now.toDateString()) return 'Tomorrow';
  return start.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year:
      start.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

export function timeLabel(start: Date) {
  return start
    .toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase();
}

export function Schedule({
  start,
  setStart,
  amount,
  setAmount,
  unit,
  locked,
}: Props) {
  const [pickerError, setPickerError] = useState('');
  const duration = Number(amount);
  function open(mode: 'date' | 'time') {
    Keyboard.dismiss();
    setPickerError('');
    DateTimePickerAndroid.open({
      value: start,
      mode,
      minimumDate: mode === 'date' ? new Date() : undefined,
      positiveButton: { textColor: colors.primary },
      onValueChange: (_, value) => {
        // Preserve the other half of the selection across native picker versions.
        const next = new Date(start.getTime());
        if (mode === 'date')
          next.setFullYear(
            value.getFullYear(),
            value.getMonth(),
            value.getDate(),
          );
        else next.setHours(value.getHours(), value.getMinutes(), 0, 0);
        setStart(next);
      },
      onError: () =>
        setPickerError('Could not open the picker. Please try again.'),
    });
  }
  return (
    <View style={s.section}>
      <Text style={s.heading}>Start date and time</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          mode="datetime"
          display="compact"
          themeVariant="light"
          value={start}
          minimumDate={new Date()}
          disabled={locked}
          accentColor={colors.primary}
          onValueChange={(_, value) => setStart(value)}
        />
      ) : (
        <View style={s.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose date"
            accessibilityValue={{ text: start.toDateString() }}
            disabled={locked}
            onPress={() => open('date')}
            style={s.select}
            android_ripple={{ color: colors.border }}
          >
            <CalendarDays size={20} color={colors.primary} />
            <Text style={s.value}>{dateLabel(start)}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose time"
            accessibilityValue={{ text: timeLabel(start) }}
            disabled={locked}
            onPress={() => open('time')}
            style={s.select}
            android_ripple={{ color: colors.border }}
          >
            <Clock size={20} color={colors.primary} />
            <Text style={s.value}>{timeLabel(start)}</Text>
          </Pressable>
        </View>
      )}
      {!!pickerError && <Notice message={pickerError} />}
      <View style={s.row}>
        <Text style={s.heading}>Duration in {unit}s</Text>
        <View style={s.counter}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease duration"
            disabled={locked || !(duration > 1)}
            onPress={() => setAmount(String(duration - 1))}
            style={s.step}
            android_ripple={{ color: colors.border }}
          >
            <Minus
              size={21}
              color={duration > 1 ? colors.primary : colors.muted}
            />
          </Pressable>
          <TextInput
            accessibilityLabel="Booking duration"
            value={amount}
            editable={!locked}
            keyboardType="number-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
            onChangeText={setAmount}
            style={s.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase duration"
            disabled={locked || duration >= 999999}
            onPress={() => setAmount(String((duration || 0) + 1))}
            style={s.step}
            android_ripple={{ color: colors.border }}
          >
            <Plus size={21} color={colors.primary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  section: { gap: 12 },
  heading: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  select: {
    flexBasis: 123,
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    minHeight: 50,
    overflow: 'hidden',
  },
  value: { color: colors.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  counter: {
    borderRadius: 12,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  step: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    color: colors.text,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
});
