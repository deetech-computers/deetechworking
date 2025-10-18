import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../config/supabase';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

// Toast Notification Component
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

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const closeToast = () => {
    setToast(null);
  };

  const initializeAuth = async () => {
    try {
      console.log('🔄 Initializing authentication...');
      
      // Get initial session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('❌ Session error:', sessionError);
        showToast('Authentication error. Please refresh the page.', 'error');
      } else if (session) {
        console.log('✅ User session found:', session.user.email);
        setUser(session.user);
        
        // If this is the admin user and doesn't have metadata, add it
        if (session.user.email === 'cartadaniel01@gmail.com' && !session.user.user_metadata?.role) {
          await updateAdminMetadata();
        }
      } else {
        console.log('ℹ️ No active session found');
        setUser(null);
      }
      
      setLoading(false);

      // Listen for auth changes - REMOVED WELCOME BACK TOAST
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        console.log('🔐 Auth state changed:', event, session?.user?.email);
        
        // REMOVED: if (event === 'SIGNED_IN') {
        // REMOVED:   showToast(`Welcome back, ${session.user.email}!`, 'success');
        // REMOVED: } else 
        if (event === 'SIGNED_OUT') {
          showToast('You have been signed out', 'info');
        }
        
        setUser(session?.user ?? null);
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    } catch (error) {
      console.error('❌ Auth initialization error:', error);
      showToast('Failed to initialize authentication', 'error');
      setLoading(false);
    }
  };

  const updateAdminMetadata = async () => {
    try {
      console.log('🔄 Updating admin metadata...');
      const { data, error } = await supabase.auth.updateUser({
        data: {
          role: 'admin',
          firstName: 'Daniel',
          lastName: 'Adjei Mensah',
          phone: '+233591755964'
        }
      });
      
      if (error) throw error;
      console.log('✅ Admin metadata updated successfully');
    } catch (error) {
      console.error('❌ Error updating admin metadata:', error);
    }
  };

  const signUp = async (email, password, userData) => {
    try {
      console.log('👤 Creating account for:', email);
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData,
          emailRedirectTo: `${window.location.origin}/account`
        }
      });
      
      if (error) throw error;
      
      showToast('Account created successfully! Please check your email to verify your account.', 'success');
      return { data, error: null };
    } catch (error) {
      console.error('❌ Sign up error:', error);
      
      let errorMessage = 'Failed to create account';
      if (error.message.includes('User already registered')) {
        errorMessage = 'An account with this email already exists';
      } else if (error.message.includes('Password should be at least')) {
        errorMessage = 'Password must be at least 6 characters long';
      } else if (error.message.includes('Invalid email')) {
        errorMessage = 'Please enter a valid email address';
      }
      
      showToast(errorMessage, 'error');
      return { data: null, error };
    }
  };

  const signIn = async (email, password) => {
    try {
      console.log('🔐 Attempting sign in for:', email);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.error('❌ Sign in error:', error.message);
        
        // Provide more specific error messages
        let errorMessage = 'Failed to sign in';
        if (error.message.includes('Invalid login credentials')) {
          errorMessage = 'Invalid email or password. Please check your credentials.';
        } else if (error.message.includes('Email not confirmed')) {
          errorMessage = 'Please check your email to confirm your account before signing in.';
        } else if (error.message.includes('Email rate limit exceeded')) {
          errorMessage = 'Too many attempts. Please try again in a few minutes.';
        }
        
        throw new Error(errorMessage);
      }
      
      console.log('✅ Sign in successful:', data.user.email);
      // REMOVED: Welcome back toast from sign in as well
      // showToast(`Welcome back, ${data.user.email.split('@')[0]}!`, 'success');
      
      // If admin user logs in without metadata, update it
      if (data.user.email === 'cartadaniel01@gmail.com' && !data.user.user_metadata?.role) {
        await updateAdminMetadata();
      }
      
      return { data, error: null };
    } catch (error) {
      console.error('❌ Sign in error:', error);
      showToast(error.message, 'error');
      return { data: null, error };
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.log('🔐 Starting Google OAuth flow');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/account`
        }
      });
      
      if (error) throw error;
      
      showToast('Redirecting to Google...', 'info');
      return { data, error: null };
    } catch (error) {
      console.error('❌ Google sign in error:', error);
      showToast('Failed to sign in with Google', 'error');
      return { data: null, error };
    }
  };

  const signOut = async () => {
    try {
      console.log('🚪 Signing out user');
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      showToast('You have been signed out successfully', 'info');
      return { error: null };
    } catch (error) {
      console.error('❌ Sign out error:', error);
      showToast('Failed to sign out', 'error');
      return { error };
    }
  };

  const updateProfile = async (updates) => {
    try {
      console.log('📝 Updating user profile');
      const { data, error } = await supabase.auth.updateUser({
        data: updates
      });
      
      if (error) throw error;
      
      showToast('Profile updated successfully!', 'success');
      return { data, error: null };
    } catch (error) {
      console.error('❌ Update profile error:', error);
      showToast('Failed to update profile', 'error');
      return { data: null, error };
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