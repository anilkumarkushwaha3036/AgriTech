import RazorpayCheckout from 'react-native-razorpay';
import { api } from '../api';
import { type Bookable, type User, rateFor } from '../types';

export type Method = 'cash' | 'online';
interface Order {
  orderId: string;
  amount: number;
  currency: string;
  key_id: string;
}
interface Receipt {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
export interface Progress {
  bookingId?: string;
  order?: Order;
  receipt?: Receipt;
  reviewRequired?: boolean;
}

export function defaultStart(now = new Date()) {
  // Suggest the next whole hour during the day. All future times are selectable.
  const start = new Date(now.getTime());
  const nextHour = now.getHours() + 1;
  if (nextHour >= 18) start.setDate(start.getDate() + 1);
  start.setHours(nextHour >= 18 ? 7 : Math.max(7, nextHour), 0, 0, 0);
  return start;
}

export function availabilityError(item: Bookable) {
  if ('category' in item) {
    if (!item.owner?._id) return 'This listing no longer has a provider.';
    if (item.status !== 'Available')
      return 'This equipment is currently unavailable.';
  } else if (item.isAvailable === false) {
    return 'This worker is currently unavailable.';
  }
  return '';
}

// A refresh can remove a service or change the quote while its sheet is open.
export function quoteError(item: Bookable, catalogue?: Bookable[]) {
  const originalError = availabilityError(item);
  if (originalError || !catalogue) return originalError;
  const current = catalogue.find(row => row._id === item._id);
  if (!current) return 'This service is no longer listed.';
  const nextError = availabilityError(current);
  if (nextError) return nextError;
  const oldPrice = rateFor(item);
  const price = rateFor(current);
  if (
    oldPrice.rate !== price.rate ||
    oldPrice.unit !== price.unit ||
    ('category' in current &&
      'category' in item &&
      current.owner?._id !== item.owner?._id)
  )
    return 'This service changed. Select it again to review the latest details.';
  return '';
}

export function bookingDetails(
  item: Bookable,
  duration: number,
  start = new Date(),
) {
  const { rate, unit } = rateFor(item);
  const equipment = 'category' in item;
  const provider = equipment ? item.owner?._id : item._id;
  if (!provider) throw new Error('This listing no longer has a provider.');
  const paise = Math.round(rate * 100) * duration;
  const end = new Date(
    start.getTime() + duration * (unit === 'hour' ? 1 : 24) * 3600000,
  );
  if (
    !Number.isSafeInteger(duration) ||
    duration < 1 ||
    !Number.isSafeInteger(paise) ||
    paise < 0 ||
    !Number.isFinite(end.getTime())
  ) {
    throw new Error('Check the rental price and duration.');
  }
  return {
    provider,
    itemType: equipment ? 'Equipment' : 'User',
    itemId: item._id,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    totalAmount: paise / 100,
  };
}

// The API creates a pending record before taking payment. Retain each successful
// step so a retry after closing checkout or losing connectivity resumes it.
export async function checkout(
  user: User,
  item: Bookable,
  duration: number,
  method: Method,
  progress: Progress,
  save: (next: Progress) => void,
  start?: Date,
) {
  const { token } = user;
  const details = bookingDetails(item, duration, start);
  let { bookingId, order, receipt } = progress;
  if (progress.reviewRequired) {
    throw new Error(
      'Check this payment with the provider before paying again.',
    );
  }
  if (!bookingId) {
    const unavailable = availabilityError(item);
    if (unavailable) throw new Error(unavailable);
    if (start && start.getTime() <= Date.now()) {
      throw new Error('Choose a future date and time.');
    }
    const booking = await api.post<{ _id: string }>(
      '/api/bookings',
      details,
      token,
    );
    if (!booking._id)
      throw new Error('Check your bookings before trying again.');
    bookingId = booking._id;
    save({ bookingId });
  }
  if (method === 'cash' || details.totalAmount === 0) return bookingId;
  if (!order) {
    order = await api.post<Order>(
      '/api/payment/order',
      {
        amount: details.totalAmount,
        bookingId,
      },
      token,
    );
    if (
      !order.orderId ||
      !order.key_id ||
      order.currency !== 'INR' ||
      Number(order.amount) !== Math.round(details.totalAmount * 100)
    ) {
      throw new Error(
        'The payment order could not be confirmed. Your booking is pending.',
      );
    }
    save({ bookingId, order });
  }

  if (!receipt) {
    const result = await RazorpayCheckout.open({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: 'AgriTech',
      description: 'Booking fee for ' + item.name,
      prefill: { name: user.name, contact: user.phone },
      theme: { color: '#146343' },
    }).catch(() => {
      throw new Error(
        'Checkout did not finish. Your booking is still pending.',
      );
    });
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      result ?? {};
    if (
      razorpay_order_id !== order.orderId ||
      !razorpay_signature ||
      !razorpay_payment_id
    ) {
      save({ bookingId, order, reviewRequired: true });
      throw new Error(
        'Payment could not be matched. Check with the provider before paying again.',
      );
    }
    receipt = { razorpay_order_id, razorpay_payment_id, razorpay_signature };
    save({ bookingId, order, receipt });
  }
  await api.post('/api/payment/verify', { ...receipt, bookingId }, token);
  return bookingId;
}
