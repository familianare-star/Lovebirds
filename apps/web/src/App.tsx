import { Router } from 'wouter';
import { AppLayout } from '@/components/navigation/AppLayout';
import { AppRoutes } from '@/routes/AppRoutes';

export const App = () => {
  return (
    <Router>
      <AppLayout>
        <AppRoutes />
      </AppLayout>
    </Router>
  );
};

export default App;
