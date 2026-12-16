import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import type { Booking, Contact, Equipment, Laborer, User } from './types';
import { useResource } from './useResource';

function contact(person?: Contact | null) {
  if (!person?._id) return null;
  const { _id, name, phone } = person;
  return { _id, name, phone };
}

// The server populates itemId with an entire document. Keep only fields
// displayed by the app, especially for bookings that reference a User.
export function bookingSummary(row: Booking): Booking {
  const {
    _id,
    itemType,
    itemId,
    startDate,
    endDate,
    status,
    paymentStatus,
    totalAmount,
    createdAt,
    updatedAt,
  } = row;
  const item = !itemId
    ? null
    : 'category' in itemId
    ? {
        _id: itemId._id,
        name: itemId.name,
        category: itemId.category,
        description: itemId.description,
        images: itemId.images,
        status: itemId.status,
        pricePerDay: itemId.pricePerDay,
        pricePerHour: itemId.pricePerHour,
      }
    : {
        _id: itemId._id,
        name: itemId.name,
        phone: itemId.phone,
        avatar: itemId.avatar,
        dailyWage: itemId.dailyWage,
        location: { city: itemId.location?.city },
      };
  return {
    _id,
    itemType,
    itemId: item,
    provider: contact(row.provider),
    seeker: contact(row.seeker),
    startDate,
    endDate,
    status,
    paymentStatus,
    totalAmount,
    createdAt,
    updatedAt,
  };
}

function useHistory(endpoint: string, token?: string) {
  return useResource(
    useCallback(
      async (signal: AbortSignal) => {
        if (!token) return [];
        const list = await api.list<Booking>(endpoint, token, signal);
        return list.map(bookingSummary);
      },
      [endpoint, token],
    ),
    !!token,
  );
}

function loadEquipment(signal: AbortSignal) {
  return api.list<Equipment>('/api/equipment', undefined, signal);
}
async function loadLabor(signal: AbortSignal) {
  const workers = await api.list<Laborer>('/api/labor', undefined, signal);
  return workers.map(
    ({
      _id,
      name,
      phone,
      avatar,
      isAvailable,
      dailyWage,
      location,
      skills,
    }) => ({
      _id,
      name,
      phone,
      avatar,
      isAvailable,
      dailyWage,
      location: { city: location?.city },
      skills,
    }),
  );
}

// Keep results in memory across tabs. Reads are independent so a failed
// request doesn't prevent the rest of the catalogue from being usable.
export function useResources(user: User | null) {
  const equipment = useResource<Equipment[]>(loadEquipment);
  const labor = useResource<Laborer[]>(loadLabor);
  const mine = useHistory('/api/bookings/mybookings', user?.token);
  const incoming = useHistory('/api/bookings/myrequests', user?.token);
  const { reload: reloadEquipment } = equipment;
  const { reload: reloadLabor } = labor;
  const { reload: reloadMine } = mine;
  const { reload: reloadIncoming } = incoming;
  const refreshCatalog = useCallback(() => {
    reloadEquipment();
    reloadLabor();
  }, [reloadEquipment, reloadLabor]);

  const lastActive = useRef(Date.now());
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') lastActive.current = Date.now();
      if (state === 'active' && Date.now() - lastActive.current > 60000) {
        lastActive.current = Date.now();
        refreshCatalog();
        if (user) {
          reloadMine();
          reloadIncoming();
        }
      }
    });
    return () => sub.remove();
  }, [user, refreshCatalog, reloadMine, reloadIncoming]);

  return { equipment, labor, mine, incoming, refreshCatalog };
}
