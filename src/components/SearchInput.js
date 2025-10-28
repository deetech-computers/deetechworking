import React, { useState, useEffect, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import '../styles/search-input.css';

const SearchInput = ({ 
  value, 
  onChange, 
  onSearch, // New prop for actual search execution
  placeholder = "Search products...",
  className = "",
  onClear,
  autoFocus = false,
  minChars = 2, // Minimum characters before searching
  delay = 4000// Debounce delay in milliseconds
}) => {
  const [inputValue, setInputValue] = useState(value || '');
  const [isTyping, setIsTyping] = useState(false);

  // Sync with external value changes
  useEffect(() => {
    setInputValue(value || '');
  }, [value]);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((searchTerm) => {
      setIsTyping(false);
      if (searchTerm.trim().length >= minChars || searchTerm.trim() === '') {
        onSearch?.(searchTerm.trim());
      }
    }, delay),
    [onSearch, minChars, delay]
  );

  const handleInputChange = (newValue) => {
    setInputValue(newValue);
    setIsTyping(true);
    
    // Call onChange immediately for responsive UI
    onChange?.(newValue);
    
    // Debounce the actual search
    debouncedSearch(newValue);
  };

  const handleClear = () => {
    setInputValue('');
    setIsTyping(false);
    onChange?.('');
    onSearch?.('');
    onClear?.();
  };

  const handleKeyPress = (e) => {
    // Allow manual search with Enter key
    if (e.key === 'Enter') {
      debouncedSearch.cancel(); // Cancel any pending debounced search
      setIsTyping(false);
      onSearch?.(inputValue.trim());
    }
  };

  return (
    <div className={`search-input-container ${className}`}>
      <div className="search-input-wrapper">
        <Search size={20} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyPress={handleKeyPress}
          autoFocus={autoFocus}
        />
        {inputValue && (
          <div className="search-controls">
            {isTyping && (
              <span className="typing-indicator" aria-label="Typing...">
                ...
              </span>
            )}
            <button 
              className="clear-search-btn"
              onClick={handleClear}
              aria-label="Clear search"
              type="button"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
      
      {/* Helper text */}
      {inputValue.length > 0 && inputValue.length < minChars && (
        <div className="search-hint">
          Type at least {minChars} characters to search
        </div>
      )}
    </div>
  );
};

// Debounce utility function
function debounce(func, wait) {
  let timeout;
  const debounced = function(...args) {
    const later = () => {
      clearTimeout(timeout);
      func.apply(this, args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
  
  debounced.cancel = function() {
    clearTimeout(timeout);
  };
  
  return debounced;
}

export default SearchInput;