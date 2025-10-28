import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Phone } from 'lucide-react';
import Input from '../components/Input';
import '../App.css';
import '../styles/login.css';

// Password strength indicator component
const PasswordStrengthIndicator = ({ password }) => {
  const strength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: '' };
    
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    
    const levels = [
      { label: 'Very Weak', color: '#ef4444' },
      { label: 'Weak', color: '#f97316' },
      { label: 'Fair', color: '#eab308' },
      { label: 'Good', color: '#84cc16' },
      { label: 'Strong', color: '#22c55e' },
      { label: 'Very Strong', color: '#16a34a' }
    ];
    
    return { ...levels[score], score };
  }, [password]);

  if (!password) return null;

  return (
    <div className="password-strength">
      <div className="strength-bar">
        <div 
          className="strength-fill" 
          style={{ 
            width: `${(strength.score / 5) * 100}%`,
            backgroundColor: strength.color
          }}
        />
      </div>
      <div className="strength-label" style={{ color: strength.color }}>
        {strength.label}
      </div>
    </div>
  );
};

// Email validation function
const validateEmail = (email) => {
  if (!email) return { isValid: false, message: 'Email is required' };
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(email)) {
    return { isValid: false, message: 'Please enter a valid email address' };
  }
  
  const disposableDomains = [
    'tempmail.com', 'guerrillamail.com', 'mailinator.com', '10minutemail.com',
    'throwaway.com', 'fakeinbox.com', 'yopmail.com', 'trashmail.com',
    'disposable.com', 'temp-mail.org', 'getairmail.com', 'tmpmail.org'
  ];
  
  const domain = email.split('@')[1].toLowerCase();
  if (disposableDomains.some(disposable => domain.includes(disposable))) {
    return { isValid: false, message: 'Please use a permanent email address' };
  }
  
  const commonTypos = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'hotmial.com': 'hotmail.com',
    'outlook.cm': 'outlook.com',
    'icloud.cm': 'icloud.com'
  };
  
  if (commonTypos[domain]) {
    return { 
      isValid: false, 
      message: `Did you mean ${email.split('@')[0]}@${commonTypos[domain]}?` 
    };
  }
  
  return { isValid: true, message: 'Valid email address' };
};

// Phone number validation for Ghana numbers
const validateGhanaPhoneNumber = (phone) => {
  if (!phone) return { isValid: false, message: 'Phone number is required' };
  
  const cleanPhone = phone.replace(/[-\s]/g, '');
  let phoneToValidate = cleanPhone;
  
  if (cleanPhone.startsWith('+233')) {
    if (cleanPhone.length === 13) {
      phoneToValidate = '0' + cleanPhone.substring(4);
    } else {
      return { isValid: false, message: '+233 number must be 13 digits total (e.g., +233241234567)' };
    }
  } else if (cleanPhone.startsWith('233')) {
    if (cleanPhone.length === 12) {
      phoneToValidate = '0' + cleanPhone.substring(3);
    } else {
      return { isValid: false, message: '233 number must be 12 digits total (e.g., 233241234567)' };
    }
  }
  
  const localPhone = phoneToValidate.replace(/\D/g, '');
  
  if (localPhone.length !== 10 || !localPhone.startsWith('0')) {
    return { isValid: false, message: 'Phone number must be 10 digits starting with 0, or use +233 format' };
  }
  
  const validPrefixes = [
    '20', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', 
    '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', 
    '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', 
    '59', '60', '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', 
    '71', '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82', 
    '83', '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94', 
    '95', '96', '97', '98', '99'
  ];
  
  const prefix = localPhone.substring(1, 3);
  
  if (!validPrefixes.includes(prefix)) {
    return { isValid: false, message: 'Please enter a valid Ghana phone number' };
  }
  
  return { 
    isValid: true, 
    message: 'Valid Ghana number',
    formattedPhone: localPhone
  };
};

