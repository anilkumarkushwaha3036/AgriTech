import React, { useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import { useApp } from '../app';
import { CircleCheck, HardHat, Sprout, Tractor } from '../icons';
import type { Role } from '../types';
import { Button, colors, Field, Notice } from '../ui';
import { PasswordField, styles } from '../dashboard/shared';
import { errorMessage } from '../useResource';

const roles = [
  { role: 'farmer', title: 'Farmer', icon: Sprout },
  { role: 'service_provider', title: 'Provider', icon: Tractor },
  { role: 'laborer', title: 'Labourer', icon: HardHat },
] as const;

function RolePicker({
  value,
  onChange,
  disabled,
}: {
  value?: Role;
  onChange: (role: Role) => void;
  disabled: boolean;
}) {
  return (
    <View>
      <Text style={styles.label}>I am a</Text>
      <View accessibilityRole="radiogroup" style={s.roles}>
        {roles.map(({ role, title, icon: Icon }) => {
          const checked = role === value;
          return (
            <Pressable
              key={role}
              accessibilityRole="radio"
              accessibilityLabel={title}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={() => {
                Keyboard.dismiss();
                onChange(role);
              }}
              style={({ pressed }) => [
                styles.option,
                s.role,
                checked && styles.chosen,
                pressed && styles.pressed,
              ]}
            >
              <Icon size={25} color={checked ? colors.primary : colors.muted} />
              <Text style={[styles.optionText, checked && styles.chosenText]}>
                {title}
              </Text>
              {checked && (
                <CircleCheck style={s.check} size={16} color={colors.primary} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function AuthForm({ registering }: { registering: boolean }) {
  const { login, register, navigate } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>();
  const [location, setLocation] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const phoneInput = useRef<TextInputInstance>(null);
  const locationInput = useRef<TextInputInstance>(null);
  const passwordInput = useRef<TextInputInstance>(null);
  const content = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const submitting = useRef(false);

  async function submit() {
    if (submitting.current) return;
    Keyboard.dismiss();
    if (registering && !role) {
      setError('Choose Farmer, Provider or Labourer.');
      content.current?.scrollTo({ y: 0 });
      return;
    }
    if (registering && !name.trim()) return setError('Enter your full name.');
    if (!phone.trim()) return setError('Enter your mobile number.');
    if (registering && !location.trim())
      return setError('Enter your village or town.');
    if (!password) return setError('Enter your password.');
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      if (registering && role) {
        await register({
          name: name.trim(),
          phone: phone.trim(),
          role,
          location: location.trim(),
          password,
        });
      } else {
        await login(phone.trim(), password);
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  const link = registering ? 'Sign in' : 'Create account';
  return (
    <ScrollView
      ref={content}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, s.form]}
    >
      {registering && (
        <>
          <RolePicker
            value={role}
            disabled={pending}
            onChange={next => {
              setRole(next);
              setError('');
            }}
          />
          {!role && !!error && <Notice message={error} />}
          <Field
            label="Full name"
            autoComplete="name"
            autoCapitalize="words"
            value={name}
            onChangeText={setName}
            editable={!pending}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => phoneInput.current?.focus()}
          />
        </>
      )}
      <Field
        ref={phoneInput}
        label="Mobile number"
        keyboardType="phone-pad"
        autoComplete={registering ? 'tel' : 'username'}
        value={phone}
        editable={!pending}
        onChangeText={setPhone}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() =>
          (registering ? locationInput : passwordInput).current?.focus()
        }
      />
      {registering && (
        <Field
          ref={locationInput}
          label="Village or town"
          autoCapitalize="words"
          value={location}
          editable={!pending}
          onChangeText={setLocation}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordInput.current?.focus()}
        />
      )}
      <PasswordField
        ref={passwordInput}
        label={registering ? 'Create password' : 'Password'}
        autoComplete={registering ? 'new-password' : 'current-password'}
        value={password}
        editable={!pending}
        onChangeText={setPassword}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      {(!registering || role) && !!error && <Notice message={error} />}
      <Button
        title={registering ? 'Create account' : 'Sign in'}
        onPress={submit}
        loading={pending}
        style={s.submit}
      />
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={link}
        disabled={pending}
        onPress={() => navigate(registering ? 'login' : 'register')}
        style={({ pressed }) => [s.link, pressed && styles.pressed]}
      >
        <Text style={styles.caption}>
          {registering ? 'Already registered?' : 'New to AgriTech?'}
        </Text>
        <Text style={s.linkLabel}>{link}</Text>
      </Pressable>
    </ScrollView>
  );
}

export function Login() {
  return <AuthForm registering={false} />;
}

export function Register() {
  return <AuthForm registering />;
}

const s = StyleSheet.create({
  form: { maxWidth: 520, gap: 16, paddingTop: 20 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  role: {
    flexGrow: 1,
    flexBasis: 80,
    paddingHorizontal: 4,
    gap: 7,
    minHeight: 84,
  },
  check: { position: 'absolute', right: 5, top: 5 },
  submit: { marginTop: 4 },
  link: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  linkLabel: { color: colors.primary, fontSize: 16, fontWeight: '700' },
});
