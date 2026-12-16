import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useApp } from '../app';
import { type Bookable, money, rateFor } from '../types';
import { avatars, colors } from '../ui';
import { canBook } from './catalog';
import { Thumbnail } from './Thumbnail';

export const ListingCard = React.memo(function ServiceListing({
  item,
}: {
  item: Bookable;
}) {
  const { book } = useApp();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 370 || fontScale > 1.1;
  const { rate, unit } = rateFor(item);
  const available = canBook(item);
  const price = money(rate);
  const isMachine = 'category' in item;
  const description = isMachine
    ? [
        item.category === 'Small Tool' ? 'Tool' : item.category,
        item.owner?.name,
      ]
    : [
        avatars.find(avatar => avatar.id === item.avatar)?.label ||
          'Farm worker',
        item.location?.city,
      ];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !available }}
      accessibilityLabel={`${available ? 'Book' : 'Unavailable'} ${
        item.name
      }, ${description.filter(Boolean).join(', ')}, ${price} per ${unit}`}
      disabled={!available}
      onPress={() => book(item)}
      android_ripple={{ color: colors.light }}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <Thumbnail item={item} size={compact ? 74 : 92} />
      <View style={s.content}>
        <Text style={s.name} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={s.meta} numberOfLines={2}>
          {description.filter(Boolean).join(' · ')}
        </Text>
        <View style={s.actions}>
          <Text style={s.price}>
            {price}
            <Text style={s.unit}> / {unit}</Text>
          </Text>
          {available ? (
            <View style={s.book}>
              <Text style={s.bookLabel}>Book</Text>
            </View>
          ) : (
            <Text style={s.inactive}>Unavailable</Text>
          )}
        </View>
      </View>
    </Pressable>
  );
});

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 15,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pressed: { backgroundColor: colors.background },
  content: { flex: 1, gap: 3 },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
  },
  meta: { fontSize: 14, lineHeight: 20, color: colors.muted },
  actions: {
    marginTop: 5,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { fontSize: 18, fontWeight: '700', color: colors.text },
  unit: { fontSize: 14, fontWeight: '500', color: colors.muted },
  book: {
    minWidth: 84,
    minHeight: 42,
    paddingHorizontal: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 24,
  },
  bookLabel: { fontSize: 16, fontWeight: '700', color: colors.surface },
  inactive: { fontSize: 14, fontWeight: '600', color: colors.error },
});