// Enhanced error messages for better UX
const getEnhancedErrorMessage = (error) => {
  if (!error.message) return error.message || 'An error occurred';
  
  const message = error.message.toLowerCase();
  
  if (message.includes('user not found') || message.includes('invalid login')) {
    return 'No account found with this email. Would you like to create one instead?';
  }
  
  if (message.includes('email already') || message.includes('user exists')) {
    return 'An account with this email already exists. Please sign in or use a different email.';
  }
  
  if (message.includes('password') && message.includes('weak')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  
  if (message.includes('network') || message.includes('internet')) {
    return 'Network error. Please check your connection and try again.';
  }
  
  if (message.includes('rate limit')) {
    return 'Too many attempts. Please try again in a few minutes.';
  }
  
  return error.message;
};

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [localLoading, setLocalLoading] = useState(false);
  const [error, setError] = useState('');
  const [phoneValidation, setPhoneValidation] = useState({ isValid: false, message: '' });
  const [emailValidation, setEmailValidation] = useState({ isValid: false, message: '' });

  const { signIn, signUp, signInWithGoogle, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';
  const isLoading = localLoading || authLoading;

  // Use useMemo to prevent unnecessary re-renders and stale state
  const currentEmailValidation = useMemo(() => 
    validateEmail(formData.email), 
    [formData.email]
  );

  const currentPhoneValidation = useMemo(() => 
    !isLogin ? validateGhanaPhoneNumber(formData.phone) : { isValid: true, message: '' }, 
    [formData.phone, isLogin]
  );

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, email: value }));
    // Update validation state immediately
    const validation = validateEmail(value);
    setEmailValidation(validation);
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, phone: value }));
    // Update validation state immediately
    const validation = validateGhanaPhoneNumber(value);
    setPhoneValidation(validation);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Update validation immediately for email
    if (name === 'email') {
      const validation = validateEmail(value);
      setEmailValidation(validation);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalLoading(true);
    setError('');

    try {
      // Use the current validation state instead of re-validating
      // This ensures we're using the most up-to-date validation
      if (!emailValidation.isValid) {
        setError(emailValidation.message || 'Please enter a valid email address');
        setLocalLoading(false);
        return;
      }

      // Validate phone number for registration using current state
      if (!isLogin) {
        if (!phoneValidation.isValid) {
          setError(phoneValidation.message || 'Please enter a valid phone number');
          setLocalLoading(false);
          return;
        }
        
        const submissionData = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: phoneValidation.formattedPhone || formData.phone
        };

        const { error } = await signUp(formData.email, formData.password, submissionData);
        if (error) throw error;
      } else {
        const { error } = await signIn(formData.email, formData.password);
        if (error) throw error;
      }

      navigate(from, { replace: true });
    } catch (error) {
      const enhancedError = getEnhancedErrorMessage(error);
      setError(enhancedError);
      
      if (enhancedError.includes('No account found')) {
        setTimeout(() => setIsLogin(false), 1000);
      }
    } finally {
      setLocalLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLocalLoading(true);
      setError('');
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch (error) {
      setError(getEnhancedErrorMessage(error));
      setLocalLoading(false);
    }
  };

  const handleModeSwitch = () => {
    setIsLogin(!isLogin);
    setError('');
    setPhoneValidation({ isValid: false, message: '' });
    setEmailValidation({ isValid: false, message: '' });
    // Also reset form data when switching modes
    setFormData({
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      phone: ''
    });
  };

  // Check if form is valid for submission - use current validation state
  const isFormValid = useMemo(() => {
    if (!formData.email || !formData.password) return false;
    
    if (!isLogin) {
      if (!formData.firstName || !formData.lastName || !formData.phone) return false;
      if (!emailValidation.isValid || !phoneValidation.isValid) return false;
    } else {
      if (!emailValidation.isValid) return false;
    }
    
    return true;
  }, [formData, isLogin, emailValidation.isValid, phoneValidation.isValid]);

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
          <p>
            {isLogin ? 'Sign in to your account' : 'Join DEETECH COMPUTERS today'}
            {!isLogin && (
              <span className="registration-benefits">
                ✓ Order tracking ✓ Faster checkout ✓ Exclusive deals
              </span>
            )}
          </p>
        </div>

        {error && (
          <div className={`error-message ${error.includes('No account found') ? 'suggestive' : ''}`}>
            {error}
            {error.includes('No account found') && (
              <button 
                className="suggestion-link"
                onClick={() => setIsLogin(false)}
                disabled={isLoading}
              >
                Create Account
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form seamless-input">
          {!isLogin && (
            <div className="form-row">
              <Input
                type="text"
                label="First Name"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                placeholder="Enter your first name"
                required={!isLogin}
                disabled={isLoading}
                icon={User}
                className="form-group"
              />
              <Input
                type="text"
                label="Last Name"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                placeholder="Enter your last name"
                required={!isLogin}
                disabled={isLoading}
                icon={User}
                className="form-group"
              />
            </div>
          )}

          <Input
            type="email"
            label="Email Address"
            name="email"
            value={formData.email}
            onChange={handleEmailChange}
            placeholder="Enter your email"
            required
            disabled={isLoading}
            icon={Mail}
            validation={emailValidation}
            className="form-group"
          />

          {!isLogin && (
            <Input
              type="tel"
              label="Phone Number"
              name="phone"
              value={formData.phone}
              onChange={handlePhoneChange}
              placeholder="e.g., 024 or +23324"
              required={!isLogin}
              disabled={isLoading}
              icon={Phone}
              validation={phoneValidation}
              helpText="Ghana number (required). Your number will be used for delivery updates and communication."
              className="form-group"
            />
          )}

          <Input
            type="password"
            label="Password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            placeholder="Enter your password"
            required
            disabled={isLoading}
            icon={Lock}
            showPasswordToggle={true}
            helpText={!isLogin ? "Password must be at least 6 characters long" : ""}
            className="form-group"
          />

          {/* Password Strength Indicator for Registration */}
          {!isLogin && formData.password && (
            <PasswordStrengthIndicator password={formData.password} />
          )}

          <button 
            type="submit" 
            className="btn auth-submit-btn"
            disabled={isLoading || !isFormValid}
          >
            {isLoading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="auth-divider">
          <span>Or continue with</span>
        </div>

        <button 
          onClick={handleGoogleSignIn}
          className="google-signin-btn"
          disabled={isLoading}
        >
          <img src="/google-icon.svg" alt="Google" className="google-icon" />
          Sign {isLogin ? 'in' : 'up'} with Google
        </button>

        <div className="auth-switch">
          <p>
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button 
              type="button"
              className="switch-link"
              onClick={handleModeSwitch}
              disabled={isLoading}
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        <div className="guest-notice">
          <p>
            <strong>Guest Checkout Available:</strong> You can checkout without an account, 
            but creating one saves your information for faster future orders.
          </p>
          <Link to="/products" className="btn btn-secondary">
            Continue as Guest
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;