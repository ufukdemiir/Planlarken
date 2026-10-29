import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Yazı tipleri uygulamayla birlikte sunulur (üçüncü taraf istek yok → gizlilik + çevrimdışı güvenilirlik)
import './fonts.css';

import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
