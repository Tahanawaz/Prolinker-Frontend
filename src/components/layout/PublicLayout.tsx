import { Outlet, useLocation } from 'react-router-dom';

import { useContent } from '@/content';

import { BackToTop } from './BackToTop';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { ScrollManager } from './ScrollManager';

/** Shell for all public marketing pages. Each page starts with a dark hero under the navbar. */
export function PublicLayout() {
  const { common } = useContent();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="skip-link">
        {common.skipToContent}
      </a>
      <ScrollManager />
      <Navbar />
      {/* Re-keyed per page so every navigation fades the new page in. */}
      <main id="main" key={pathname} className="flex-1 animate-page-in">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
