// src/components/LoadingSpinner.js
import React from 'react';

const LoadingSpinner = ({ size = 'medium', text = '' }) => {
  const sizeClass = {
    small: 'loading-spinner-small',
    medium: 'loading-spinner-medium',
    large: 'loading-spinner-large'
  }[size] || 'loading-spinner-medium';

  return (
    <div className={`loading-container ${sizeClass}`}>
      <div className="loading-spinner"></div>
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;