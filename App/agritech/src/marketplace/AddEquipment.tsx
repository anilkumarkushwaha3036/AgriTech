import React, { useEffect, useRef } from 'react';
import { ScrollView, Text } from 'react-native';
import { useApp } from '../app';
import { ListingForm } from '../dashboard/Listings';
import { styles } from '../dashboard/shared';
import { Button } from '../ui';
import { equipmentCatalog } from './catalog';

export function AddEquipment({ fromTools = false }: { fromTools?: boolean }) {
  const { user, navigate } = useApp();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.content, styles.stack]}
    >
      {user ? (
        <ListingForm
          mode="marketplace"
          fromTools={fromTools}
          token={user.token}
          onSave={item => {
            if (mounted.current) navigate(equipmentCatalog(item.category));
          }}
        />
      ) : (
        <>
          <Text style={styles.caption}>
            Sign in to list equipment for rent.
          </Text>
          <Button title="Sign in" onPress={() => navigate('login')} />
        </>
      )}
    </ScrollView>
  );
}
