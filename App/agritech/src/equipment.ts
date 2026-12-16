import { api } from './api';
import type { Equipment } from './types';

type Listing = {
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  price: string;
  unit: 'day' | 'hour';
};

export function createListing(draft: Listing, token: string) {
  const name = draft.name.trim();
  const category = draft.category.trim();
  const description = draft.description.trim();
  const image = draft.imageUrl.trim();
  const price = Number(draft.price);
  if (!name || !category || !description || !draft.price.trim()) {
    throw new Error('Please fill in all required fields.');
  }
  if (
    !/^\d+(\.\d{1,2})?$/.test(draft.price.trim()) ||
    !Number.isSafeInteger(Math.round(price * 100))
  ) {
    throw new Error(
      'Enter a non-negative price with up to two decimal places.',
    );
  }
  if (image && !/^https?:\/\/[^\s/?#]+(?:[/?#]\S*)?$/i.test(image)) {
    throw new Error(
      'Enter a valid image URL starting with https:// or http://.',
    );
  }
  return api.post<Equipment>(
    '/api/equipment',
    {
      name,
      category,
      description,
      ...(draft.unit === 'day'
        ? { pricePerDay: price }
        : { pricePerHour: price }),
      images: image ? [image] : [],
    },
    token,
  );
}
