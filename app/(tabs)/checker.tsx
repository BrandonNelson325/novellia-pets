import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../src/theme';

export default function CheckerScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Symptom Checker - Coming Soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  text: { ...theme.typography.h3, color: theme.colors.textSecondary },
});
