import React from 'react';
import { Alert } from 'react-native';
import * as Keychain from 'react-native-keychain';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import App from '../App';
import { api } from '../src/api';
import type { Equipment, Laborer, User } from '../src/types';

jest.mock('../src/api');
const requests = jest.mocked(api);
const farmer: User = {
  _id: 'user1',
  name: 'Amar Singh',
  phone: '0000000001',
  role: 'farmer',
  token: 'access',
};
const worker: User = { ...farmer, role: 'laborer' };
const tool: Equipment = {
  _id: 'pump',
  name: 'Water pump',
  category: 'Small Tool',
  description: "Farmer's tool available for rent.",
  pricePerDay: 150,
  status: 'Available',
};

let view: ReactTestRenderer;
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

async function start(
  user: User,
  workers: Laborer[] = [],
  listings: Equipment[] = [],
) {
  jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
    service: 'test',
    storage: 'keychain',
    username: user._id,
    password: JSON.stringify(user),
  });
  requests.list.mockImplementation(async path => {
    if (path === '/api/labor') return workers;
    if (path === '/api/equipment/my') return listings;
    return [];
  });
  await act(async () => {
    view = create(<App />);
  });
}

function control(label: string, handler = 'onPress') {
  const node = view.root
    .findAllByProps({ accessibilityLabel: label })
    .find(element => typeof element.props[handler] === 'function');
  if (!node) throw new Error(`Missing control: ${label}`);
  return node.props;
}

async function press(label: string) {
  await act(async () => control(label).onPress());
}

async function pressText(label: string) {
  const button = view.root.find(
    node =>
      typeof node.props.onPress === 'function' &&
      node.findAllByProps({ children: label }).length > 0,
  );
  await act(async () => button.props.onPress());
}

async function fill(label: string, value: string) {
  await act(async () => control(label, 'onChangeText').onChangeText(value));
}

function expectText(children: string) {
  expect(view.root.findAllByProps({ children })).not.toHaveLength(0);
}

it('validates the village shortcut and updates only the changed profile field', async () => {
  await start(farmer);
  await press('Edit village');
  await press('Save changes');
  expectText('Enter your village or town.');
  expect(requests.put).not.toHaveBeenCalled();

  const location = { city: 'Karnal' };
  requests.put.mockResolvedValueOnce({ ...farmer, location });
  await fill('Village or town', ' Karnal ');
  await press('Save changes');
  expect(requests.put).toHaveBeenCalledWith(
    '/api/auth/profile',
    { location },
    farmer.token,
  );
  await press('Home');
  expectText('Karnal');
});

it('checks both password entries and saves the refreshed session without the password', async () => {
  await start(farmer);
  await press('Profile');
  await press('Edit account');
  await press('Change password');
  await fill('New password', 'new-password');
  await fill('Confirm new password', 'wrong');
  await press('Save changes');
  expectText('Enter the same new password in both fields.');
  expect(requests.put).not.toHaveBeenCalled();

  const updated = { ...farmer, token: 'renewed' };
  requests.put.mockResolvedValueOnce(updated);
  await fill('Confirm new password', 'new-password');
  await press('Save changes');
  expect(requests.put).toHaveBeenCalledWith(
    '/api/auth/profile',
    { password: 'new-password' },
    farmer.token,
  );
  const [, stored] = jest.mocked(Keychain.setGenericPassword).mock.calls[0];
  expect(JSON.parse(stored)).toEqual(updated);
});

it('keeps the session until sign-out is confirmed and then returns to guest Home', async () => {
  const prompt = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await start(farmer);
  await press('Profile');
  await pressText('Sign out');
  expect(Keychain.resetGenericPassword).not.toHaveBeenCalled();
  const confirm = prompt.mock.calls[0][2]?.find(
    button => button.text === 'Sign out',
  );
  await act(async () => confirm?.onPress?.());
  expect(Keychain.resetGenericPassword).toHaveBeenCalledTimes(1);
  expectText('Sign in');
  expect(control('Home').accessibilityState.selected).toBe(true);
});

it('prefills missing work details and submits a valid wage, skill and availability together', async () => {
  const workers = [{ ...worker, dailyWage: 400, isAvailable: true }];
  await start(worker, workers);
  await press('Profile');
  expect(view.root.findAllByProps({ children: 'My listings' })).toHaveLength(0);
  await press('Edit work details');
  expect(control('Daily wage (₹)', 'onChangeText').value).toBe('400');
  await fill('Daily wage (₹)', '450.5');
  await press('Sowing');
  await press('Available for work');
  await press('Save work details');
  expectText('Enter your daily wage in whole rupees.');
  expect(requests.put).not.toHaveBeenCalled();

  const changes = { dailyWage: 475, avatar: 'sower', isAvailable: false };
  requests.put.mockImplementationOnce(async () => {
    // A follow-up catalogue refresh sees the saved details.
    workers[0] = { ...worker, ...changes };
    return workers[0];
  });
  await fill('Daily wage (₹)', '475');
  await press('Save work details');
  expect(requests.put).toHaveBeenCalledWith(
    '/api/auth/profile',
    changes,
    worker.token,
  );
  expectText('₹475 / day');
  expect(control('Available for work').accessibilityState.checked).toBe(false);
});

it('restores availability after a failed quick toggle and allows a retry', async () => {
  const profile = { ...worker, dailyWage: 500, isAvailable: false };
  await start(profile);
  await press('Profile');
  requests.put.mockRejectedValueOnce(new Error('Connection lost.'));
  await press('Available for work');
  expectText('Connection lost.');
  expect(control('Available for work').accessibilityState.checked).toBe(false);

  requests.put.mockResolvedValueOnce({ ...profile, isAvailable: true });
  await press('Available for work');
  expect(requests.put).toHaveBeenLastCalledWith(
    '/api/auth/profile',
    { isAvailable: true },
    worker.token,
  );
  expect(control('Available for work').accessibilityState.checked).toBe(true);
});

