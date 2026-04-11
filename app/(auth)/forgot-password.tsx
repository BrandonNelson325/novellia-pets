import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { FormField } from '../../src/components/FormField';
import { getUserByEmail } from '../../src/db/users';
import { theme } from '../../src/theme';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'answer' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [securityQuestion, setSecurityQuestion] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLookup() {
    if (!email.trim()) {
      Alert.alert('Missing Email', 'Please enter your email address.');
      return;
    }
    setLoading(true);
    const user = await getUserByEmail(email);
    setLoading(false);
    if (!user) {
      Alert.alert('Not Found', 'No account found with this email.');
      return;
    }
    setSecurityQuestion(user.security_question);
    setStep('answer');
  }

  async function handleReset() {
    if (!securityAnswer.trim() || !newPassword || !confirmPassword) {
      Alert.alert('Missing Fields', 'Please fill out all fields.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    const error = await resetPassword(email, securityAnswer, newPassword);
    setLoading(false);
    if (error) {
      Alert.alert('Reset Failed', error);
      return;
    }
    setStep('done');
  }

  if (step === 'done') {
    return (
      <View style={[styles.wrapper, { justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl }]}>
        <Text style={[styles.title, { color: theme.colors.textOnDark, textAlign: 'center' }]}>
          Password Reset!
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.primaryLight, textAlign: 'center' }]}>
          You can now log in with your new password.
        </Text>
        <TouchableOpacity
          style={[styles.button, { marginTop: theme.spacing.xl, width: '100%' }]}
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text style={styles.buttonText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.wrapper}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <Text style={styles.title}>Reset Password</Text>

          {step === 'email' && (
            <>
              <Text style={styles.subtitle}>Enter your email to find your account.</Text>
              <FormField
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLookup}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={theme.colors.textOnPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Find Account</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {step === 'answer' && (
            <>
              <Text style={styles.subtitle}>Answer your security question to reset your password.</Text>

              <View style={styles.questionBox}>
                <Text style={styles.questionText}>{securityQuestion}</Text>
              </View>

              <FormField
                label="Your Answer"
                placeholder="Enter your security answer"
                value={securityAnswer}
                onChangeText={setSecurityAnswer}
                autoCapitalize="none"
              />

              <FormField
                label="New Password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />

              <FormField
                label="Confirm New Password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
              />

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleReset}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={theme.colors.textOnPrimary} />
                ) : (
                  <Text style={styles.buttonText}>Reset Password</Text>
                )}
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={{ alignItems: 'center', marginTop: theme.spacing.lg }}
            onPress={() => router.back()}
          >
            <Text style={styles.link}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: theme.colors.primaryDark },
  container: { flexGrow: 1, justifyContent: 'center' },
  form: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    marginTop: 100,
    padding: theme.spacing.lg,
    flex: 1,
  },
  title: { ...theme.typography.h1, color: theme.colors.textPrimary, marginBottom: theme.spacing.xs },
  subtitle: { ...theme.typography.body, color: theme.colors.textSecondary, marginBottom: theme.spacing.lg },
  questionBox: {
    backgroundColor: theme.colors.inputBackground,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  questionText: { ...theme.typography.body, color: theme.colors.textPrimary, fontStyle: 'italic' },
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  link: { ...theme.typography.body, color: theme.colors.primary },
});
