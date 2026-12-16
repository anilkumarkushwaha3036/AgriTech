import React from 'react';
import { Platform } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RazorpayCheckout from 'react-native-razorpay';
import { api } from '../src/api';
import { useApp } from '../src/app';
import { BookingSheet } from '../src/booking/BookingSheet';
import {
  bookingDetails,
  checkout,
  defaultStart,
  quoteError,
  type Progress,
} from '../src/booking/checkout';
import type { Equipment, User } from '../src/types';

jest.mock('../src/api', () => ({ api: { post: jest.fn() } }));
jest.mock('../src/app', () => ({ useApp: jest.fn() }));

const post = jest.mocked(api.post);
const open = jest.mocked(RazorpayCheckout.open);
const user: User = {
  _id: 'farmer',
  role: 'farmer',
  name: 'Farmer',
  phone: '00000',
  token: 'test-token',
  location: { city: 'Karnal' },
};
const machine: Equipment = {
  _id: 'item',
  name: 'Tractor',
  category: 'Tractor',
  description: 'With driver',
  pricePerHour: 600,
  owner: { _id: 'owner', name: 'Provider', phone: '00001' },
  status: 'Available',
};
const worker = {
  _id: 'worker',
  phone: '00002',
  name: 'Worker',
  dailyWage: 400,
};
const booking = { _id: 'booking' };
const order = {
  orderId: 'order',
  amount: 120000,
  currency: 'INR',
  key_id: 'public-key',
};
const receipt = {
  razorpay_order_id: order.orderId,
  razorpay_payment_id: 'payment',
  razorpay_signature: 'signature',
};

beforeEach(() => {
  jest.clearAllMocks();
  post.mockReset();
  open.mockReset();
});

it('suggests a daytime start, including after midnight and the end of a month', () => {
  expect(defaultStart(new Date(2030, 0, 2, 9, 15))).toEqual(
    new Date(2030, 0, 2, 10),
  );
  expect(defaultStart(new Date(2030, 0, 2, 0, 1))).toEqual(
    new Date(2030, 0, 2, 7),
  );
  expect(defaultStart(new Date(2030, 0, 31, 23, 59))).toEqual(
    new Date(2030, 1, 1, 7),
  );
});

it('sends the chosen start and one day per daily rental unit', () => {
  const start = new Date('2030-03-10T02:30:00Z');
  const details = bookingDetails(worker, 2, start);
  expect(details).toEqual({
    provider: 'worker',
    itemType: 'User',
    itemId: 'worker',
    totalAmount: 800,
    startDate: start.toISOString(),
    endDate: '2030-03-12T02:30:00.000Z',
  });
  expect(
    bookingDetails(
      { ...machine, pricePerHour: undefined, pricePerDay: 45.15 },
      2,
      start,
    ),
  ).toMatchObject({ endDate: details.endDate, totalAmount: 90.3 });
});

it('stops invalid and unavailable bookings before sending data', async () => {
  const attempt = (item: Equipment, start?: Date) =>
    checkout(user, item, 1, 'cash', {}, jest.fn(), start);
  expect(() => bookingDetails(machine, 0)).toThrow();
  expect(() => bookingDetails(machine, 1.5)).toThrow();
  await expect(attempt(machine, new Date(0))).rejects.toThrow('future');
  await expect(attempt({ ...machine, owner: null })).rejects.toThrow(
    'provider',
  );
  await expect(attempt({ ...machine, status: 'Working' })).rejects.toThrow(
    'unavailable',
  );
  await expect(
    checkout(user, { ...worker, isAvailable: false }, 1, 'cash', {}, jest.fn()),
  ).rejects.toThrow('unavailable');
  expect(post).not.toHaveBeenCalled();
});

it('blocks an unsubmitted quote if its provider, availability or rate changes after refresh', () => {
  expect(quoteError(machine, [machine])).toBe('');
  expect(quoteError(machine, [])).toMatch(/no longer/);
  expect(quoteError(machine, [{ ...machine, status: 'Working' }])).toMatch(
    /unavailable/,
  );
  expect(quoteError(machine, [{ ...machine, owner: user }])).toMatch(/changed/);
  expect(quoteError(worker, [{ ...worker, dailyWage: 525 }])).toMatch(
    /changed/,
  );
});

it('skips the payment gateway for free bookings', async () => {
  post.mockResolvedValueOnce(booking);
  await expect(
    checkout(user, { ...worker, dailyWage: 0 }, 1, 'online', {}, jest.fn()),
  ).resolves.toBe('booking');
  expect(post).toHaveBeenCalledTimes(1);
  expect(open).not.toHaveBeenCalled();
});

function online() {
  let progress: Progress = {};
  return () =>
    checkout(user, machine, 2, 'online', progress, next => {
      progress = next;
    });
}

