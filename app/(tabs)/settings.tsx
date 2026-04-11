import { View, Text, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { cancelAllNotifications } from '../../src/utils/notifications';
import { theme } from '../../src/theme';

export default function SettingsScreen() {
  const { user, logout } = useAuth();

  function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await cancelAllNotifications();
          await logout();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={40} color={theme.colors.primary} />
        </View>
        <Text style={styles.email}>{user?.email}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>

        <View style={styles.menuItem}>
          <Ionicons name="mail-outline" size={22} color={theme.colors.textSecondary} />
          <Text style={styles.menuLabel}>{user?.email}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>

        <View style={styles.menuItem}>
          <Ionicons name="information-circle-outline" size={22} color={theme.colors.textSecondary} />
          <Text style={styles.menuLabel}>Version 1.0.0 (Beta)</Text>
        </View>
      </View>

      <View style={styles.betaWarning}>
        <Ionicons name="warning-outline" size={20} color="#664D03" />
        <Text style={styles.betaText}>
          This is a beta version. Data is stored locally on your device only. Do not use a personal or sensitive password.
        </Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color={theme.colors.danger} />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Image
          source={require('../../assets/images/logo.png')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <Text style={styles.footerText}>Novellia Pets</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: theme.spacing.lg },
  profileSection: { alignItems: 'center', marginBottom: theme.spacing.xl },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#FEF0EC', justifyContent: 'center', alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  email: { ...theme.typography.h3, color: theme.colors.textPrimary },
  section: { marginBottom: theme.spacing.lg },
  sectionTitle: {
    ...theme.typography.caption, color: theme.colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: theme.spacing.sm,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.xs,
  },
  menuLabel: { ...theme.typography.body, color: theme.colors.textPrimary },
  betaWarning: {
    flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm,
    backgroundColor: '#FFF3CD', borderWidth: 1, borderColor: theme.colors.warning,
    borderRadius: theme.borderRadius.md, padding: theme.spacing.md, marginBottom: theme.spacing.lg,
  },
  betaText: { ...theme.typography.bodySmall, color: '#664D03', flex: 1 },
  logoutButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: theme.spacing.sm, backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md, padding: theme.spacing.md,
    borderWidth: 1, borderColor: theme.colors.danger,
  },
  logoutText: { ...theme.typography.button, color: theme.colors.danger },
  footer: { alignItems: 'center', marginTop: 'auto', paddingTop: theme.spacing.xl },
  footerLogo: { width: 48, height: 48, borderRadius: theme.borderRadius.sm, marginBottom: theme.spacing.sm },
  footerText: { ...theme.typography.caption, color: theme.colors.disabled },
});
