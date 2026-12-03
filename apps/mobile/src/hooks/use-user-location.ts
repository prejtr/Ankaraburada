import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useCallback } from 'react';

export interface UserLocation {
  permission: 'granted' | 'denied' | 'undetermined';
  coords: { lat: number; lng: number } | null;
}

async function readLocation(): Promise<UserLocation> {
  // İzin İSTEMEZ; yalnızca mevcut durumu okur. İzin, kullanıcı bir konum özelliğine
  // dokunduğunda `request()` ile istenir.
  const perm = await Location.getForegroundPermissionsAsync();
  if (perm.status !== 'granted') {
    return {
      permission:
        perm.canAskAgain === false ? 'denied' : (perm.status as UserLocation['permission']),
      coords: null,
    };
  }
  const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
  const pos =
    last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  return { permission: 'granted', coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } };
}

/** Kullanıcının konumu (yalnızca izin verildiyse). Konum cihazdan çıkmaz; sunucuda saklanmaz. */
export function useUserLocation() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['user-location'],
    queryFn: readLocation,
    staleTime: 2 * 60 * 1000,
    retry: false,
  });

  const request = useCallback(async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    await client.invalidateQueries({ queryKey: ['user-location'] });
    return res.status === 'granted';
  }, [client]);

  return { ...query, location: query.data, request };
}
