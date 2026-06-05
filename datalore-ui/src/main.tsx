import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App';
import { AuthProvider } from './lib/auth/auth-context';
import { DomainProvider } from './lib/domain/domain-context';
import './styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <DomainProvider>
          <App />
        </DomainProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
