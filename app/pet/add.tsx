import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Image, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Platform,
  KeyboardAvoidingView, Keyboard,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { createPet, updatePet, getPetById } from '../../src/db/pets';
import { FormField } from '../../src/components/FormField';
import { AnimalTypePicker } from '../../src/components/AnimalTypePicker';
import type { AnimalType } from '../../src/types';
import { toISODate } from '../../src/utils/dates';
import { theme } from '../../src/theme';

export default function AddEditPetScreen() {
  const router = useRouter();
  const { petId } = useLocalSearchParams<{ petId?: string }>();
  const { user } = useAuth();
  const isEdit = !!petId;

  const [name, setName] = useState('');
  const [animalType, setAnimalType] = useState<AnimalType | null>(null);
  const [breed, setBreed] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) loadPet();
  }, [petId]);

  async function loadPet() {
    const pet = await getPetById(Number(petId));
    if (pet) {
      setName(pet.name);
      setAnimalType(pet.animal_type);
      setBreed(pet.breed);
      setDateOfBirth(pet.date_of_birth ? new Date(pet.date_of_birth) : null);
      setPhotoUri(pet.photo_uri);
    }
  }

  async function pickImage(fromCamera: boolean) {
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission Required', `Please grant ${fromCamera ? 'camera' : 'photo library'} access.`);
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  function showImageOptions() {
    Alert.alert('Pet Photo', 'Choose a source', [
      { text: 'Camera', onPress: () => pickImage(true) },
      { text: 'Photo Library', onPress: () => pickImage(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Please enter your pet\'s name.');
      return;
    }
    if (!animalType) {
      Alert.alert('Missing Type', 'Please select an animal type.');
      return;
    }
    if (!user) return;

    setLoading(true);
    try {
      const dobString = dateOfBirth ? toISODate(dateOfBirth) : null;
      if (isEdit) {
        await updatePet(Number(petId), name, animalType, breed, dobString, photoUri);
      } else {
        await createPet(user.id, name, animalType, breed, dobString, photoUri);
      }
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save pet. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <TouchableOpacity style={styles.photoSection} onPress={showImageOptions}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.photo} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera" size={40} color={theme.colors.disabled} />
            <Text style={styles.photoHint}>Add Photo</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.form}>
        <FormField label="Pet Name" placeholder="e.g., Buddy" value={name} onChangeText={setName} />
        <AnimalTypePicker selected={animalType} onSelect={setAnimalType} />
        <FormField label="Breed" placeholder="e.g., Golden Retriever" value={breed} onChangeText={setBreed} />

        <View style={styles.dateSection}>
          <Text style={styles.dateLabel}>Date of Birth</Text>
          {Platform.OS === 'ios' ? (
            <View style={styles.dateButton}>
              <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
              <DateTimePicker
                value={dateOfBirth ?? new Date()}
                mode="date"
                display="compact"
                maximumDate={new Date()}
                onChange={(event, date) => {
                  if (date) setDateOfBirth(date);
                }}
                style={{ flex: 1 }}
              />
            </View>
          ) : (
            <>
              <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
                <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.dateText}>
                  {dateOfBirth ? dateOfBirth.toLocaleDateString() : 'Select date'}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={dateOfBirth ?? new Date()}
                  mode="date"
                  maximumDate={new Date()}
                  onChange={(event, date) => {
                    setShowDatePicker(false);
                    if (date) setDateOfBirth(date);
                  }}
                />
              )}
            </>
          )}
        </View>

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.textOnPrimary} />
          ) : (
            <Text style={styles.saveButtonText}>{isEdit ? 'Update Pet' : 'Add Pet'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  photoSection: { alignItems: 'center', paddingTop: theme.spacing.lg },
  photo: { width: 140, height: 140, borderRadius: 70 },
  photoPlaceholder: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: theme.colors.inputBackground,
    borderWidth: 2, borderColor: theme.colors.border, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center',
  },
  photoHint: { ...theme.typography.caption, color: theme.colors.disabled, marginTop: theme.spacing.xs },
  form: { padding: theme.spacing.lg },
  dateSection: { marginBottom: theme.spacing.md },
  dateLabel: {
    ...theme.typography.bodySmall, fontWeight: '600',
    color: theme.colors.textPrimary, marginBottom: theme.spacing.xs,
  },
  dateButton: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.inputBackground, borderWidth: 1,
    borderColor: theme.colors.border, borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md, paddingVertical: 14, gap: theme.spacing.sm,
  },
  dateText: { ...theme.typography.body, color: theme.colors.textPrimary },
  saveButton: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: theme.spacing.md,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  cancelButton: {
    borderRadius: theme.borderRadius.md,
    paddingVertical: 14, alignItems: 'center', marginTop: theme.spacing.sm,
  },
  cancelButtonText: { ...theme.typography.button, color: theme.colors.textSecondary },
});
