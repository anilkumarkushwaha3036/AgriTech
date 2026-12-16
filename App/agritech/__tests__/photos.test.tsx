import React from 'react';
import { Image } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { API_ORIGIN } from '../src/config';
import { photoSources } from '../src/marketplace/photos';
import { Thumbnail } from '../src/marketplace/Thumbnail';
import type { Equipment } from '../src/types';

const link = 'https://ksagrotech.org/wp-content/uploads/2021/09/ks8500.jpg';

it('uses the original photo only when the URL matches the one in the listing', () => {
  const [local, remote] = photoSources([link]);
  expect(local).toEqual(require('../src/assets/equipment/ksa-8500.webp'));
  expect(remote).toEqual({ uri: link });
  expect(photoSources([link + '?v=2'])).toEqual([{ uri: link + '?v=2' }]);
});

it('accepts upload paths and remote image links without interpreting local file paths', () => {
  expect(
    photoSources([
      '',
      'file:///local.jpg',
      '/uploads/new pump.jpg',
      '//photos.example.org/1?a=2&amp;b=3',
    ]),
  ).toEqual([
    { uri: API_ORIGIN + '/uploads/new%20pump.jpg' },
    { uri: 'https://photos.example.org/1?a=2&b=3' },
  ]);
});

it('tries the next original photo on error and resets when the listing changes', async () => {
  const item: Equipment = {
    _id: 'one',
    category: 'Tractor',
    name: 'Tractor',
    description: '',
    status: 'Available',
    images: ['/uploads/one.jpg', '/uploads/two.jpg'],
  };
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(<Thumbnail item={item} size={92} />);
  });
  const image = () => tree.root.findByType(Image).props;
  expect(image().source.uri).toBe(API_ORIGIN + '/uploads/one.jpg');
  await act(async () => image().onError());
  expect(image().source.uri).toBe(API_ORIGIN + '/uploads/two.jpg');
  await act(async () =>
    tree.update(
      <Thumbnail item={{ ...item, images: ['/uploads/new.jpg'] }} size={92} />,
    ),
  );
  expect(image().source.uri).toBe(API_ORIGIN + '/uploads/new.jpg');
  await act(async () => tree.unmount());
});
