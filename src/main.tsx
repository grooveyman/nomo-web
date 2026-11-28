import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';

import { AuthProvider } from '@/auth/AuthContext';
import { RequireRole } from '@/auth/RequireRole';
import { Layout } from '@/components/Layout';
import { HealthBanner } from '@/components/HealthBanner';
import { ThemeProvider } from '@/components/theme';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

import Login from '@/pages/Login';
import Overview from '@/pages/Overview';
import Alerts from '@/pages/Alerts';
import Numbers from '@/pages/Numbers';
import NumberDetail from '@/pages/NumberDetail';
import Review from '@/pages/Review';
import Sequences from '@/pages/Sequences';
import Tactics from '@/pages/Tactics';
import Exports from '@/pages/Exports';
import Audit from '@/pages/Audit';
import Network from '@/pages/Network';
import Demo from '@/pages/Demo';
import PublicAppeal from '@/pages/PublicAppeal';
import NotFound from '@/pages/NotFound';

/** Root: providers that need the router (navigate on logout), health banner on every page. */
function Root() {
  return (
    <AuthProvider>
      <HealthBanner />
      <Outlet />
    </AuthProvider>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/appeal', element: <PublicAppeal /> },
      {
        element: (
          <RequireRole>
            <Layout />
          </RequireRole>
        ),
        children: [
          { path: '/', element: <Overview /> },
          { path: '/alerts', element: <Alerts /> },
          { path: '/numbers', element: <Numbers /> },
          { path: '/numbers/:number', element: <NumberDetail /> },
          { path: '/review', element: <RequireRole roles={['ADMIN', 'REVIEWER']}><Review /></RequireRole> },
          { path: '/sequences', element: <RequireRole roles={['ADMIN', 'REVIEWER']}><Sequences /></RequireRole> },
          { path: '/tactics', element: <Tactics /> },
          { path: '/network', element: <RequireRole roles={['ADMIN', 'REVIEWER']}><Network /></RequireRole> },
          { path: '/exports', element: <Exports /> },
          { path: '/audit', element: <RequireRole roles={['ADMIN']}><Audit /></RequireRole> },
          { path: '/demo', element: <RequireRole roles={['ADMIN']}><Demo /></RequireRole> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={300}>
          <RouterProvider router={router} />
          <Toaster position="bottom-right" richColors={false} closeButton />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
