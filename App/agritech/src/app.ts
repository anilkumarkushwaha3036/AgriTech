import { createContext, useContext } from 'react';
import type {
  Bookable,
  Booking,
  Laborer,
  Equipment,
  Registration,
  Route,
  User,
  WorkSettings,
} from './types';
import type { useResource } from './useResource';

export type ListResource<T> = ReturnType<typeof useResource<T[]>>;

export interface AppActions {
  user: User | null;
  mine: ListResource<Booking>;
  incoming: ListResource<Booking>;
  labor: ListResource<Laborer>;
  equipment: ListResource<Equipment>;
  refreshCatalog(): void;
  navigate(route: Route, query?: string): void;
  back(): void;
  book(item: Bookable): void;
  login(phone: string, password: string): Promise<void>;
  register(data: Registration): Promise<void>;
  updateProfile(data: WorkSettings): Promise<User>;
  logout(): Promise<void>;
}

export const AppContext = createContext<AppActions | null>(null);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('AppContext is missing');
  }
  return context;
}
