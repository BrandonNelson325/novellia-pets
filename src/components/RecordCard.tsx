import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';

interface Props {
  title: string;
  subtitle: string;
  detail?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function RecordCard({ title, subtitle, detail, iconName, iconColor, onEdit, onDelete }: Props) {
  function confirmDelete() {
    Alert.alert('Delete Record', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);
  }

  return (
    <View style={styles.card}>
      <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={iconName} size={24} color={iconColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity onPress={onEdit} hitSlop={8}>
          <Ionicons name="pencil" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={confirmDelete} hitSlop={8}>
          <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md, marginBottom: theme.spacing.sm,
  },
  iconContainer: {
    width: 44, height: 44, borderRadius: theme.borderRadius.md,
    justifyContent: 'center', alignItems: 'center',
  },
  content: { flex: 1, marginLeft: theme.spacing.md },
  title: { ...theme.typography.body, fontWeight: '600', color: theme.colors.textPrimary },
  subtitle: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, marginTop: 2 },
  detail: { ...theme.typography.caption, color: theme.colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', gap: theme.spacing.md },
});
