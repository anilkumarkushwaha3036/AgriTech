import React, { useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Phone from 'lucide-react-native/icons/phone';
import { useApp } from '../app';
import { LogOut, MapPin, Pencil, X } from '../icons';
import type { User } from '../types';
import { Avatar, Button, colors, Field } from '../ui';
import { errorMessage } from '../useResource';
import { FormActions, PasswordField, styles } from './shared';

const roleLabels = {
  farmer: 'Farmer',
  service_provider: 'Service provider',
  laborer: 'Labourer',
};

export function AccountHeader({
  user,
  edit,
  disabled,
}: {
  user: User;
  edit: () => void;
  disabled: boolean;
}) {
  const { logout } = useApp();
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase();
  const signOut = () =>
    Alert.alert('Sign out of AgriTech?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          logout();
        },
      },
    ]);
  return (
    <View style={s.header}>
      <View style={[styles.row, s.between]}>
        <Text style={s.heading} accessibilityRole="header">
          Profile
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={signOut}
          style={({ pressed }) => [s.action, pressed && styles.pressed]}
        >
          <LogOut size={18} color={colors.muted} />
          <Text style={styles.caption}>Sign out</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        {user.role === 'laborer' ? (
          <Avatar id={user.avatar} size={58} />
        ) : (
          <View style={s.initials}>
            <Text style={s.letters}>{initials}</Text>
          </View>
        )}
        <View style={s.identity}>
          <Text style={s.name}>{user.name}</Text>
          <Text style={styles.caption}>{roleLabels[user.role]}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit account"
          disabled={disabled}
          onPress={edit}
          style={({ pressed }) => [s.action, pressed && styles.pressed]}
        >
          <Pencil size={17} color={colors.primary} />
          <Text style={s.edit}>Edit</Text>
        </Pressable>
      </View>
      <View style={styles.row}>
        <Phone size={19} color={colors.muted} />
        <Text selectable style={[s.info, styles.grow]}>
          {user.phone}
        </Text>
      </View>
      {user.location?.city ? (
        <View style={styles.row}>
          <MapPin size={19} color={colors.muted} />
          <Text style={[s.info, styles.grow]}>{user.location.city}</Text>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={edit}
          disabled={disabled}
          style={({ pressed }) => [
            styles.row,
            s.addVillage,
            pressed && styles.pressed,
          ]}
        >
          <MapPin size={19} color={colors.primary} />
          <Text style={s.edit}>Add your village</Text>
        </Pressable>
      )}
    </View>
  );
}

export function AccountEditor({
  user,
  close,
  villageFirst,
}: {
  user: User;
  close: () => void;
  villageFirst: boolean;
}) {
  const { updateProfile } = useApp();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [village, setVillage] = useState(user.location?.city ?? '');
  const [changingPassword, setChangingPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const villageInput = useRef<TextInputInstance>(null);
  const confirmInput = useRef<TextInputInstance>(null);
  const phoneInput = useRef<TextInputInstance>(null);

  const dismiss = () => {
    if (!saving) {
      Keyboard.dismiss();
      close();
    }
  };

  async function save() {
    if (saving) return;
    Keyboard.dismiss();
    if (!name.trim()) return setError('Enter your full name.');
    if (!phone.trim()) return setError('Enter your mobile number.');
    const city = village.trim();
    if (!city && (user.location?.city || villageFirst))
      return setError('Enter your village or town.');
    if (changingPassword && (!password || password !== repeat)) {
      return setError('Enter the same new password in both fields.');
    }
    // Login may omit a saved village. Only submit fields the user changed.
    const changes = {
      ...(name.trim() !== user.name && { name: name.trim() }),
      ...(phone.trim() !== user.phone && { phone: phone.trim() }),
      ...(city && city !== user.location?.city && { location: { city } }),
      ...(changingPassword && { password }),
    };
    if (!Object.keys(changes).length) return close();
    setError('');
    setSaving(true);
    try {
      await updateProfile(changes);
      close();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  const locationField = (
    <Field
      label="Village or town"
      value={village}
      onChangeText={setVillage}
      editable={!saving}
      autoCapitalize="words"
      ref={villageInput}
      returnKeyType="done"
    />
  );
  return (
    <Modal
      transparent
      animationType="slide"
      onRequestClose={dismiss}
      onShow={() => {
        if (villageFirst) villageInput.current?.focus();
      }}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView
        style={[s.backdrop, { paddingTop: insets.top + 12 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessible={false}
          onPress={dismiss}
        />
        <View style={s.sheet} accessibilityViewIsModal>
          <View style={[s.sheetTitle, styles.row, s.between]}>
            <Text accessibilityRole="header" style={styles.section}>
              Edit account
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close editor"
              disabled={saving}
              style={s.close}
              onPress={dismiss}
            >
              <X size={23} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[
              styles.content,
              styles.stack,
              { paddingBottom: Math.max(insets.bottom + 12, 20) },
            ]}
          >
            {villageFirst && locationField}
            <Field
              label="Full name"
              autoCapitalize="words"
              autoComplete="name"
              value={name}
              onChangeText={setName}
              editable={!saving}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => phoneInput.current?.focus()}
            />
            <Field
              ref={phoneInput}
              label="Mobile number"
              value={phone}
              editable={!saving}
              keyboardType="phone-pad"
              autoComplete="tel"
              onChangeText={setPhone}
              returnKeyType={villageFirst ? 'done' : 'next'}
              onSubmitEditing={() => {
                if (!villageFirst) villageInput.current?.focus();
              }}
            />
            {!villageFirst && locationField}
            <Button
              variant="text"
              title={
                changingPassword ? 'Keep current password' : 'Change password'
              }
              style={s.passwordLink}
              disabled={saving}
              onPress={() => {
                setError('');
                setPassword('');
                setRepeat('');
                setChangingPassword(!changingPassword);
              }}
            />
            {changingPassword && (
              <>
                <PasswordField
                  label="New password"
                  autoComplete="new-password"
                  value={password}
                  onChangeText={setPassword}
                  editable={!saving}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => confirmInput.current?.focus()}
                />
                <PasswordField
                  label="Confirm new password"
                  autoComplete="new-password"
                  ref={confirmInput}
                  value={repeat}
                  onChangeText={setRepeat}
                  editable={!saving}
                  returnKeyType="done"
                  onSubmitEditing={save}
                />
              </>
            )}
            <FormActions
              title="Save changes"
              onSave={save}
              saving={saving}
              error={error}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  header: {
    gap: 14,
    paddingBottom: 22,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  between: { justifyContent: 'space-between' },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.6,
    flexShrink: 1,
  },
  action: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    height: 58,
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    backgroundColor: '#D9EFE2',
  },
  letters: { fontWeight: '700', fontSize: 21, color: colors.primary },
  identity: { flex: 1, gap: 3 },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  info: { fontSize: 16, lineHeight: 22, color: colors.text },
  edit: { fontWeight: '600', fontSize: 16, color: colors.primary },
  addVillage: { minHeight: 48, marginVertical: -10 },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'rgba(8,26,16,0.44)',
  },
  sheet: {
    maxHeight: '100%',
    width: '100%',
    maxWidth: 580,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  sheetTitle: { paddingTop: 10, paddingLeft: 20, paddingRight: 8 },
  close: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordLink: { alignSelf: 'flex-start', paddingHorizontal: 0 },
});
