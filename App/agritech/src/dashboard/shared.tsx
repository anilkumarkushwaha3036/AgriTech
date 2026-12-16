import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { Button, colors, Field, Notice } from '../ui';

export function useEditorBack(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      Keyboard.dismiss();
      close();
      return true;
    });
    return () => listener.remove();
  }, [active, close]);
}

type PasswordProps = TextInputProps & {
  label: string;
  ref?: React.Ref<TextInputInstance>;
};

export function PasswordField(props: PasswordProps) {
  const [revealed, setRevealed] = useState(false);
  const Icon = revealed ? EyeOff : Eye;
  return (
    <View>
      <Field
        {...props}
        secureTextEntry={!revealed}
        autoCapitalize="none"
        autoCorrect={false}
        style={local.password}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
        style={local.eye}
        disabled={props.editable === false}
        onPress={() => setRevealed(current => !current)}
      >
        <Icon size={21} color={colors.muted} />
      </Pressable>
    </View>
  );
}

export function Feedback({
  error,
  loading,
  reload,
}: {
  error: string;
  loading: boolean;
  reload: () => void;
}) {
  if (error) {
    return (
      <View>
        <Notice message={error} />
        <Button variant="text" title="Try again" onPress={reload} />
      </View>
    );
  }
  return loading ? <ActivityIndicator color={colors.primary} /> : null;
}

export function FormActions({
  title,
  onSave,
  onCancel,
  saving,
  error,
}: {
  title: string;
  onSave: () => void;
  onCancel?: () => void;
  saving: boolean;
  error: string;
}) {
  return (
    <>
      {!!error && <Notice message={error} />}
      <View style={styles.row}>
        {!!onCancel && (
          <Button
            title="Cancel"
            variant="text"
            disabled={saving}
            onPress={onCancel}
          />
        )}
        <Button
          title={title}
          loading={saving}
          onPress={onSave}
          style={styles.grow}
        />
      </View>
    </>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

const local = StyleSheet.create({
  password: { paddingRight: 56 },
  eye: {
    position: 'absolute',
    bottom: 0,
    right: 2,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const styles = StyleSheet.create({
  content: {
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  section: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  caption: { fontSize: 15, lineHeight: 21, color: colors.muted },
  grow: { flex: 1 },
  stack: { gap: 16 },
  divider: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 16 },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  chosen: { backgroundColor: '#E0F2E8', borderColor: colors.primary },
  optionText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  chosenText: { color: colors.primary, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
