export type Route =
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'bookings'
  | 'requests'
  | 'updates'
  | 'search'
  | 'machinery'
  | 'tools'
  | 'labor'
  | 'add-equipment';

export type Role = 'farmer' | 'service_provider' | 'laborer';

export interface Registration {
  name: string;
  phone: string;
  password: string;
  role: Role;
  location: string;
}

export interface Contact {
  _id: string;
  name: string;
  phone: string;
}

export interface Person extends Contact {
  location?: {
    city?: string;
    state?: string;
    address?: string;
    pincode?: string;
  };
  avatar?: string;
}

export interface Laborer extends Person {
  isAvailable?: boolean;
  dailyWage?: number;
  skills?: string[];
}

export interface User extends Person {
  role: Role;
  token: string;
  dailyWage?: number;
  isAvailable?: boolean;
}

export type WorkSettings = Partial<
  Pick<
    User,
    'dailyWage' | 'avatar' | 'isAvailable' | 'name' | 'phone' | 'location'
  >
> & { password?: string };

export type EquipmentStatus = 'Available' | 'Working' | 'Not Active';

export interface Equipment {
  _id: string;
  owner?: Contact | null;
  name: string;
  description: string;
  category: string;
  pricePerDay?: number;
  pricePerHour?: number;
  images?: string[];
  status: EquipmentStatus;
}

export type Bookable = Equipment | Laborer;
export type BookingStatus = 'pending' | 'approved' | 'completed' | 'cancelled';

export interface Booking {
  _id: string;
  seeker?: Contact | null;
  createdAt?: string;
  updatedAt?: string;
  itemType: 'Equipment' | 'User';
  itemId?: Bookable | null;
  provider?: Contact | null;
  startDate: string;
  endDate: string;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: 'pending' | 'paid' | 'failed';
}

export function rateFor(item: Bookable): {
  rate: number;
  unit: 'hour' | 'day';
} {
  if ('category' in item) {
    if (
      item.pricePerHour != null &&
      (item.pricePerHour > 0 || item.pricePerDay == null)
    ) {
      return { rate: item.pricePerHour, unit: 'hour' };
    }
    return { rate: item.pricePerDay ?? 500, unit: 'day' };
  }
  return { rate: item.dailyWage ?? 500, unit: 'day' };
}

export function money(amount: number) {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}