it('resumes the same order after cancellation and retries verification without another charge', async () => {
  const pay = online();
  post
    .mockResolvedValueOnce(booking)
    .mockResolvedValueOnce(order)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce({ message: 'Verified' });
  open
    .mockRejectedValueOnce(new Error('Cancelled'))
    .mockResolvedValueOnce(receipt);
  await expect(pay()).rejects.toThrow('pending');
  await expect(pay()).rejects.toThrow('Offline');
  await expect(pay()).resolves.toEqual(booking._id);
  expect(post.mock.calls.map(([path]) => path)).toEqual([
    '/api/bookings',
    '/api/payment/order',
    '/api/payment/verify',
    '/api/payment/verify',
  ]);
  expect(post).toHaveBeenCalledWith(
    '/api/payment/order',
    { bookingId: 'booking', amount: 1200 },
    user.token,
  );
  expect(open).toHaveBeenCalledTimes(2);
  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({
      key: order.key_id,
      order_id: order.orderId,
      amount: order.amount,
      currency: 'INR',
      prefill: { name: user.name, contact: user.phone },
    }),
  );
  expect(post).toHaveBeenLastCalledWith(
    '/api/payment/verify',
    { ...receipt, bookingId: 'booking' },
    user.token,
  );
});

it('rejects an incorrectly priced order and retries it against the same booking', async () => {
  const pay = online();
  post
    .mockResolvedValueOnce(booking)
    .mockResolvedValueOnce({ ...order, amount: 10 })
    .mockResolvedValueOnce(order)
    .mockResolvedValueOnce({});
  open.mockResolvedValue(receipt);
  await expect(pay()).rejects.toThrow('pending');
  expect(open).not.toHaveBeenCalled();
  await pay();
  expect(
    post.mock.calls.filter(([path]) => path === '/api/bookings'),
  ).toHaveLength(1);
  expect(open).toHaveBeenCalledTimes(1);
});

it('blocks a second payment after a mismatched receipt', async () => {
  const pay = online();
  post.mockResolvedValueOnce(booking).mockResolvedValueOnce(order);
  open.mockResolvedValueOnce({ ...receipt, razorpay_order_id: 'wrong' });
  await expect(pay()).rejects.toThrow('matched');
  await expect(pay()).rejects.toThrow('provider');
  expect(open).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledTimes(2);
});

describe('Android checkout sheet', () => {
  const os = Platform.OS;
  let tree: ReactTestRenderer;
  const props = {
    visible: true,
    item: machine,
    onBooked: jest.fn(),
    signIn: jest.fn(),
    close: jest.fn(),
    onViewBooking: jest.fn(),
  };
  const updateProfile = jest.fn();
  const render = (account: User | null, visible = true) => {
    (useApp as jest.Mock).mockReturnValue({
      user: account,
      updateProfile,
      equipment: { data: [machine], loading: false },
      labor: { data: [worker], loading: false },
    });
    return React.createElement(BookingSheet, { ...props, visible });
  };
  const control = (label: string) =>
    tree.root.findByProps({ accessibilityLabel: label });
  async function press(label: string) {
    await act(async () => {
      await control(label).props.onPress();
    });
  }
  beforeEach(() => {
    Platform.OS = 'android';
  });
  afterEach(async () => {
    await act(async () => tree?.unmount());
    Platform.OS = os;
  });
  it('keeps the selected duration and schedule through sign-in and opens the new booking', async () => {
    post.mockResolvedValue(booking);
    await act(async () => {
      tree = create(render(null));
    });
    await press('Increase duration');
    const chosen = new Date(Date.now() + 7 * 86400000);
    chosen.setHours(8, 30, 0, 0);
    for (const label of ['Choose date', 'Choose time']) {
      await press(label);
      const calls = jest.mocked(DateTimePickerAndroid.open).mock.calls;
      const { onValueChange } = calls[calls.length - 1][0];
      await act(async () => {
        onValueChange?.(
          { nativeEvent: { timestamp: +chosen, utcOffset: 0 } },
          chosen,
        );
      });
    }
    await press('Sign in to book');
    expect(props.signIn).toHaveBeenCalledTimes(1);
    expect(post).not.toHaveBeenCalled();
    await act(async () => tree.update(render(null, false)));
    await act(async () => tree.update(render(user)));
    await press('Confirm booking');
    expect(post).toHaveBeenCalledWith(
      '/api/bookings',
      {
        itemType: 'Equipment',
        itemId: 'item',
        provider: 'owner',
        totalAmount: 1200,
        startDate: chosen.toISOString(),
        endDate: new Date(+chosen + 7200000).toISOString(),
      },
      user.token,
    );
    expect(props.onBooked).toHaveBeenCalledWith('booking');
    await press('View booking');
    expect(props.onViewBooking).toHaveBeenCalledWith('booking');
  });
  it('only saves the profile village after explicit confirmation', async () => {
    await act(async () => {
      tree = create(render(user));
    });
    await press('Edit profile village');
    const field = control('Village or city');
    expect(field.props.value).toBe(user.location?.city);
    await act(async () => field.props.onChangeText('  Hisar '));
    expect(updateProfile).not.toHaveBeenCalled();
    await press('Save village');
    expect(updateProfile).toHaveBeenCalledWith({ location: { city: 'Hisar' } });
    expect(post).not.toHaveBeenCalled();
  });
  it('refreshes pending bookings when leaving an interrupted payment', async () => {
    post
      .mockResolvedValueOnce(booking)
      .mockResolvedValueOnce({ ...order, amount: 60000 });
    open.mockRejectedValueOnce(new Error('Cancelled'));
    await act(async () => {
      tree = create(render(user));
    });
    await press('Pay online');
    await press('Pay with Razorpay');
    expect(props.onBooked).not.toHaveBeenCalled();
    await press('Close booking');
    expect(props.onBooked).toHaveBeenCalledWith('booking');
    expect(props.close).toHaveBeenCalledTimes(1);
  });
});
