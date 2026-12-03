import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '@/theme';

/** Yatay kaydırılan kart listesi (ekran kenarından kenarına) */
export function HList({ children, snapInterval }: { children: ReactNode; snapInterval?: number }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      decelerationRate={snapInterval ? 'fast' : 'normal'}
      snapToInterval={snapInterval}
      snapToAlignment="start"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing[4], gap: spacing[3] },
});
