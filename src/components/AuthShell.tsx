import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BrandHeader } from './BrandHeader';
import { colors } from '../theme';

export function AuthShell({ children }: PropsWithChildren) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.inner}>
        <BrandHeader />
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  inner: {
    alignSelf: 'center',
    maxWidth: 520,
    width: '100%',
  },
});
