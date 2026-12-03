import { StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { radius, useAppTheme } from '@/theme';

/** Detay ekranındaki küçük, etkileşimsiz harita (iOS: Apple Haritalar, Android: Google Haritalar) */
export function MiniMap({ lat, lng, title }: { lat: number; lng: number; title: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.root, { borderColor: colors.border }]} accessibilityLabel={title}>
      <MapView
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        liteMode
      >
        <Marker
          coordinate={{ latitude: lat, longitude: lng }}
          title={title}
          pinColor={colors.primary}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 160, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1 },
});
