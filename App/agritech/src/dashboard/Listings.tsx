import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import { api } from '../api';
import { useApp } from '../app';
import { createListing } from '../equipment';
import { money, rateFor, type Equipment, type EquipmentStatus } from '../types';
import { colors, Field, Notice } from '../ui';
import { Thumbnail } from '../marketplace/Thumbnail';
import { errorMessage } from '../useResource';
import { FormActions, styles, useEditorBack } from './shared';

type Category = readonly [value: string, label: string];
const machineryCategories: Category[] = [
  ['Tractor', 'Tractor'],
  ['Harvester', 'Harvester'],
  ['Thresher', 'Thresher'],
  ['Cultivator', 'Cultivator'],
  ['Other', 'Other'],
];
// The original daily and hourly forms send different casing to Express.
const dailyCategories: Category[] = [
  ['tractor', 'Tractor'],
  ['harvester', 'Harvester'],
  ['implement', 'Implement'],
  ['irrigation', 'Irrigation'],
  ['Small Tool', 'Small tool'],
  ['other', 'Other'],
];

type FormProps = {
  mode: 'tool' | 'machine' | 'marketplace';
  fromTools?: boolean;
  token: string;
  onSave: (item: Equipment) => void;
  onCancel?: () => void;
};

export function ListingForm({
  mode,
  fromTools,
  token,
  onSave,
  onCancel,
}: FormProps) {
  const { refreshCatalog } = useApp();
  const hourly = mode === 'machine';
  const categories = hourly ? machineryCategories : dailyCategories;
  const [category, setCategory] = useState(
    mode === 'tool' || fromTools ? 'Small Tool' : categories[0][0],
  );
  const [custom, setCustom] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const priceInput = useRef<TextInputInstance>(null);
  const detailsInput = useRef<TextInputInstance>(null);
  const submitting = useRef(false);
  useEditorBack(!!onCancel, () => {
    if (!submitting.current) onCancel?.();
  });
  const isTool = category === 'Small Tool';
  const isOther = category.toLowerCase() === 'other';

  async function save() {
    if (submitting.current) return;
    Keyboard.dismiss();
    const type = isOther ? custom.trim() : category;
    if (!type) return setError('Enter the type of equipment.');
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      const item = await createListing(
        {
          name,
          category: type,
          price,
          unit: hourly ? 'hour' : 'day',
          imageUrl: url,
          description:
            mode === 'marketplace'
              ? description
              : mode === 'tool'
              ? "Farmer's tool available for rent."
              : `High quality ${type} available for rent.`,
        },
        token,
      );
      refreshCatalog();
      onSave(item);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={styles.stack}>
      {mode !== 'tool' && (
        <View>
          <Text style={styles.label}>
            {hourly ? 'Machine type' : 'Category'}
          </Text>
          <View style={s.categories} accessibilityRole="radiogroup">
            {categories.map(([value, label]) => {
              const checked = category === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={label}
                  accessibilityState={{ checked, disabled: saving }}
                  disabled={saving}
                  onPress={() => {
                    Keyboard.dismiss();
                    setCategory(value);
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    s.category,
                    checked && styles.chosen,
                    pressed && styles.pressed,
                  ]}
                >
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
      )}
      {isOther && (
        <Field
          label="Equipment type"
          value={custom}
          editable={!saving}
          onChangeText={setCustom}
          placeholder="e.g. Seeder"
        />
      )}
      <Field
        label={isTool ? 'Tool name' : 'Name or model'}
        value={name}
        onChangeText={setName}
        editable={!saving}
        placeholder={isTool ? 'e.g. 5 HP water pump' : 'e.g. Mahindra 575 DI'}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => priceInput.current?.focus()}
      />
      <Field
        label={hourly ? 'Rent per hour (₹)' : 'Rent per day (₹)'}
        ref={priceInput}
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        editable={!saving}
        placeholder={isTool ? 'e.g. 150' : 'e.g. 800'}
        returnKeyType={mode === 'marketplace' ? 'next' : 'done'}
        onSubmitEditing={() => detailsInput.current?.focus()}
      />
      {mode === 'marketplace' && (
        <Field
          label="Short description"
          ref={detailsInput}
          value={description}
          editable={!saving}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
          placeholder="Condition and what’s included"
        />
      )}
      <Field
        label="Photo link (optional)"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!saving}
        keyboardType="url"
        returnKeyType="done"
        placeholder="https://example.com/photo.jpg"
      />
      <FormActions
        title="Publish listing"
        onSave={save}
        onCancel={onCancel}
        saving={saving}
        error={error}
      />
    </View>
  );
}

const statuses: EquipmentStatus[] = ['Available', 'Working', 'Not Active'];
const tools = {
  Available: 'Available',
  Working: 'Rented out',
  'Not Active': 'Hidden',
};
const machines = {
  Available: 'Available',
  Working: 'Working',
  'Not Active': 'Not active',
};

type ListingProps = {
  item: Equipment;
  token: string;
  onChange: (item: Equipment) => void;
};

export function ListingCard({ item, token, onChange }: ListingProps) {
  const { refreshCatalog } = useApp();
  const [pending, setPending] = useState<EquipmentStatus>();
  const [error, setError] = useState('');
  const { rate, unit } = rateFor(item);
  const labels = item.category === 'Small Tool' ? tools : machines;

  async function changeStatus(status: EquipmentStatus) {
    if (pending || status === item.status) return;
    setPending(status);
    setError('');
    try {
      const updated = await api.put<Equipment>(
        `/api/equipment/${item._id}/status`,
        { status },
        token,
      );
      onChange(updated);
      refreshCatalog();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(undefined);
    }
  }

  return (
    <View style={s.listing}>
      <View style={styles.row}>
        <Thumbnail item={item} size={74} />
        <View style={s.details}>
          <Text style={s.itemName}>{item.name}</Text>
          <Text style={s.categoryName}>{item.category}</Text>
          <Text style={s.price}>
            {money(rate)} / {unit}
          </Text>
        </View>
      </View>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={`Availability for ${item.name}`}
        style={s.toggle}
      >
        {statuses.map(status => {
          const checked = status === (item.status || 'Available');
          return (
            <Pressable
              key={status}
              accessibilityRole="radio"
              accessibilityState={{
                checked,
                disabled: !!pending,
                busy: pending === status,
              }}
              accessibilityLabel={`${item.name}, ${labels[status]}`}
              disabled={!!pending}
              onPress={() => changeStatus(status)}
              style={({ pressed }) => [
                s.status,
                checked && s[status],
                pressed && styles.pressed,
              ]}
            >
              {pending === status ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={[styles.optionText, checked && s.activeLabel]}>
                  {labels[status]}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {!!error && <Notice message={error} />}
    </View>
  );
}

const s = StyleSheet.create({
  categories: { marginTop: 8, flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  category: { paddingHorizontal: 13 },
  listing: {
    gap: 14,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  details: { flex: 1, gap: 3 },
  categoryName: {
    fontSize: 14,
    color: colors.muted,
    textTransform: 'capitalize',
  },
  itemName: { fontSize: 18, fontWeight: '600', color: colors.text },
  price: { fontSize: 16, fontWeight: '700', color: colors.primary },
  toggle: {
    flexDirection: 'row',
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  status: {
    minHeight: 48,
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 6,
    justifyContent: 'center',
    borderRadius: 13,
  },
  activeLabel: { color: colors.text, fontWeight: '700' },
  Available: { backgroundColor: colors.light },
  Working: { backgroundColor: '#FBEACA' },
  'Not Active': { backgroundColor: '#E0E6E1' },
});
