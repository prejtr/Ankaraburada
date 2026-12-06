import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

/**
 * Özgün, sade Ankara silüeti çizimi (kale surları, anıt kolonadı, kubbeli cami,
 * kule). Dekoratif; ekran okuyuculardan gizlenir. Tek renkle çizilir.
 */
export function Skyline({
  color,
  style,
  height = 90,
}: {
  color: string;
  style?: StyleProp<ViewStyle>;
  height?: number;
}) {
  return (
    <View
      style={[{ height }, style]}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 90" preserveAspectRatio="xMidYMax slice">
        {/* Tepeler */}
        <Path d="M0 90V72q30-14 62-8t58 2 64 2 60-4 66 2 50-2 40 0V90z" fill={color} />
        {/* Kale: surlar ve burçlar */}
        <Path
          d="M14 66V50h4v-4h4v4h4v-4h4v4h4V40h3v-4h3v4h3v-4h3v4h3v10h4v-4h4v4h4v-4h4v4h4V36h3v-4h3v4h3v-4h3v4h3v30z"
          fill={color}
        />
        {/* Anıt: basamaklı kaide ve kolonad */}
        <Rect x={104} y={62} width={92} height={8} fill={color} />
        <Rect x={110} y={58} width={80} height={5} fill={color} />
        <Rect x={114} y={40} width={72} height={5} fill={color} />
        {[116, 124, 132, 140, 148, 156, 164, 172, 180].map((x) => (
          <Rect key={x} x={x} y={45} width={4} height={13} fill={color} />
        ))}
        {/* Apartmanlar */}
        <Rect x={196} y={50} width={12} height={20} fill={color} />
        <Rect x={296} y={46} width={14} height={24} fill={color} />
        <Rect x={312} y={54} width={10} height={16} fill={color} />
        <Rect x={366} y={48} width={14} height={22} fill={color} />
        <Rect x={382} y={56} width={18} height={14} fill={color} />
        {/* Cami: kubbeler ve dört minare */}
        <Rect x={226} y={54} width={48} height={16} fill={color} />
        <Path d="M230 55a20 18 0 0 1 40 0z" fill={color} />
        <Path d="M222 60a9 8 0 0 1 18 0zM260 60a9 8 0 0 1 18 0z" fill={color} />
        <Rect x={249} y={30} width={2} height={8} fill={color} />
        {[214, 220, 278, 284].map((x) => (
          <Path key={x} d={`M${x} 70V30l2-6 2 6v40z`} fill={color} />
        ))}
        {/* Kule: gövde, gözlem diski ve anten */}
        <Path d="M337 70V24h8v46z" fill={color} />
        <Path d="M327 22h28a5 5 0 0 1-5 7h-18a5 5 0 0 1-5-7z" fill={color} />
        <Path d="M330 21a11 7 0 0 1 22 0z" fill={color} />
        <Rect x={340} y={2} width={2} height={14} fill={color} />
      </Svg>
    </View>
  );
}
