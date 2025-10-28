import React, { useState } from 'react';
import { Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';
import '../styles/input.css';

const Input = ({
  type = 'text',
  label,
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  error = '',
  success = '',
  icon: Icon,
  validation = null,
  showPasswordToggle = false,
  helpText,
  className = '',
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const inputType = type === 'password' && showPassword ? 'text' : type;
  const hasValidation = validation && value;
  const isValid = hasValidation ? validation.isValid : null;
  const validationMessage = hasValidation ? validation.message : '';

  const handleFocus = (e) => {
    setIsFocused(true);
    props.onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    props.onBlur?.(e);
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  // Filter out custom props that shouldn't go to DOM elements
  const getInputProps = () => {
    const inputProps = { ...props };
    
    // Remove custom props that React will complain about
    const excludedProps = [
      'helpText',
      'validation',
      'showPasswordToggle',
      'icon'
    ];
    
    excludedProps.forEach(prop => {
      delete inputProps[prop];
    });
    
    return inputProps;
  };

  return (
    <div className={`input-group ${className}`}>
      {label && (
        <label htmlFor={props.id} className="input-label">
          {label}
          {required && <span className="required-asterisk">*</span>}
        </label>
      )}

      <div className={`input-container ${isFocused ? 'focused' : ''} ${disabled ? 'disabled' : ''} ${error ? 'error' : ''} ${success ? 'success' : ''}`}>
        {Icon && (
          <div className="input-icon">
            <Icon size={20} />
          </div>
        )}

        <input
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={`input-field ${Icon ? 'with-icon' : ''} ${showPasswordToggle ? 'with-password-toggle' : ''}`}
          {...getInputProps()}
        />

        {/* Password Toggle */}
        {type === 'password' && showPasswordToggle && value && (
          <button
            type="button"
            className="password-toggle-btn"
            onClick={togglePasswordVisibility}
            disabled={disabled}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}

        {/* Validation Indicator */}
        {hasValidation && (
          <div className={`validation-indicator ${isValid ? 'valid' : 'invalid'}`}>
            {isValid ? (
              <CheckCircle size={18} className="validation-icon" />
            ) : (
              <XCircle size={18} className="validation-icon" />
            )}
          </div>
        )}
      </div>

      {/* Validation Message */}
      {hasValidation && validationMessage && (
        <div className={`validation-message ${isValid ? 'valid' : 'invalid'}`}>
          {validationMessage}
        </div>
      )}

      {/* Error Message */}
      {error && !hasValidation && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Success Message */}
      {success && !hasValidation && (
        <div className="success-message">
          {success}
        </div>
      )}

      {/* Help Text */}
      {helpText && (
        <div className="help-text">
          {helpText}
        </div>
      )}
    </div>
  );
};

export default Input;