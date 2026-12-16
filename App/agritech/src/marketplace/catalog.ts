import type { Bookable } from '../types';
import { avatars } from '../ui';

export type Category = 'machinery' | 'tools' | 'labor';

export const categories = [
  { kind: 'machinery', title: 'Machinery' },
  { kind: 'tools', title: 'Farm tools' },
  { kind: 'labor', title: 'Labour' },
] as const;

export function equipmentCatalog(category: string) {
  return category === 'Small Tool' ? 'tools' : 'machinery';
}

export function canBook(item: Bookable) {
  return 'category' in item
    ? item.status === 'Available' && !!item.owner?._id
    : item.isAvailable !== false;
}

export function matchesQuery(item: Bookable, query: string) {
  const fields =
    'category' in item
      ? [
          item.name,
          item.category,
          equipmentCatalog(item.category),
          item.description,
          item.owner?.name,
        ]
      : [
          item.name,
          item.location?.city,
          item.avatar,
          avatars.find(work => work.id === (item.avatar || 'default'))?.label,
          item.skills?.join(' '),
          'labour labor worker labourer laborer helper',
        ];
  const text = fields.join(' ').toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every(
      word =>
        text.includes(word) ||
        (word.length > 3 &&
          word.endsWith('s') &&
          text.includes(word.slice(0, -1))),
    );
}
