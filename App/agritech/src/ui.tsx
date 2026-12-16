import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import {
  CircleAlert,
  CircleCheck,
  Droplet,
  Leaf,
  Pickaxe,
  Scissors,
  Sprout,
  User,
} from './icons';

export const colors = {
  primary: '#146343',
  light: '#DFF3E6',
  gold: '#AF5C0A',
  text: '#172B23',
  muted: '#52665C',
  border: '#DDE6DF',
  surface: '#FFFFFF',
  background: '#F6F8F5',
  error: '#B42318',
};

export const avatars = [
  { id: 'default', icon: User, label: 'General Helper', color: '#4B5563' },
  { id: 'sower', icon: Sprout, label: 'Sowing', color: colors.primary },
  {
    id: 'irrigator',
    icon: Droplet,
    label: 'Irrigation',
    color: '#3B82F6',
  },
  { id: 'digger', icon: Pickaxe, label: 'Land Digger', color: '#8B5CF6' },
  { id: 'pruner', icon: Scissors, label: 'Pruning', color: '#AF3E37' },
  {
    id: 'plantation',
    icon: Leaf,
    label: 'Plantation',
    color: colors.gold,
  },
];

type Styled = { style?: StyleProp<ViewStyle> };

export function Avatar({ id, size = 50 }: { id?: string; size?: number }) {
  const {
    icon: Icon,
    color,
    label,
  } = avatars.find(item => item.id === id) || avatars[0];
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color + '1A',
        },
      ]}
    >
      <Icon color={color} size={size / 2} strokeWidth={2.4} />
    </View>
  );
}

type ButtonProps = Styled & {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text';
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
}: ButtonProps) {
  const color = variant === 'primary' ? colors.surface : colors.primary;
  const inactive = !!(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.center,
        styles.button,
        styles[variant],
        style,
        pressed && styles.pressed,
        inactive && styles.disabled,
      ]}
    >
      {loading ? <ActivityIndicator color={color} size="small" /> : icon}
      <Text style={[styles.buttonTitle, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  style,
  ref,
  onFocus,
  onBlur,
  ...input
}: TextInputProps & {
  label: string;
  error?: string;
  ref?: React.Ref<TextInputInstance>;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        ref={ref}
        placeholderTextColor="#828C96"
        selectionColor={colors.primary}
        {...input}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          input.multiline && styles.multiline,
          style,
          focused && styles.focused,
          !!error && styles.invalid,
        ]}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

export function Notice({
  message,
  success = false,
}: {
  message: string;
  success?: boolean;
}) {
  if (!message) return null;
  const Icon = success ? CircleCheck : CircleAlert;
  const color = success ? colors.primary : colors.error;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.notice, success && styles.success]}
    >
      <Icon size={19} color={color} />
      <Text style={[styles.message, { color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 48,
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    gap: 8,
  },
  primary: { backgroundColor: colors.primary },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderWidth: 1,
  },
  text: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.58 },
  pressed: { opacity: 0.78 },
  buttonTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
    color: colors.text,
  },
  input: {
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.text,
    borderColor: '#D4DCD7',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  focused: {
    borderColor: colors.primary,
    backgroundColor: '#F2FAF4',
  },
  invalid: { borderColor: colors.error },
  error: { fontSize: 13, color: colors.error, marginTop: 5 },
  notice: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF0EF',
    flexDirection: 'row',
    gap: 8,
  },
  success: { backgroundColor: '#E8F5E9' },
  message: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
