import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, Image,
  ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { cancelAllNotifications, requestNotificationPermissions } from '../../src/utils/notifications';
import * as Notifications from 'expo-notifications';
import { FormField } from '../../src/components/FormField';
import { theme } from '../../src/theme';

export default function SettingsScreen() {
  const { user, logout, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.display_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);

  async function handleSaveProfile() {
    setSaving(true);
    const error = await updateProfile(displayName, phone);
    setSaving(false);
    if (error) {
      Alert.alert('Error', error);
    } else {
      setEditing(false);
    }
  }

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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color={theme.colors.primary} />
          </View>
          <Text style={styles.name}>{user?.display_name || 'Set your name'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Owner Information</Text>
            {!editing && (
              <TouchableOpacity onPress={() => setEditing(true)}>
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {editing ? (
            <>
              <FormField
                label="Full Name"
                placeholder="e.g., Brandon Nelson"
                value={displayName}
                onChangeText={setDisplayName}
              />
              <FormField
                label="Phone"
                placeholder="e.g., (555) 123-4567"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <View style={styles.menuItem}>
                <Ionicons name="mail-outline" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.menuLabel}>{user?.email}</Text>
              </View>
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.saveProfileButton}
                  onPress={handleSaveProfile}
                  disabled={saving}
                >
                  <Text style={styles.saveProfileText}>{saving ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelEditButton}
                  onPress={() => {
                    setDisplayName(user?.display_name ?? '');
                    setPhone(user?.phone ?? '');
                    setEditing(false);
                  }}
                >
                  <Text style={styles.cancelEditText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.menuItem}>
                <Ionicons name="person-outline" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.menuLabel}>{user?.display_name || 'Not set'}</Text>
              </View>
              <View style={styles.menuItem}>
                <Ionicons name="call-outline" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.menuLabel}>{user?.phone || 'Not set'}</Text>
              </View>
              <View style={styles.menuItem}>
                <Ionicons name="mail-outline" size={20} color={theme.colors.textSecondary} />
                <Text style={styles.menuLabel}>{user?.email}</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.menuItem}>
            <Ionicons name="information-circle-outline" size={20} color={theme.colors.textSecondary} />
            <Text style={styles.menuLabel}>Version 1.0.0 (Beta)</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Demo Tools</Text>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={async () => {
              const granted = await requestNotificationPermissions();
              if (!granted) {
                Alert.alert('Permission Denied', 'Enable notifications in Settings to test this.');
                return;
              }
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Vaccination Reminder',
                  body: 'Rumi is due for their Rabies vaccine. Schedule a vet visit!',
                },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
              });
              Alert.alert('Notification Scheduled', 'You\'ll see a notification in 5 seconds. Switch to the home screen to see it.');
            }}
          >
            <Ionicons name="notifications-outline" size={20} color={theme.colors.primary} />
            <Text style={[styles.menuLabel, { color: theme.colors.primary }]}>Test Notification (5 sec)</Text>
          </TouchableOpacity>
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl },
  profileSection: { alignItems: 'center', marginBottom: theme.spacing.xl },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#FEF0EC', justifyContent: 'center', alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  name: { ...theme.typography.h3, color: theme.colors.textPrimary },
  email: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginTop: 2 },
  section: { marginBottom: theme.spacing.lg },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.caption, color: theme.colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1,
  },
  editLink: { ...theme.typography.bodySmall, color: theme.colors.primary, fontWeight: '600' },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.xs,
  },
  menuLabel: { ...theme.typography.body, color: theme.colors.textPrimary },
  editActions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  saveProfileButton: {
    flex: 1, backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md, paddingVertical: 12, alignItems: 'center',
  },
  saveProfileText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  cancelEditButton: {
    flex: 1, borderRadius: theme.borderRadius.md, paddingVertical: 12,
    alignItems: 'center', borderWidth: 1, borderColor: theme.colors.border,
  },
  cancelEditText: { ...theme.typography.button, color: theme.colors.textSecondary },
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
  footer: { alignItems: 'center', paddingTop: theme.spacing.xl },
  footerLogo: { width: 48, height: 48, borderRadius: theme.borderRadius.sm, marginBottom: theme.spacing.sm },
  footerText: { ...theme.typography.caption, color: theme.colors.disabled },
});
