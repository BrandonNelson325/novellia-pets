import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { createUser, loginUser, resetPassword as resetPw, getUserByEmail, updateUserProfile } from '../db/users';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signUp: (
    email: string,
    password: string,
    securityQuestion: string,
    securityAnswer: string
  ) => Promise<string | null>;
  logout: () => Promise<void>;
  resetPassword: (
    email: string,
    securityAnswer: string,
    newPassword: string
  ) => Promise<string | null>;
  updateProfile: (displayName: string, phone: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthState | null>(null);

const SESSION_KEY = 'novellia-pets-session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    try {
      const email = await SecureStore.getItemAsync(SESSION_KEY);
      if (email) {
        const savedUser = await getUserByEmail(email);
        if (savedUser) {
          setUser(savedUser);
        }
      }
    } catch {
      // No session found
    } finally {
      setIsLoading(false);
    }
  }

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    const result = await loginUser(email, password);
    if (!result) return 'Invalid email or password.';
    await SecureStore.setItemAsync(SESSION_KEY, result.email);
    setUser(result);
    return null;
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    securityQuestion: string,
    securityAnswer: string
  ): Promise<string | null> => {
    try {
      const existing = await getUserByEmail(email);
      if (existing) return 'An account with this email already exists.';
      const newUser = await createUser(email, password, securityQuestion, securityAnswer);
      await SecureStore.setItemAsync(SESSION_KEY, newUser.email);
      setUser(newUser);
      return null;
    } catch {
      return 'Failed to create account. Please try again.';
    }
  }, []);

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    setUser(null);
  }, []);

  const resetPassword = useCallback(async (
    email: string,
    securityAnswer: string,
    newPassword: string
  ): Promise<string | null> => {
    const success = await resetPw(email, securityAnswer, newPassword);
    if (!success) return 'Invalid email or security answer.';
    return null;
  }, []);

  const updateProfile = useCallback(async (displayName: string, phone: string): Promise<string | null> => {
    if (!user) return 'Not logged in.';
    const updated = await updateUserProfile(user.id, displayName, phone);
    if (!updated) return 'Failed to update profile.';
    setUser(updated);
    return null;
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signUp, logout, resetPassword, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
