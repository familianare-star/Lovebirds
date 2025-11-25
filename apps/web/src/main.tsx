import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import './index.css';
import '@fontsource/inter/400.css';
import '@fontsource/playfair-display/500.css';
import App from './App';
import { queryClient } from '@/lib/query-client';
import { ThemeProvider } from '@/providers/theme-provider';
import { AuthProvider } from '@/features/auth/auth-context';
import { ToastManager } from '@/components/ui/use-toast';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastManager>
            <App />
            <ReactQueryDevtools initialIsOpen={false} />
          </ToastManager>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
