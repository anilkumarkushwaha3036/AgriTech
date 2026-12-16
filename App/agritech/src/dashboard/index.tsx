import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { useApp } from '../app';
import { Plus } from '../icons';
import type { Equipment, User } from '../types';
import { Button, colors, Notice } from '../ui';
import { useResource } from '../useResource';
import { AccountEditor, AccountHeader } from './Account';
import { LaborDashboard } from './LaborDashboard';
import { ListingCard, ListingForm } from './Listings';
import { Feedback, SectionTitle, styles } from './shared';

type Props = { user: User; editAccount?: boolean };

export function Dashboard({ user, editAccount = false }: Props) {
  const [editing, setEditing] = useState(editAccount);
  const [villageFirst, setVillageFirst] = useState(editAccount);
  const openAccount = () => {
    setVillageFirst(false);
    setEditing(true);
  };
  return (
    <>
      <ProfileList key={user._id} user={user} edit={openAccount} />
      {editing && (
        <AccountEditor
          user={user}
          close={() => setEditing(false)}
          villageFirst={villageFirst}
        />
      )}
    </>
  );
}

type ProfileProps = { user: User; edit: () => void };

function WorkDetails({ user }: { user: User }) {
  const { labor } = useApp();
  // The login response omits availability. Wait for the worker profile before editing.
  if (user.isAvailable !== undefined) return <LaborDashboard user={user} />;
  return (
    <Feedback
      loading={labor.loading}
      reload={labor.reload}
      error={
        labor.error ||
        (!labor.loading ? 'Could not load your work details.' : '')
      }
    />
  );
}

function ProfileList({ user, edit }: ProfileProps) {
  const { labor } = useApp();
  const farmer = user.role === 'farmer';
  const worker = user.role === 'laborer';
  const addTitle = farmer ? 'List a tool' : 'Add machinery';
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const listings = useResource(
    useCallback(
      (signal: AbortSignal) =>
        api.list<Equipment>('/api/equipment/my', user.token, signal),
      [user.token],
    ),
  );

  // Workers can publish through the catalogue. Only show their rentals when relevant.
  const showListings = !worker || !!listings.data?.length || !!listings.error;
  const refresh = () => {
    listings.reload();
    if (worker) labor.reload();
  };
  const onCreate = (item: Equipment) => {
    setAdding(false);
    setMessage(`${item.name} is now listed for rent.`);
    const awaitingFirstPage = !listings.data;
    listings.update(previous => [
      item,
      ...(previous ?? []).filter(row => row._id !== item._id),
    ]);
    if (awaitingFirstPage) listings.reload();
  };
  const onChange = (item: Equipment) => {
    setMessage('');
    listings.update(previous =>
      previous?.map(row => (row._id === item._id ? item : row)),
    );
  };

  return (
    <FlatList
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshing={
        (listings.loading && !!listings.data) ||
        (worker && labor.loading && !!labor.data)
      }
      onRefresh={adding ? undefined : refresh}
      initialNumToRender={6}
      windowSize={5}
      data={adding ? [] : listings.data ?? []}
      keyExtractor={item => item._id}
      ListHeaderComponent={
        <View style={worker ? s.worker : styles.stack}>
          <AccountHeader user={user} edit={edit} disabled={adding} />
          {worker && <WorkDetails user={user} />}
          {adding ? (
            <>
              <SectionTitle>{addTitle}</SectionTitle>
              <ListingForm
                mode={farmer ? 'tool' : 'machine'}
                token={user.token}
                onSave={onCreate}
                onCancel={() => setAdding(false)}
              />
            </>
          ) : showListings ? (
            <>
              <View style={[styles.row, s.listingHeader]}>
                <SectionTitle>My listings</SectionTitle>
                {!worker && (
                  <Button
                    title={addTitle}
                    icon={<Plus size={19} color={colors.surface} />}
                    onPress={() => {
                      setAdding(true);
                      setMessage('');
                    }}
                  />
                )}
              </View>
              {!!message && <Notice message={message} success />}
              <Feedback
                error={listings.error}
                reload={listings.reload}
                loading={listings.loading && !listings.data}
              />
            </>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        !worker && !adding && !listings.loading && !listings.error ? (
          <Text style={[styles.caption, s.empty]}>
            {farmer ? 'No tools listed yet.' : 'No machinery listed yet.'}
          </Text>
        ) : undefined
      }
      renderItem={({ item }) => (
        <ListingCard item={item} token={user.token} onChange={onChange} />
      )}
    />
  );
}

const s = StyleSheet.create({
  worker: { gap: 20 },
  listingHeader: { flexWrap: 'wrap', justifyContent: 'space-between' },
  empty: { marginTop: 16 },
});
