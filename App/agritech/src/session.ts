import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as Keychain from 'react-native-keychain';
import { api, onSessionExpired } from './api';
import { API_ORIGIN } from './config';
import type { Registration, User, WorkSettings } from './types';

// Keep development and production credentials separate.
const service = 'com.agritech.session.' + API_ORIGIN;

function parseUser(value: User): User {
  if (
    !value?._id ||
    !value.token ||
    !value.name ||
    !value.phone ||
    !['farmer', 'service_provider', 'laborer'].includes(value.role)
  ) {
    throw new Error('Could not read your account. Please sign in again.');
  }
  const {
    _id,
    name,
    phone,
    role,
    token,
    avatar,
    location,
    dailyWage,
    isAvailable,
  } = value;
  return {
    _id,
    name,
    phone,
    role,
    token,
    avatar,
    location,
    dailyWage,
    isAvailable,
  };
}

export function useSession(onExit: (expired: boolean) => void) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const current = useRef<User | null>(null);
  const generation = useRef(0);
  const cancelLogin = useCallback(() => {
    generation.current++;
  }, []);
  const storage = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const stored = await Keychain.getGenericPassword({ service });
        if (stored && active) {
          current.current = parseUser(JSON.parse(stored.password));
          setUser(current.current);
        }
      } catch {
        if (active) Alert.alert('Session unavailable', 'Please sign in again.');
      } finally {
        if (active) setReady(true);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, []);

  // Serialize writes so a late profile response cannot undo a sign-out.
  const persist = useCallback((next: User | null) => {
    current.current = next;
    setUser(next);
    storage.current = storage.current
      .then(async () => {
        if (next) {
          const result = await Keychain.setGenericPassword(
            next._id,
            JSON.stringify(next),
            {
              service,
              accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
            },
          );
          if (!result) throw new Error();
        } else {
          await Keychain.resetGenericPassword({ service });
        }
      })
      .catch(() => {
        Alert.alert(
          'Device storage unavailable',
          next
            ? 'Your session may not be saved after you close the app.'
            : 'The saved session could not be removed. Clear the app data on this device before sharing it.',
        );
      });
    return storage.current;
  }, []);

  const exit = useCallback(
    (expired: boolean) => {
      generation.current++;
      const cleared = persist(null);
      onExit(expired);
      return cleared;
    },
    [persist, onExit],
  );

  useEffect(
    () =>
      onSessionExpired(token => {
        if (token === current.current?.token) {
          exit(true);
          Alert.alert('Session expired', 'Please sign in again to continue.');
        }
      }),
    [exit],
  );

  async function authenticate(
    credentials: Registration | { phone: string; password: string },
  ) {
    const id = ++generation.current;
    const registering = 'role' in credentials;
    const data = parseUser(
      await api.post<User>(
        registering ? '/api/auth/register' : '/api/auth/login',
        credentials,
      ),
    );
    if (id !== generation.current) return false;
    if (registering && !data.location)
      data.location = { city: credentials.location };
    persist(data);
    return true;
  }

  async function updateProfile(fields: WorkSettings) {
    const session = current.current;
    if (!session) throw new Error('Please sign in first.');
    const updated = parseUser(
      await api.put<User>('/api/auth/profile', fields, session.token),
    );
    if (session !== current.current || updated._id !== session._id) {
      throw new Error('Your session changed. Please reopen your profile.');
    }
    persist(updated);
    return updated;
  }

  return {
    ready,
    user,
    authenticate,
    cancelLogin,
    updateProfile,
    logout: () => exit(false),
  };
}
