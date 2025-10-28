import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../config/supabase';
import { sendWelcomeEmail, sendPasswordResetEmail } from '../services/emailService';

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
        console.log('Auth state changed:', event, session);
        
        // REMOVED: Automatic toast notifications for auth state changes
        // This prevents annoying toasts when navigating between pages
        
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
      setLoading(true);
      console.log('Starting signup process for:', email);
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { 
          data: userData,
        }
      });
      
      if (error) throw error;

      console.log('Signup response:', data);

      // With email verification disabled in Supabase, user should be automatically logged in
      if (data.session) {
        setUser(data.session.user);
        
        // Send welcome email via EmailJS
        try {
          await sendWelcomeEmail(
            email, 
            `${userData.firstName} ${userData.lastName}`
          );
          console.log('Welcome email sent successfully');
        } catch (emailError) {
          console.warn('Failed to send welcome email:', emailError);
          // Don't throw error - email failure shouldn't block signup
        }
        
        showToast('🎉 Account created successfully! You are now logged in.', 'success');
        
        // Update admin metadata if needed
        if (data.session.user.email === 'cartadaniel01@gmail.com' && !data.session.user.user_metadata?.role) {
          await updateAdminMetadata();
        }
      } else {
        // Fallback - try to sign in immediately
        console.log('Attempting automatic login after signup...');
        const signInResult = await signIn(email, password);
        
        if (signInResult.error) {
          // If auto-login fails but account was created
          showToast('Account created! Please sign in with your credentials.', 'success');
        }
      }
      
      return { data, error: null };

    } catch (error) {
      console.error('Signup error:', error);
      let message = 'Failed to create account';
      if (error.message.includes('User already registered')) message = 'An account with this email already exists';
      else if (error.message.includes('Password')) message = 'Password must be at least 6 characters';
      else if (error.message.includes('Invalid email')) message = 'Please enter a valid email address';
      else if (error.message.includes('rate limit')) message = 'Too many attempts. Please try again in a few minutes.';
      
      showToast(message, 'error');
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email, password) => {
    try {
      setLoading(true);
      console.log('Signing in:', email);
      
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        let message = 'Failed to sign in';
        if (error.message.includes('Invalid login credentials')) message = 'Invalid email or password';
        else if (error.message.includes('Email not confirmed')) message = 'Please confirm your email first';
        else if (error.message.includes('rate limit')) message = 'Too many attempts. Please try again later.';
        throw new Error(message);
      }

      console.log('Signin successful:', data);

      // Update user state
      setUser(data.user);
      
      // Update admin metadata if needed
      if (data.user.email === 'cartadaniel01@gmail.com' && !data.user.user_metadata?.role) {
        await updateAdminMetadata();
      }
      
      showToast('Welcome back!', 'success');
      return { data, error: null };

    } catch (error) {
      console.error('Signin error:', error);
      showToast(error.message, 'error');
      return { data: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { 
          redirectTo: `${window.location.origin}/account`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      });
      
      if (error) throw error;
      
      showToast('Redirecting to Google...', 'info');
      return { data, error: null };
      
    } catch (error) {
      console.error('Google signin error:', error);
      showToast('Failed to sign in with Google', 'error');
      return { data: null, error: true };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setUser(null);
      showToast('Signed out successfully', 'info');
      return { error: null };
      
    } catch (error) {
      console.error('Signout error:', error);
      showToast('Failed to sign out', 'error');
      return { error: true };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.auth.updateUser({ data: updates });
      if (error) throw error;
      
      showToast('Profile updated successfully!', 'success');
      return { data, error: null };
      
    } catch (error) {
      console.error('Profile update error:', error);
      showToast('Failed to update profile', 'error');
      return { data: null, error: true };
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email) => {
    try {
      setLoading(true);
      
      // Generate a simple reset token
      const resetToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
      
      // Send reset email via EmailJS
      const emailResult = await sendPasswordResetEmail(email, resetToken);
      
      if (!emailResult.success) {
        throw new Error('Failed to send reset email');
      }
      
      showToast('Password reset instructions sent to your email!', 'success');
      return { success: true, error: null };
      
    } catch (error) {
      console.error('Password reset error:', error);
      showToast('Failed to send password reset email', 'error');
      return { success: false, error };
    } finally {
      setLoading(false);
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
    resetPassword,
    isAdmin,
    loading  // ✅ FIXED: Now exposing loading state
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
      {children}
    </AuthContext.Provider>
  );
}