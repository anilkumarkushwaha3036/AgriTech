import React, { useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useApp } from '../app';
import { Pencil } from '../icons';
import { money, type User } from '../types';
import { Avatar, avatars, Button, colors, Field, Notice } from '../ui';
import { errorMessage } from '../useResource';
import { FormActions, SectionTitle, styles, useEditorBack } from './shared';

export function LaborDashboard({ user }: { user: User }) {
  const { updateProfile } = useApp();
  const [editing, setEditing] = useState(user.dailyWage == null);
  const [wage, setWage] = useState(String(user.dailyWage ?? ''));
  const [selected, setSelected] = useState(user.avatar || 'default');
  const [available, setAvailable] = useState(user.isAvailable ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const current = avatars.find(item => item.id === user.avatar) ?? avatars[0];

  function edit() {
    setWage(String(user.dailyWage ?? ''));
    setSelected(user.avatar || 'default');
    setAvailable(user.isAvailable ?? true);
    setEditing(true);
    setError('');
  }
  function cancel() {
    if (submitting.current) return;
    setEditing(false);
    setError('');
  }
  useEditorBack(editing, cancel);

  async function save(isAvailable: boolean) {
    if (submitting.current) return;
    Keyboard.dismiss();
    if (
      editing &&
      (!/^\d+$/.test(wage.trim()) || !Number.isSafeInteger(Number(wage)))
    ) {
      return setError('Enter your daily wage in whole rupees.');
    }
    setError('');
    submitting.current = true;
    setBusy(true);
    try {
      await updateProfile(
        editing
          ? { dailyWage: Number(wage), avatar: selected, isAvailable }
          : { isAvailable },
      );
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err));
      if (!editing) setAvailable(user.isAvailable ?? true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const toggle = (next: boolean) => {
    setAvailable(next);
    if (!editing) save(next);
  };
  const active = editing || busy ? available : user.isAvailable ?? true;

  return (
    <View style={styles.stack}>
      <SectionTitle>Work details</SectionTitle>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Available for work"
        accessibilityState={{ checked: active, disabled: busy, busy }}
        disabled={busy}
        onPress={() => toggle(!active)}
        style={({ pressed }) => [
          styles.row,
          s.switchRow,
          active && s.enabled,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[s.switchLabel, styles.grow]}>
          {active ? 'Available for work' : 'Not available for work'}
        </Text>
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <Switch
            accessible={false}
            trackColor={{ true: colors.primary }}
            thumbColor={colors.surface}
            value={active}
            disabled={busy}
          />
        </View>
      </Pressable>
      {editing ? (
        <>
          <Field
            label="Daily wage (₹)"
            keyboardType="number-pad"
            value={wage}
            editable={!busy}
            onChangeText={setWage}
            placeholder="e.g. 500"
          />
          <View>
            <Text style={styles.label}>Your work</Text>
            <View accessibilityRole="radiogroup" style={s.options}>
              {avatars.map(({ id, label }) => {
                const checked = selected === id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked, disabled: busy }}
                    disabled={busy}
                    onPress={() => {
                      Keyboard.dismiss();
                      setSelected(id);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      s.avatar,
                      checked && styles.chosen,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Avatar id={id} size={38} />
                    <Text
                      style={[styles.optionText, checked && styles.chosenText]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <FormActions
            title="Save work details"
            error={error}
            saving={busy}
            onSave={() => save(available)}
            onCancel={cancel}
          />
        </>
      ) : (
        <>
          <View style={[styles.row, s.rate]}>
            <Text style={styles.caption}>{current.label}</Text>
            <Text style={s.wage}>
              {user.dailyWage == null
                ? 'Wage not set'
                : `${money(user.dailyWage)} / day`}
            </Text>
          </View>
          {!!error && <Notice message={error} />}
          <Button
            title="Edit work details"
            variant="secondary"
            disabled={busy}
            icon={<Pencil color={colors.primary} size={18} />}
            onPress={edit}
          />
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  switchRow: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#E6EBE7',
    minHeight: 60,
  },
  enabled: { backgroundColor: colors.light },
  switchLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  options: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatar: {
    flexBasis: '28%',
    minWidth: 82,
    flexGrow: 1,
    gap: 6,
    paddingHorizontal: 4,
  },
  rate: { justifyContent: 'space-between', flexWrap: 'wrap' },
  wage: { fontSize: 18, fontWeight: '700', color: colors.text },
});
