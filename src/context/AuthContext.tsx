import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { IUser, IMandal, UserRole } from '../types.ts';
import { api, getAuthToken, setAuthToken } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

interface GoogleLoginOptions {
  mandalName?: string;
  mandalCode?: string;
  fullName?: string;
  mobile?: string;
}

interface AuthContextType {
  user: IUser | null;
  mandal: IMandal | null;
  token: string | null;
  isLoading: boolean;
  login: (arg1: string | { identifier: string; password?: string; email?: string }, arg2?: string) => Promise<void>;
  googleLogin: (options?: GoogleLoginOptions) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  switchMandal: (mandalId: string) => Promise<void>;
  refreshUserData: () => Promise<void>;
  refreshMandal: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<IUser | null>(null);
  const [mandal, setMandal] = useState<IMandal | null>(null);
  const [token, setToken] = useState<string | null>(getAuthToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const authInFlightRef = useRef<boolean>(false);

  const applySession = (nextToken: string | null, nextUser: IUser | null, nextMandal: IMandal | null) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setMandal(nextMandal);
  };

  const refreshUserData = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setMandal(data.mandal);
    } catch (err) {
      console.error('Failed to load authenticated user profile:', err);
      applySession(null, null, null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    const bootstrapSession = async () => {
      try {
        // 1. Check Google redirect result if returning from redirect flow
        const redirectResult = await getRedirectResult(auth).catch(() => null);
        if (redirectResult?.user && mounted) {
          const idToken = await redirectResult.user.getIdToken();
          const data = await api.googleLogin({ idToken });
          if (mounted) {
            applySession(data.token, data.user, data.mandal);
            setIsLoading(false);
          }
          return;
        }

        // 2. Check existing HTTP-only cookie or in-memory Bearer token
        const meData = await api.getMe().catch(() => null);
        if (meData?.user && mounted) {
          setUser(meData.user);
          setMandal(meData.mandal);
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Initial session bootstrap check:', err);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    bootstrapSession();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (authInFlightRef.current) return;
      if (fbUser && !getAuthToken()) {
        try {
          const idToken = await fbUser.getIdToken();
          const data = await api.googleLogin({ idToken });
          if (mounted) {
            applySession(data.token, data.user, data.mandal);
          }
        } catch (err) {
          console.error('Firebase session sync failed:', err);
        } finally {
          if (mounted) setIsLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (arg1: string | { identifier: string; password?: string; email?: string }, arg2?: string) => {
    authInFlightRef.current = true;
    try {
      let credentials: { identifier: string; password?: string };
      if (typeof arg1 === 'string') {
        credentials = {
          identifier: arg1,
          password: arg2 || 'Pass@123',
        };
      } else {
        credentials = {
          identifier: arg1.identifier || arg1.email || '',
          password: arg1.password || arg2 || 'Pass@123',
        };
      }
      const data = await api.login(credentials);
      applySession(data.token, data.user, data.mandal);
    } finally {
      authInFlightRef.current = false;
    }
  };

  const googleLogin = async (options?: GoogleLoginOptions) => {
    authInFlightRef.current = true;
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken(true);
      const data = await api.googleLogin({
        idToken,
        mandalName: options?.mandalName,
        mandalCode: options?.mandalCode,
        fullName: options?.fullName,
        mobile: options?.mobile,
      });
      applySession(data.token, data.user, data.mandal);
    } catch (err: any) {
      if (err?.code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, googleAuthProvider);
        return;
      }
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        throw new Error('Google sign-in popup was closed before completing.');
      }
      if (err?.code === 'auth/unauthorized-domain') {
        throw new Error(
          `Domain "${window.location.hostname}" is not authorized in Firebase Authentication. Add this domain under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      }
      throw new Error(err?.message || 'Google sign-in failed.');
    } finally {
      authInFlightRef.current = false;
    }
  };

  const refreshMandal = async () => {
    try {
      const data = await api.getCurrentMandal();
      if (data.mandal) setMandal(data.mandal);
    } catch (e) {
      console.warn('Could not refresh mandal:', e);
    }
  };

  const register = async (payload: any) => {
    authInFlightRef.current = true;
    try {
      const data = await api.register(payload);
      applySession(data.token, data.user, data.mandal);
    } finally {
      authInFlightRef.current = false;
    }
  };

  const logout = () => {
    applySession(null, null, null);
    api.logout().catch(() => {});
    signOut(auth).catch(() => {});
  };

  const switchMandal = async (mandalId: string) => {
    authInFlightRef.current = true;
    try {
      const data = await api.switchMandal(mandalId);
      setAuthToken(data.token);
      setToken(data.token);
      setMandal(data.mandal);
      await refreshUserData();
    } finally {
      authInFlightRef.current = false;
    }
  };

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!user) return false;
    if (user.role === UserRole.SUPER_ADMIN) return true;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        mandal,
        token,
        isLoading,
        login,
        googleLogin,
        register,
        logout,
        switchMandal,
        refreshUserData,
        refreshMandal,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
