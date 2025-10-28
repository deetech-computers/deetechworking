import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Create root (modern React 18+ method)
const container = document.getElementById('root');
const root = createRoot(container);

// Render app inside StrictMode (helps detect side effects)
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
