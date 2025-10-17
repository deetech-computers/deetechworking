import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Eye, EyeOff, CheckCircle, XCircle, Phone } from 'lucide-react';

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

// Phone number validation for Ghana numbers - accepts +233 and local formats
const validateGhanaPhoneNumber = (phone) => {
  if (!phone) return { isValid: false, message: 'Phone number is required' };
  
  // Remove any spaces, dashes, or other characters except +
  const cleanPhone = phone.replace(/[-\s]/g, '');
  
  // Check for +233 format and convert to local format for validation
  let phoneToValidate = cleanPhone;
  
  if (cleanPhone.startsWith('+233')) {
    // Convert +233XXXXXXXXX to 0XXXXXXXXX
    if (cleanPhone.length === 13) {
      phoneToValidate = '0' + cleanPhone.substring(4);
    } else {
      return { isValid: false, message: '+233 number must be 13 digits total (e.g., +233241234567)' };
    }
  } else if (cleanPhone.startsWith('233')) {
    // Convert 233XXXXXXXXX to 0XXXXXXXXX
    if (cleanPhone.length === 12) {
      phoneToValidate = '0' + cleanPhone.substring(3);
    } else {
      return { isValid: false, message: '233 number must be 12 digits total (e.g., 233241234567)' };
    }
  }
  
  // Now validate the local format (0XXXXXXXXX)
  // Remove any remaining non-digit characters
  const localPhone = phoneToValidate.replace(/\D/g, '');
  
  // Check if it's exactly 10 digits starting with 0
  if (localPhone.length !== 10 || !localPhone.startsWith('0')) {
    return { isValid: false, message: 'Phone number must be 10 digits starting with 0, or use +233 format' };
  }
  
  // Check if it starts with valid Ghana prefixes
  const validPrefixes = [
    '20', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', 
    '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', 
    '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', 
    '59', '60', '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', 
    '71', '72', '73', '74', '75', '76', '77', '78', '79', '80', '81', '82', 
    '83', '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94', 
    '95', '96', '97', '98', '99'
  ];
  
  const prefix = localPhone.substring(1, 3); // Get the network prefix (after the 0)
  
  if (!validPrefixes.includes(prefix)) {
    return { isValid: false, message: 'Please enter a valid Ghana phone number' };
  }
  
  return { 
    isValid: true, 
    message: 'Valid Ghana number',
    formattedPhone: localPhone // Always store in local format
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
  
  return error.message;
};

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [phoneValidation, setPhoneValidation] = useState({ isValid: false, message: '' });

  const { signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, phone: value }));
    
    // Validate phone number in real-time
    const validation = validateGhanaPhoneNumber(value);
    setPhoneValidation(validation);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validate phone number for registration
      if (!isLogin) {
        const phoneValidation = validateGhanaPhoneNumber(formData.phone);
        if (!phoneValidation.isValid) {
          setError(phoneValidation.message);
          setLoading(false);
          return;
        }
        
        // Use the formatted phone number for submission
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
      
      // Auto-switch to registration if user not found
      if (enhancedError.includes('No account found')) {
        setTimeout(() => setIsLogin(false), 1000);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError('');
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch (error) {
      setError(getEnhancedErrorMessage(error));
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleModeSwitch = () => {
    setIsLogin(!isLogin);
    setError(''); // Clear errors when switching modes
    setPhoneValidation({ isValid: false, message: '' }); // Reset phone validation
  };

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
              >
                Create Account
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <div className="input-with-icon">
                  <User size={20} />
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    required={!isLogin}
                    placeholder="Enter your first name"
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <div className="input-with-icon">
                  <User size={20} />
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    required={!isLogin}
                    placeholder="Enter your last name"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={20} />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                placeholder="Enter your email"
              />
            </div>
          </div>

        {!isLogin && (
  <div className="form-group">
    <label htmlFor="phone">Phone Number</label>
    <div className="input-with-outer-validation">
      <div className="input-with-icon">
        <Phone size={20} />
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handlePhoneChange}
          placeholder="e.g., 024 or +23324"
          required
          className={formData.phone ? (phoneValidation.isValid ? 'input-valid' : 'input-invalid') : ''}
        />
        {formData.phone && (
          <div className={`outer-validation-indicator ${phoneValidation.isValid ? 'valid' : 'invalid'}`}>
            {phoneValidation.isValid ? (
              <CheckCircle size={18} className="validation-icon" />
            ) : (
              <XCircle size={18} className="validation-icon" />
            )}
          </div>
        )}
      </div>
    </div>
    {formData.phone && (
      <div className={`phone-validation-message ${phoneValidation.isValid ? 'valid' : 'invalid'}`}>
        {phoneValidation.message}
      </div>
    )}
    <small>Ghana number (required). Your number will be used for delivery updates and communication.</small>
  </div>
)}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-with-icon">
              <Lock size={20} />
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                placeholder="Enter your password"
                minLength="6"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            
            {/* Password strength indicator for registration */}
            {!isLogin && formData.password && (
              <PasswordStrengthIndicator password={formData.password} />
            )}
            
            {!isLogin && (
              <small>Password must be at least 6 characters long</small>
            )}
          </div>

          <button 
            type="submit" 
            className="btn auth-submit-btn"
            disabled={loading || (!isLogin && !phoneValidation.isValid)}
          >
            {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="auth-divider">
          <span>Or continue with</span>
        </div>

        <button 
          onClick={handleGoogleSignIn}
          className="google-signin-btn"
          disabled={loading}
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
              disabled={loading}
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