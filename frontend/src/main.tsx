import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { FamilyThemeProvider } from './context/FamilyThemeContext';
import { SiteImagesProvider } from './context/SiteImagesContext';
import App from './App';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <FamilyThemeProvider>
            <SiteImagesProvider>
              <App />
            </SiteImagesProvider>
          </FamilyThemeProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