it('lets a labourer manage a listed tool without discarding a wage edit', async () => {
  const profile = { ...worker, dailyWage: 400, isAvailable: true };
  await start(worker, [profile], [tool]);
  await press('Profile');
  expectText('My listings');
  expect(requests.list).toHaveBeenCalledWith(
    '/api/equipment/my',
    worker.token,
    expect.anything(),
  );
  await press('Edit work details');
  await fill('Daily wage (₹)', '525');
  requests.put.mockResolvedValueOnce({ ...tool, status: 'Not Active' });
  await press('Water pump, Hidden');
  expect(requests.put).toHaveBeenCalledWith(
    '/api/equipment/pump/status',
    { status: 'Not Active' },
    worker.token,
  );
  expect(control('Water pump, Hidden').accessibilityState.checked).toBe(true);
  expect(control('Daily wage (₹)', 'onChangeText').value).toBe('525');
  expect(control('Available for work').accessibilityState.checked).toBe(true);
});

it('validates a tool listing and publishes the daily rental in the farmer account', async () => {
  await start(farmer);
  await press('Profile');
  await press('List a tool');
  await fill('Tool name', ' Water pump ');
  await fill('Rent per day (₹)', '-1');
  await press('Publish listing');
  expectText('Enter a non-negative price with up to two decimal places.');
  await fill('Rent per day (₹)', '150');
  await fill('Photo link (optional)', 'file:///photo.jpg');
  await press('Publish listing');
  expectText('Enter a valid image URL starting with https:// or http://.');
  expect(requests.post).not.toHaveBeenCalled();

  const photo = 'https://example.com/pump.jpg';
  requests.post.mockResolvedValueOnce({ ...tool, images: [photo] });
  await fill('Photo link (optional)', photo);
  await press('Publish listing');
  expect(requests.post).toHaveBeenCalledWith(
    '/api/equipment',
    {
      name: tool.name,
      category: 'Small Tool',
      description: tool.description,
      pricePerDay: 150,
      images: [photo],
    },
    farmer.token,
  );
  expectText('Water pump is now listed for rent.');
  expect(control('Water pump, Available').accessibilityState.checked).toBe(
    true,
  );
});

it('uses the hourly rate and custom machine type for service providers', async () => {
  await start({ ...farmer, role: 'service_provider' });
  await press('Profile');
  await press('Add machinery');
  await press('Other');
  await press('Publish listing');
  expectText('Enter the type of equipment.');
  expect(requests.post).not.toHaveBeenCalled();

  const draft = {
    name: 'Seeder 200',
    category: 'Seeder',
    pricePerHour: 680.25,
    description: 'High quality Seeder available for rent.',
    images: [],
  };
  requests.post.mockResolvedValueOnce({
    ...draft,
    _id: 'seeder',
    status: 'Available',
  });
  await fill('Equipment type', ' Seeder ');
  await fill('Name or model', draft.name);
  await fill('Rent per hour (₹)', '680.25');
  await press('Publish listing');
  expect(requests.post).toHaveBeenCalledWith(
    '/api/equipment',
    draft,
    farmer.token,
  );
  expectText('Seeder 200 is now listed for rent.');
});

it('prefills the category from the catalogue, preserves a draft on error and returns to the updated list', async () => {
  await start(farmer);
  await press('Farm tools');
  await pressText('+ List a tool');
  expect(control('Small tool').accessibilityState.checked).toBe(true);
  await fill('Tool name', tool.name);
  await fill('Rent per day (₹)', '150');
  await fill('Short description', 'Pump with hose');
  requests.post.mockRejectedValueOnce(new Error('Could not publish.'));
  await press('Publish listing');
  expectText('Could not publish.');
  expect(control('Tool name', 'onChangeText').value).toBe(tool.name);
  const listed = { ...tool, description: 'Pump with hose' };
  requests.post.mockResolvedValueOnce(listed);
  requests.list.mockImplementation(async path =>
    path === '/api/equipment' ? [listed] : [],
  );
  await press('Publish listing');
  expect(requests.post).toHaveBeenLastCalledWith(
    '/api/equipment',
    {
      name: tool.name,
      category: 'Small Tool',
      description: 'Pump with hose',
      pricePerDay: 150,
      images: [],
    },
    farmer.token,
  );
  expect(control('Farm tools').accessibilityState.selected).toBe(true);
  expectText(tool.name);
});

it('maps tool availability labels to API status values and keeps the last saved status on error', async () => {
  await start(farmer, [], [tool]);
  await press('Profile');
  expect(requests.list).toHaveBeenCalledWith(
    '/api/equipment/my',
    farmer.token,
    expect.anything(),
  );
  await press('Water pump, Available');
  expect(requests.put).not.toHaveBeenCalled();

  requests.put.mockResolvedValueOnce({ ...tool, status: 'Working' });
  await press('Water pump, Rented out');
  expect(requests.put).toHaveBeenCalledWith(
    '/api/equipment/pump/status',
    { status: 'Working' },
    farmer.token,
  );
  expect(control('Water pump, Rented out').accessibilityState.checked).toBe(
    true,
  );
  requests.put.mockRejectedValueOnce(new Error('Try again.'));
  await press('Water pump, Hidden');
  expect(requests.put).toHaveBeenLastCalledWith(
    '/api/equipment/pump/status',
    { status: 'Not Active' },
    farmer.token,
  );
  expectText('Try again.');
  expect(control('Water pump, Rented out').accessibilityState.checked).toBe(
    true,
  );
});
