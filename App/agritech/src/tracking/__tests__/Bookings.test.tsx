import React from 'react';
import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { api } from '../../api';
import { AppContext, type AppActions } from '../../app';
import type { Booking } from '../../types';
import { Bookings } from '..';
import {
  mergeStatus,
  nextSteps,
  paymentLabel,
  sectionsFor,
  serviceName,
} from '../bookings';

const pending: Booking = {
  _id: 'request1',
  startDate: '2026-12-24T09:00:00Z',
  endDate: '2026-12-24T11:00:00Z',
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  itemType: 'Equipment',
  itemId: {
    _id: 'item',
    name: 'Tractor',
    category: 'Tractor',
    description: '',
    status: 'Available',
  },
  totalAmount: 1200,
  paymentStatus: 'pending',
  status: 'pending',
  seeker: { _id: 'farmer', name: 'Customer', phone: '0123456789' },
};

it('orders upcoming services by start date and separates history, even for old pending requests', () => {
  const tomorrow = {
    ...pending,
    _id: 'next',
    startDate: '2026-12-23T08:00:00Z',
  };
  const old = {
    ...pending,
    _id: 'old',
    startDate: '2026-12-16T08:00:00Z',
    endDate: '2026-12-16T10:00:00Z',
  };
  const cancelled: Booking = {
    ...pending,
    _id: 'cancelled',
    status: 'cancelled',
  };
  const result = sectionsFor(
    'mine',
    [old, pending, cancelled, tomorrow],
    [],
    Date.parse('2026-12-22'),
  );
  expect(result.map(s => s.data.map(row => row.booking._id))).toEqual([
    ['next', 'request1'],
    ['cancelled', 'old'],
  ]);
});

it('displays one latest update per booking and handles references that were removed', () => {
  const recent = {
    ...pending,
    _id: 'recent',
    itemId: null,
    updatedAt: '2026-12-22T11:00:00Z',
  };
  const [section] = sectionsFor('updates', [pending, recent], [pending]);
  expect(section.data.map(row => row.booking._id)).toEqual([
    'recent',
    'request1',
  ]);
  expect(serviceName(recent)).toBe('Equipment');
  expect(paymentLabel(recent)).toBe('Payment pending');
});

it('reserves approval for providers and never offers paid cancellation', () => {
  expect(nextSteps({ booking: pending, incoming: false })).toEqual([
    'cancelled',
  ]);
  const paid: Booking = {
    ...pending,
    status: 'approved',
    paymentStatus: 'paid',
  };
  expect(nextSteps({ booking: paid, incoming: false })).toEqual([]);
  expect(nextSteps({ booking: paid, incoming: true })).toEqual(['completed']);
  expect(
    nextSteps({ booking: { ...paid, status: 'completed' }, incoming: true }),
  ).toEqual([]);
});

it('keeps the populated contact and service when the API returns only ids', () => {
  const [updated] = mergeStatus([pending], {
    ...pending,
    status: 'approved',
    seeker: undefined,
    itemId: undefined,
  })!;
  expect(updated).toMatchObject({
    status: 'approved',
    itemId: pending.itemId,
    seeker: pending.seeker,
  });
});

let view: ReactTestRenderer;
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

async function show({
  guest = false,
  selectedId,
}: {
  guest?: boolean;
  selectedId?: string;
}) {
  const actions = {
    user: guest ? null : { _id: 'provider', token: 'access' },
    incoming: {
      data: [pending],
      update: jest.fn(),
      reload: jest.fn(),
      loading: false,
      error: '',
    },
    mine: {
      data: [],
      update: jest.fn(),
      reload: jest.fn(),
      loading: false,
      error: '',
    },
    navigate: jest.fn(),
  } as unknown as AppActions;
  const dismiss = jest.fn();
  await act(async () => {
    view = create(
      <AppContext.Provider value={actions}>
        <Bookings
          mode="mine"
          selectedId={selectedId}
          onDismissDetails={dismiss}
        />
      </AppContext.Provider>,
    );
  });
  return { actions, dismiss };
}

async function press(label: string) {
  const button = view.root
    .findAllByProps({ accessibilityLabel: label })
    .find(row => typeof row.props.onPress === 'function');
  expect(button).toBeDefined();
  await act(async () => button!.props.onPress());
}

it('takes guests to sign in without sending authenticated requests', async () => {
  const { actions } = await show({ guest: true });
  await press('Sign in');
  expect(actions.navigate).toHaveBeenCalledWith('login');
  expect(actions.mine.reload).not.toHaveBeenCalled();
});

it('opens incoming details by id and updates only the provider list on acceptance', async () => {
  const { actions, dismiss } = await show({ selectedId: pending._id });
  const put = jest
    .spyOn(api, 'put')
    .mockResolvedValue({ ...pending, status: 'approved' });
  await press('Accept request');
  expect(put).toHaveBeenCalledWith(
    '/api/bookings/request1/status',
    { status: 'approved' },
    'access',
  );
  expect(actions.incoming.update).toHaveBeenCalledTimes(1);
  expect(actions.mine.update).not.toHaveBeenCalled();
  await press('Close booking details');
  expect(dismiss).toHaveBeenCalled();
});

it('confirms before declining and leaves the request intact on failure', async () => {
  const { actions } = await show({ selectedId: pending._id });
  const prompt = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const put = jest
    .spyOn(api, 'put')
    .mockRejectedValue(new Error('Try again later.'));
  await press('Decline request');
  expect(put).not.toHaveBeenCalled();
  await act(async () => prompt.mock.calls[0][2]?.[1].onPress?.());
  expect(put).toHaveBeenCalledWith(
    '/api/bookings/request1/status',
    { status: 'cancelled' },
    'access',
  );
  expect(actions.incoming.update).not.toHaveBeenCalled();
  expect(
    view.root.findAllByProps({ children: 'Try again later.' }),
  ).not.toHaveLength(0);
});
