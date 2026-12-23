import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AppThemeProvider } from './components/AppThemeProvider.tsx';
import { WinterSnowOverlay } from './components/WinterSnowOverlay.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AppThemeProvider>
      <WinterSnowOverlay />
      <App />
    </AppThemeProvider>
  </ErrorBoundary>
);

