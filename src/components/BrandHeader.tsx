import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function BrandHeader() {
  return (
    <View style={styles.container}>
      <View accessibilityLabel="Plotline logo placeholder" style={styles.mark}>
        <View style={styles.grid}>
          <View style={styles.cell} />
          <View style={[styles.cell, styles.smallCell]} />
          <View style={[styles.cell, styles.smallCell]} />
          <View style={styles.cell} />
        </View>
      </View>
      <View>
        <Text style={styles.name}>Plotline</Text>
        <Text style={styles.subtitle}>Employee Portal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  mark: {
    alignItems: 'center',
    backgroundColor: colors.green,
    borderRadius: 24,
    height: 46,
    justifyContent: 'center',
    width: 46,
  },
  grid: {
    borderColor: colors.white,
    borderRadius: 3,
    borderWidth: 1.6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    height: 18,
    padding: 2,
    width: 18,
  },
  cell: {
    borderColor: colors.white,
    borderRadius: 1,
    borderWidth: 1,
    flex: 1,
    minHeight: 4,
    minWidth: 4,
  },
  smallCell: {
    flexGrow: 0.65,
  },
  name: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 1,
  },
});
