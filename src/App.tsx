import React, { Suspense, lazy, useEffect } from 'react';
import { BentoDashboardPage } from './pages/BentoDashboardPage';

const QuizPage = lazy(() =>
  import('./pages/QuizPage').then((m) => ({ default: m.QuizPage }))
);
const HasilPage = lazy(() =>
  import('./pages/HasilPage').then((m) => ({ default: m.HasilPage }))
);

function normalizeRoutePath(pathname: string): '/' | '/quiz' | '/hasil' {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/quiz') return '/quiz';
  if (clean === '/hasil') return '/hasil';
  return '/';
}

const PageLoader: React.FC = () => (
  <div className="aqua-bento-bg min-h-screen flex items-center justify-center font-poppins">
    <div className="w-10 h-10 rounded-full border-4 border-[#BAE6FD] border-t-[#0284C7] animate-spin" />
  </div>
);

export const App: React.FC = () => {
  const route =
    typeof window !== 'undefined'
      ? normalizeRoutePath(window.location.pathname)
      : '/';

  useEffect(() => {
    if (route === '/quiz') {
      document.title = 'Uji Usability Dashboard ISPU DKI Jakarta';
    } else if (route === '/hasil') {
      document.title = 'Analitik Hasil Uji • Dashboard ISPU DKI Jakarta';
    } else {
      document.title = 'ISPU DKI Jakarta • Air Quality Monitoring & Analytics';
    }
  }, [route]);

  if (route === '/quiz') {
    return (
      <Suspense fallback={<PageLoader />}>
        <QuizPage />
      </Suspense>
    );
  }

  if (route === '/hasil') {
    return (
      <Suspense fallback={<PageLoader />}>
        <HasilPage />
      </Suspense>
    );
  }

  return <BentoDashboardPage />;
};

export default App;
