import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../theme';

type TabPlaceholderScreenProps = {
  tabLabel: string;
  onSignOut?: () => void;
};

export function TabPlaceholderScreen({ tabLabel, onSignOut }: TabPlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{tabLabel}</Text>
      <Text style={styles.message}>
        This section is ready for your {tabLabel.toLowerCase()} experience. Live data and actions
        will be added when the portal API is connected.
      </Text>
      {onSignOut ? (
        <Pressable accessibilityRole="button" onPress={onSignOut} style={styles.signOutButton}>
          <Text style={styles.signOutText}>Back to Sign In</Text>
        </Pressable>
      ) : null}
      <Text style={styles.demoNote}>Demo preview · No account data is connected</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  message: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
  },
  signOutButton: {
    alignSelf: 'flex-start',
    borderColor: colors.borderInput,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  signOutText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: '600',
  },
  demoNote: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 24,
  },
});
