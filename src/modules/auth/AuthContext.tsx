import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  logoutUser,
  mapAuthErrorMessage,
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
  subscribeToAuthChanges,
  syncUserAccountOnLogin,
} from '../../services/authService';
import { isFirebaseConfigured } from '../../services/firebase';
import type { UserAccount } from '../../types/domain';

interface AuthContextValue {
  account: UserAccount | null;
  isAuthReady: boolean;
  isSubmitting: boolean;
  authError: string | null;
  firebaseReady: boolean;
  loginGoogle: () => Promise<UserAccount | null>;
  loginEmail: (email: string, password: string) => Promise<UserAccount | null>;
  registerEmail: (
    nombre: string,
    email: string,
    password: string,
  ) => Promise<UserAccount | null>;
  logout: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const firebaseReady = isFirebaseConfigured();

  const refreshAccount = useCallback(async () => {
    const { auth } = await import('../../services/firebase');
    if (auth.currentUser) {
      const synced = await syncUserAccountOnLogin(auth.currentUser);
      setAccount(synced);
    }
  }, []);

  useEffect(() => {
    if (!firebaseReady) {
      setIsAuthReady(true);
      return;
    }

    const unsub = subscribeToAuthChanges((firebaseUser) => {
      if (!firebaseUser) {
        setAccount(null);
        setIsAuthReady(true);
        return;
      }
      syncUserAccountOnLogin(firebaseUser)
        .then((synced) => setAccount(synced))
        .catch((err: unknown) => {
          setAuthError(mapAuthErrorMessage(err));
        })
        .finally(() => {
          setIsAuthReady(true);
        });
    });

    return () => unsub();
  }, [firebaseReady]);

  const loginGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSubmitting(true);
    try {
      const acc = await signInWithGoogle();
      setAccount(acc);
      return acc;
    } catch (err: unknown) {
      setAuthError(mapAuthErrorMessage(err));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const loginEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setIsSubmitting(true);
    try {
      const acc = await signInWithEmail(email, password);
      setAccount(acc);
      return acc;
    } catch (err: unknown) {
      setAuthError(mapAuthErrorMessage(err));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const registerEmail = useCallback(
    async (nombre: string, email: string, password: string) => {
      setAuthError(null);
      setIsSubmitting(true);
      try {
        const acc = await registerWithEmail(nombre, email, password);
        setAccount(acc);
        return acc;
      } catch (err: unknown) {
        setAuthError(mapAuthErrorMessage(err));
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    await logoutUser();
    setAccount(null);
  }, []);

  const clearError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      isAuthReady,
      isSubmitting,
      authError,
      firebaseReady,
      loginGoogle,
      loginEmail,
      registerEmail,
      logout,
      refreshAccount,
      clearError,
    }),
    [
      account,
      isAuthReady,
      isSubmitting,
      authError,
      firebaseReady,
      loginGoogle,
      loginEmail,
      registerEmail,
      logout,
      refreshAccount,
      clearError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
