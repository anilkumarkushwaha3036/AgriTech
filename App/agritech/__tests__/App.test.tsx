import React from 'react';
import { Alert } from 'react-native';
import * as Keychain from 'react-native-keychain';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import App from '../App';
import { API_ORIGIN } from '../src/config';
import type { Equipment, User } from '../src/types';

const farmer: User = {
  _id: 'farmer',
  name: 'Amar Singh',
  role: 'farmer',
  phone: '0000000001',
  token: 'session-token',
};
const tractor: Equipment = {
  _id: 'tractor',
  name: 'Mahindra 475',
  category: 'Tractor',
  description: 'With driver',
  pricePerHour: 800,
  owner: { _id: 'owner', name: 'Aman', phone: '0000000002' },
  status: 'Available',
};

let screen: ReactTestRenderer;
afterEach(async () => {
  await act(async () => screen?.unmount());
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

async function launch(overrides: Record<string, () => Response> = {}) {
  const routes: Record<string, () => Response> = {
    'GET /api/equipment': () => json([tractor]),
    'GET /api/labor': () => json([]),
    'GET /api/bookings/mybookings': () => json([]),
    'GET /api/bookings/myrequests': () => json([]),
    ...overrides,
  };
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const path = String(url).replace(API_ORIGIN, '');
    return routes[init?.method + ' ' + path]?.() ?? json({}, 404);
  });
  await act(async () => {
    screen = create(<App />);
  });
}

function submitted(path: string) {
  const calls = jest
    .mocked(fetch)
    .mock.calls.filter(
      ([url, init]) => url === API_ORIGIN + path && init?.method === 'POST',
    );
  expect(calls).toHaveLength(1);
  const request = calls[0][1];
  return {
    headers: request?.headers,
    body: JSON.parse(String(request?.body)),
  };
}

function control(label: string | RegExp) {
  return screen.root.find(node => {
    const { accessibilityLabel, onPress, onChangeText } = node.props;
    if (!onPress && !onChangeText) return false;
    return typeof label === 'string'
      ? accessibilityLabel === label
      : label.test(accessibilityLabel);
  });
}

async function press(label: string | RegExp) {
  const { onPress, disabled } = control(label).props;
  expect(disabled).toBeFalsy();
  await act(async () => onPress());
}

async function enter(label: string, value: string) {
  await act(async () => control(label).props.onChangeText(value));
}

function visible(text: string) {
  return screen.root.findAllByProps({ children: text }).length > 0;
}

it('filters the cached catalogue by category and multi-word queries', async () => {
  await launch({
    'GET /api/equipment': () =>
      json([
        tractor,
        { ...tractor, _id: 'pump', name: 'Pump', category: 'Small Tool' },
      ]),
    'GET /api/labor': () =>
      json([
        {
          _id: 'worker',
          name: 'Ravi',
          avatar: 'sower',
          location: { city: 'Karnal' },
        },
      ]),
  });
  await press('Farm tools');
  expect(visible('Pump')).toBe(true);
  expect(visible(tractor.name)).toBe(false);
  expect(visible('Ravi')).toBe(false);
  await press('Farm tools');
  await enter('Search services', 'karnal WORKER sowing');
  expect(visible('Ravi')).toBe(true);
  expect(visible('Pump')).toBe(false);
  await press('Clear search');
  expect(visible(tractor.name)).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('keeps equipment available when labour fails and recovers on retry', async () => {
  const labor = jest
    .fn()
    .mockReturnValueOnce(json({}, 503))
    .mockReturnValueOnce(json([{ _id: 'worker', name: 'Ravi' }]));
  await launch({ 'GET /api/labor': labor });
  expect(visible(tractor.name)).toBe(true);
  expect(visible('Some services could not be refreshed.')).toBe(true);
  await press('Try again');
  expect(visible('Ravi')).toBe(true);
  expect(visible('Some services could not be refreshed.')).toBe(false);
});

it('resumes a guest booking after login and opens the refreshed booking details', async () => {
  const mine = jest
    .fn()
    .mockReturnValueOnce(json([]))
    .mockReturnValueOnce(
      json([
        {
          _id: 'booking',
          itemType: 'Equipment',
          itemId: tractor,
          provider: tractor.owner,
          status: 'pending',
          startDate: '2030-01-01T07:00:00Z',
          endDate: '2030-01-01T09:00:00Z',
          totalAmount: 1600,
          paymentStatus: 'pending',
        },
      ]),
    );
  await launch({
    'POST /api/auth/login': () => json(farmer),
    'POST /api/bookings': () => json({ _id: 'booking' }, 201),
    'GET /api/bookings/mybookings': mine,
  });
  await press(/^Book Mahindra/);
  await press('Increase duration');
  await press('Sign in to book');
  expect(mine).not.toHaveBeenCalled();
  await enter('Mobile number', farmer.phone);
  await enter('Password', 'example');
  await press('Sign in');
  expect(control('Booking duration').props.value).toBe('2');
  expect(visible('₹1,600')).toBe(true);
  await press('Confirm booking');
  const { body, headers } = submitted('/api/bookings');
  expect(headers).toMatchObject({ Authorization: 'Bearer ' + farmer.token });
  expect(body).toMatchObject({
    provider: tractor.owner?._id,
    itemId: tractor._id,
    itemType: 'Equipment',
    totalAmount: 1600,
  });
  expect(Date.parse(body.endDate) - Date.parse(body.startDate)).toBe(7200000);
  expect(visible('Request sent')).toBe(true);
  expect(mine).toHaveBeenCalledTimes(2);
  await press('View booking');
  expect(
    screen.root.findAllByProps({
      accessibilityLabel: 'Booking status, Pending',
    }),
  ).not.toHaveLength(0);
  await press('Close booking details');
  expect(control('My Bookings').props.accessibilityState.selected).toBe(true);
});

it('retains the registered village when the signup API omits it', async () => {
  await launch({
    'POST /api/auth/register': () => json(farmer, 201),
  });
  await press('Profile');
  await press('Create account');
  await press('Farmer');
  await enter('Full name', farmer.name);
  await enter('Mobile number', farmer.phone);
  await enter('Village or town', ' Karnal ');
  await enter('Create password', 'example');
  await press('Create account');
  expect(submitted('/api/auth/register').body).toEqual({
    name: farmer.name,
    phone: farmer.phone,
    role: 'farmer',
    location: 'Karnal',
    password: 'example',
  });
  expect(visible('Karnal')).toBe(true);
  const [, saved] = jest.mocked(Keychain.setGenericPassword).mock.calls[0];
  expect(JSON.parse(saved)).toEqual({
    ...farmer,
    location: { city: 'Karnal' },
  });
});

it('clears the saved session only once when both history requests report expiry', async () => {
  jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
    username: farmer._id,
    password: JSON.stringify(farmer),
    service: 'test',
    storage: 'keychain',
  });
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const expired = () => json({ message: 'Token expired' }, 401);
  await launch({
    'GET /api/bookings/mybookings': expired,
    'GET /api/bookings/myrequests': expired,
  });
  expect(Keychain.resetGenericPassword).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledWith('Session expired', expect.any(String));
  expect(visible('Mobile number')).toBe(true);
  await press('Back');
  expect(visible('Sign in')).toBe(true);
  expect(visible(tractor.name)).toBe(true);
});
