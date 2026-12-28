import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import './index.css';
import App from './App.jsx';
import LayoutHelper from './LayoutHelper.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId="831905114990-hnrast7vhti0rhb8rvegqrgvopch816g.apps.googleusercontent.com">
      <App />
      <LayoutHelper />
    </GoogleOAuthProvider>
  </StrictMode>
);
