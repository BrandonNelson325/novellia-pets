import { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { FormField } from '../../src/components/FormField';
import { SECURITY_QUESTIONS } from '../../src/types';
import { theme } from '../../src/theme';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState(0);
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    if (!email.trim() || !password || !confirmPassword || !securityAnswer.trim()) {
      Alert.alert('Missing Fields', 'Please fill out all fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    const error = await signUp(email, password, SECURITY_QUESTIONS[selectedQuestion], securityAnswer);
    setLoading(false);
    if (error) Alert.alert('Sign Up Failed', error);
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
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Novellia Pets to manage your pet's health</Text>

          <View style={styles.betaWarning}>
            <Text style={styles.betaText}>
              Beta: Please do not use a personal or sensitive password for this account.
            </Text>
          </View>

          <FormField
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <FormField
            label="Password"
            placeholder="At least 6 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <FormField
            label="Confirm Password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />

          <View style={styles.questionContainer}>
            <Text style={styles.questionLabel}>Security Question</Text>
            {SECURITY_QUESTIONS.map((q, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.questionOption, selectedQuestion === i && styles.questionSelected]}
                onPress={() => setSelectedQuestion(i)}
              >
                <View style={[styles.radio, selectedQuestion === i && styles.radioSelected]} />
                <Text style={[styles.questionText, selectedQuestion === i && styles.questionTextSelected]}>
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <FormField
            label="Security Answer"
            placeholder="Your answer (used for password recovery)"
            value={securityAnswer}
            onChangeText={setSecurityAnswer}
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSignUp}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.textOnPrimary} />
            ) : (
              <Text style={styles.buttonText}>Sign Up</Text>
            )}
          </TouchableOpacity>

          <View style={styles.links}>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Log In</Text></Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: theme.colors.primaryDark },
  container: { flexGrow: 1 },
  logoContainer: { alignItems: 'center', paddingTop: theme.spacing.xl },
  logo: { width: 120, height: 120, borderRadius: theme.borderRadius.xl },
  form: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.borderRadius.xl,
    borderTopRightRadius: theme.borderRadius.xl,
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    flex: 1,
  },
  title: { ...theme.typography.h1, color: theme.colors.textPrimary, marginBottom: theme.spacing.xs },
  subtitle: { ...theme.typography.body, color: theme.colors.textSecondary, marginBottom: theme.spacing.md },
  betaWarning: {
    backgroundColor: '#FFF3CD',
    borderWidth: 1,
    borderColor: theme.colors.warning,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  betaText: { ...theme.typography.bodySmall, color: '#664D03' },
  questionContainer: { marginBottom: theme.spacing.md },
  questionLabel: {
    ...theme.typography.bodySmall,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  questionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  questionSelected: { backgroundColor: '#FEF0EC' },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: theme.colors.border,
    marginRight: theme.spacing.sm,
  },
  radioSelected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary },
  questionText: { ...theme.typography.bodySmall, color: theme.colors.textSecondary, flex: 1 },
  questionTextSelected: { color: theme.colors.primary, fontWeight: '500' },
  button: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { ...theme.typography.button, color: theme.colors.textOnPrimary },
  links: { alignItems: 'center', marginTop: theme.spacing.lg, marginBottom: theme.spacing.xl },
  link: { ...theme.typography.body, color: theme.colors.textSecondary },
  linkBold: { color: theme.colors.primary, fontWeight: '600' },
});
