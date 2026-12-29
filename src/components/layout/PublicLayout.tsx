import { Outlet, useLocation, useMatch } from 'react-router-dom';

import { FeedbackProvider } from '@/components/app/Feedback';
import { useContent } from '@/content';

import { BackToTop } from './BackToTop';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { ScrollManager } from './ScrollManager';

/** Shell for all public marketing pages. Each page starts with a dark hero under the navbar. */
export function PublicLayout() {
  const { common } = useContent();
  const { pathname } = useLocation();
  const login = useMatch('/login');
  const signup = useMatch('/signup');
  const credentials = login !== null || signup !== null;

  return (
    <FeedbackProvider>
      <div className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">
          {common.skipToContent}
        </a>
        <ScrollManager />
        <Navbar />
        <main
          id="main"
          key={credentials ? 'credentials' : pathname}
          className={credentials ? 'flex-1' : 'flex-1 animate-page-in'}
        >
          <Outlet />
        </main>
        {login ? null : (
          <>
            <Footer />
            <BackToTop />
          </>
        )}
      </div>
    </FeedbackProvider>
  );
}
