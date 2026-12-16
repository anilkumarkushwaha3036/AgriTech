import React, { memo, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { Bookable, Equipment } from '../types';
import { Avatar, colors } from '../ui';
import { equipmentCatalog } from './catalog';
import { photoSources } from './photos';
import { backgrounds, ServiceArt } from './ServiceArt';

type Props = { item: Bookable; size: number };

export const Thumbnail = memo(function ServiceThumbnail({ item, size }: Props) {
  if (!('category' in item)) return <Avatar id={item.avatar} size={size} />;
  return (
    <EquipmentPhoto key={JSON.stringify(item.images)} item={item} size={size} />
  );
});

function EquipmentPhoto({ item, size }: { item: Equipment; size: number }) {
  const photos = useMemo(() => photoSources(item.images), [item.images]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const source = photos[index];
  const kind = equipmentCatalog(item.category);
  return (
    <View
      style={[
        s.container,
        {
          width: size,
          height: size,
          backgroundColor: loaded ? colors.background : backgrounds[kind],
        },
      ]}
    >
      {!loaded && <ServiceArt size={size * 0.88} kind={kind} />}
      {source != null && (
        <Image
          key={index}
          accessible={false}
          source={source}
          resizeMode="contain"
          resizeMethod="resize"
          fadeDuration={0}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setIndex(index + 1);
          }}
          style={[s.image, { width: size, height: size }]}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  image: { position: 'absolute' },
  container: {
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
