import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useApp } from '../app';
import { colors } from '../ui';
import { categories, type Category } from './catalog';
import { backgrounds, ServiceArt } from './ServiceArt';

export function Categories({
  active,
  onSelect,
}: {
  active?: Category;
  onSelect: (kind?: Category) => void;
}) {
  const { width } = useWindowDimensions();
  const size = Math.min(112, (width - 76) / 3);
  return (
    <View style={s.categories}>
      {categories.map(({ kind, title }) => {
        const chosen = kind === active;
        return (
          <Pressable
            key={kind}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={{ selected: chosen }}
            onPress={() => onSelect(chosen ? undefined : kind)}
            android_ripple={{ color: '#00000010' }}
            style={[
              s.category,
              { backgroundColor: backgrounds[kind] },
              chosen && s.chosen,
            ]}
          >
            <ServiceArt kind={kind} size={size} />
            <Text style={s.title} adjustsFontSizeToFit numberOfLines={1}>
              {title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ListAction({ active }: { active?: Category }) {
  const { navigate } = useApp();
  if (active !== 'machinery' && active !== 'tools') return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => navigate('add-equipment')}
      style={s.action}
    >
      <Text style={s.link}>
        {active === 'tools' ? '+ List a tool' : '+ List equipment'}
      </Text>
    </Pressable>
  );
}
const s = StyleSheet.create({
  categories: { flexDirection: 'row', gap: 10 },
  category: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    overflow: 'hidden',
    paddingTop: 9,
    paddingBottom: 12,
    paddingHorizontal: 2,
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chosen: { borderColor: colors.primary },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.text,
  },
  action: { minHeight: 48, justifyContent: 'center' },
  link: { fontSize: 15, fontWeight: '700', color: colors.primary },
});
