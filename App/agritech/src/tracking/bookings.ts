import type { Booking, BookingStatus } from '../types';

export type Mode = 'mine' | 'incoming' | 'updates';
export type Entry = { booking: Booking; incoming: boolean };
export type Section = { title: string; data: Entry[] };

export const labels: Record<BookingStatus, string> = {
  pending: 'Pending',
  approved: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const paymentLabels = {
  pending: 'Payment pending',
  paid: 'Paid',
  failed: 'Payment failed',
};

export function paymentLabel(booking: Booking) {
  if (!booking.totalAmount) return 'No charge';
  return paymentLabels[booking.paymentStatus];
}

export function serviceName(booking: Booking) {
  return (
    booking.itemId?.name ||
    (booking.itemType === 'User' ? 'Farm labour' : 'Equipment')
  );
}

export function person({ booking, incoming }: Entry) {
  return incoming ? booking.seeker : booking.provider;
}

export function updateTitle({ booking, incoming }: Entry) {
  switch (booking.status) {
    case 'pending':
      return incoming ? 'Request received' : 'Request sent';
    case 'approved':
      return 'Booking confirmed';
    case 'completed':
      return 'Work completed';
    case 'cancelled':
      return 'Booking cancelled';
  }
}

export function changedAt(booking: Booking) {
  return booking.updatedAt || booking.createdAt;
}

const date = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const time = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatTime(value?: string) {
  const stamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(stamp)
    ? date.format(stamp) + ' · ' + time.format(stamp)
    : '';
}

// Updates show the latest state of each booking. The API does not return an event log.
export function sectionsFor(
  mode: Mode,
  mine: Booking[] = [],
  incoming: Booking[] = [],
  now = Date.now(),
): Section[] {
  if (mode === 'updates') {
    const combined = new Map<string, Entry>();
    for (const booking of mine)
      combined.set(booking._id, { booking, incoming: false });
    for (const booking of incoming)
      combined.set(booking._id, { booking, incoming: true });
    const data = Array.from(combined.values());
    const updated = ({ booking }: Entry) =>
      Date.parse(changedAt(booking) || '') || 0;
    data.sort((a, b) => updated(b) - updated(a));
    return data.length ? [{ title: '', data }] : [];
  }
  const active: Entry[] = [];
  const earlier: Entry[] = [];
  for (const booking of mode === 'incoming' ? incoming : mine) {
    const open = booking.status === 'pending' || booking.status === 'approved';
    const section =
      open && Date.parse(booking.endDate) > now ? active : earlier;
    section.push({ booking, incoming: mode === 'incoming' });
  }
  const chronological = (a: Entry, b: Entry) =>
    Date.parse(a.booking.startDate) - Date.parse(b.booking.startDate);
  active.sort(chronological);
  earlier.sort((a, b) => chronological(b, a));
  return [
    { title: 'Active & upcoming', data: active },
    { title: 'Earlier bookings', data: earlier },
  ].filter(section => section.data.length);
}

export function nextSteps({ booking, incoming }: Entry): BookingStatus[] {
  const steps: BookingStatus[] = [];
  if (booking.status !== 'pending' && booking.status !== 'approved')
    return steps;
  if (incoming)
    steps.push(booking.status === 'pending' ? 'approved' : 'completed');
  // Changing booking status does not issue a refund.
  if (booking.paymentStatus !== 'paid') steps.push('cancelled');
  return steps;
}

// A status PUT returns ids rather than the populated contacts from the list.
export function mergeStatus(rows: Booking[] | undefined, saved: Booking) {
  return rows?.map(row =>
    row._id === saved._id
      ? {
          ...row,
          status: saved.status,
          paymentStatus: saved.paymentStatus,
          updatedAt: saved.updatedAt,
        }
      : row,
  );
}
