import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

const ToastNotification = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast-notification ${type}`}>
      <div className="toast-content">
        <span className="toast-message">{message}</span>
        <button onClick={onClose} className="toast-close">
          ×
        </button>
      </div>
    </div>
  );
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    initializeAuth();
  }, []);

  const showToast = (message, type = 'success') => setToast({ message, type });
  const closeToast = () => setToast(null);

  const initializeAuth = async () => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        showToast('Authentication error. Please refresh the page.', 'error');
      } else if (session) {
        setUser(session.user);
        if (session.user.email === 'cartadaniel01@gmail.com' && !session.user.user_metadata?.role) {
          await updateAdminMetadata();
        }
      } else {
        setUser(null);
      }
      setLoading(false);

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT') {
          showToast('You have been signed out', 'info');
        }
        setUser(session?.user ?? null);
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    } catch {
      showToast('Failed to initialize authentication', 'error');
      setLoading(false);
    }
  };

  const updateAdminMetadata = async () => {
    try {
      await supabase.auth.updateUser({
        data: {
          role: 'admin',
          firstName: 'Daniel',
          lastName: 'Adjei Mensah',
          phone: '+233591755964'
        }
      });
    } catch {
      /* silently fail */
    }
  };

  const signUp = async (email, password, userData) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: userData, emailRedirectTo: `${window.location.origin}/account` }
      });
      if (error) throw error;
      showToast('Account created successfully! Please check your email.', 'success');
      return { data, error: null };
    } catch (error) {
      let message = 'Failed to create account';
      if (error.message.includes('User already registered')) message = 'Account already exists';
      else if (error.message.includes('Password')) message = 'Password must be at least 6 characters';
      else if (error.message.includes('Invalid email')) message = 'Invalid email address';
      showToast(message, 'error');
      return { data: null, error };
    }
  };

  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        let message = 'Failed to sign in';
        if (error.message.includes('Invalid login')) message = 'Invalid email or password';
        else if (error.message.includes('not confirmed')) message = 'Please confirm your email first';
        else if (error.message.includes('rate limit')) message = 'Too many attempts. Try later.';
        throw new Error(message);
      }
      if (data.user.email === 'cartadaniel01@gmail.com' && !data.user.user_metadata?.role) {
        await updateAdminMetadata();
      }
      return { data, error: null };
    } catch (error) {
      showToast(error.message, 'error');
      return { data: null, error };
    }
  };

  const signInWithGoogle = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/account` }
      });
      if (error) throw error;
      showToast('Redirecting to Google...', 'info');
      return { data, error: null };
    } catch {
      showToast('Failed to sign in with Google', 'error');
      return { data: null, error: true };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      showToast('Signed out successfully', 'info');
      return { error: null };
    } catch {
      showToast('Failed to sign out', 'error');
      return { error: true };
    }
  };

  const updateProfile = async (updates) => {
    try {
      const { data, error } = await supabase.auth.updateUser({ data: updates });
      if (error) throw error;
      showToast('Profile updated successfully!', 'success');
      return { data, error: null };
    } catch {
      showToast('Failed to update profile', 'error');
      return { data: null, error: true };
    }
  };

  const isAdmin = () => {
    const adminEmail = process.env.REACT_APP_ADMIN_EMAIL || 'cartadaniel01@gmail.com';
    return user?.email === adminEmail;
  };

  const value = {
    user,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    updateProfile,
    isAdmin,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={closeToast}
        />
      )}
      {!loading && children}
    </AuthContext.Provider>
  );
}
