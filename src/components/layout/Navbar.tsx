import { ArrowRight, BadgeCheck, ChevronDown, LogOut } from 'lucide-react';
import { useCallback, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { CategoryIcon } from '@/components/marketing/CategoryIcon';
import { Logo } from '@/components/marketing/Logo';
import { ButtonLink } from '@/components/ui/Button';
import { CATEGORY_SLUGS, useContent } from '@/content';
import { useAuth } from '@/features/auth/authContext';
import { useConfirmSignOut } from '@/features/auth/useConfirmSignOut';
import { useDismiss, useLockBodyScroll } from '@/hooks/useDismiss';
import { useScrollDirection } from '@/hooks/useScrollDirection';
import { useScrolled } from '@/hooks/useScrolled';
import { cn } from '@/lib/cn';

import { LanguageToggle } from './LanguageToggle';
import { MobileMenu } from './MobileMenu';
import { ScrollProgress } from './ScrollProgress';

type Menu = 'services' | 'mobile';

/**
 * Premium site header.
 * - Transparent over the dark hero. Once scrolled (or the mega-menu is open) desktop turns into a
 *   floating frosted "island"; phones get a full-width frosted bar.
 * - Phones hide the bar while reading downwards and bring it back on the first scroll up.
 * - Mobile: the bar turns brand-dark and opens a full-screen dark menu (MobileMenu).
 * - Menus are keyed to the current location, so any navigation closes them.
 */
export function Navbar() {
  const { nav, categories, common } = useContent();
  const location = useLocation();
  const scrolled = useScrolled();
  const direction = useScrollDirection();
  const { user } = useAuth();
  const confirmSignOut = useConfirmSignOut();

  const [openMenu, setOpenMenu] = useState<{ menu: Menu; key: string } | null>(null);
  const isOpen = (menu: Menu) => openMenu?.menu === menu && openMenu.key === location.key;
  const servicesOpen = isOpen('services');
  const mobileOpen = isOpen('mobile');

  const close = useCallback(() => {
    setOpenMenu(null);
  }, []);
  const onLogout = () => {
    close();
    void confirmSignOut();
  };
  const toggle = (menu: Menu) => {
    setOpenMenu(isOpen(menu) ? null : { menu, key: location.key });
  };

  const servicesRef = useRef<HTMLDivElement>(null);
  const servicesButtonRef = useRef<HTMLButtonElement>(null);
  useDismiss(servicesRef, servicesOpen, (reason) => {
    close();
    if (reason === 'escape') servicesButtonRef.current?.focus();
  });
  const headerRef = useRef<HTMLElement>(null);
  useDismiss(headerRef, mobileOpen, close);
  useLockBodyScroll(mobileOpen);

  const servicesPanelId = useId();
  const mobilePanelId = useId();

  // White frosted bar when scrolled; dark bar while the mobile menu is open.
  const solid = (scrolled || servicesOpen) && !mobileOpen;
  // Phones/tablets only: slide the bar away while reading down (never with a menu open).
  const tucked = direction === 'down' && !mobileOpen;
  const tone = solid ? 'dark' : 'light';
  const servicesActive = location.pathname.startsWith('/services');

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative rounded-full px-4 py-2 text-[0.95rem] font-medium transition-all duration-200',
      solid
        ? isActive
          ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-100'
          : 'text-ink-soft hover:bg-slate-100 hover:text-ink'
        : isActive
          ? 'bg-white/15 text-white ring-1 ring-white/20'
          : 'text-white/80 hover:bg-white/10 hover:text-white',
    );

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-0 z-50">
      {/*
        The bar lives in its own wrapper so it can slide away on phones. The fixed mobile sheet
        (MobileMenu) is a SIBLING of this wrapper on purpose: a transform or backdrop-filter on
        an ancestor becomes the containing block of fixed children and would collapse the sheet
        to the bar's height (the "menu doesn't open" bug).
      */}
      <div
        className={cn(
          'relative transition-transform duration-300 ease-out focus-within:translate-y-0',
          tucked && '-translate-y-full lg:translate-y-0',
        )}
      >
        {/* Phones and tablets: full-width frosted bar. */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-x-0 top-0 -z-10 h-[4.5rem] border-b transition-all duration-300 lg:hidden',
            mobileOpen
              ? 'border-white/10 bg-brand-950'
              : solid
                ? 'border-slate-200/70 bg-white/90 shadow-[0_8px_30px_-12px_rgb(15_23_42/0.15)] backdrop-blur-xl'
                : 'border-transparent bg-transparent',
          )}
        />
        <ScrollProgress className="lg:hidden" />
        {/* Desktop: a floating frosted island that fades in once the page scrolls. */}
        <div
          aria-hidden="true"
          className="container pointer-events-none absolute inset-x-0 top-0 -z-10 h-[4.5rem] max-lg:hidden"
        >
          <div
            className={cn(
              'relative -mx-4 my-2 h-14 overflow-hidden rounded-[1.25rem] ring-1 transition-all duration-300',
              solid
                ? 'bg-white/85 shadow-[0_12px_40px_-12px_rgb(15_23_42/0.25)] ring-slate-200/80 backdrop-blur-xl'
                : 'bg-white/0 ring-transparent',
            )}
          >
            <ScrollProgress
              className={cn('transition-opacity duration-300', !solid && 'opacity-0')}
            />
          </div>
        </div>
        <nav
          className="container flex h-[4.5rem] animate-nav-in items-center justify-between gap-4"
          aria-label="Main"
        >
          <Logo tone={solid ? 'dark' : 'light'} onClick={close} />

          {/* Desktop navigation */}
          <ul className="hidden items-center gap-0.5 lg:flex">
            <li>
              <div ref={servicesRef} className="relative">
                <button
                  ref={servicesButtonRef}
                  type="button"
                  aria-expanded={servicesOpen}
                  aria-controls={servicesPanelId}
                  onClick={() => {
                    toggle('services');
                  }}
                  className={cn(
                    linkClass({ isActive: servicesActive }),
                    'inline-flex items-center gap-1',
                  )}
                >
                  {nav.services}
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      servicesOpen && 'rotate-180',
                    )}
                    aria-hidden="true"
                  />
                </button>

                {servicesOpen ? (
                  <div
                    id={servicesPanelId}
                    className="absolute start-1/2 top-full mt-3 w-[min(54rem,calc(100vw-3rem))] -translate-x-1/2 animate-slide-down rtl:translate-x-1/2"
                  >
                    <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lift lg:grid-cols-[1fr_17rem]">
                      <div className="p-6">
                        <p className="text-sm font-semibold text-ink">{nav.servicesMenuTitle}</p>
                        <p className="text-sm text-ink-muted">{nav.servicesMenuDescription}</p>
                        <ul className="mt-4 grid grid-cols-2 gap-1">
                          {CATEGORY_SLUGS.map((slug) => (
                            <li key={slug}>
                              <Link
                                to={`/services#${slug}`}
                                onClick={close}
                                className="group flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-slate-50"
                              >
                                <CategoryIcon slug={slug} size="sm" />
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold text-ink group-hover:text-brand-800">
                                    {categories[slug].name}
                                  </span>
                                  <span className="block truncate text-xs text-ink-muted">
                                    {categories[slug].short}
                                  </span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        <Link
                          to="/services"
                          onClick={close}
                          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-900"
                        >
                          {nav.servicesMenuCta}
                          <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </div>
                      <div className="relative isolate overflow-hidden bg-brand-950 p-6 text-white">
                        <div
                          aria-hidden="true"
                          className="bg-grid-dark absolute inset-0 -z-10 opacity-60"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -end-10 -top-10 -z-10 h-40 w-40 rounded-full bg-brand-500/40 blur-2xl"
                        />
                        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent-400 text-brand-950">
                          <BadgeCheck className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <p className="mt-4 font-display text-lg font-bold">
                          {nav.servicesMenuPromoTitle}
                        </p>
                        <p className="mt-2 text-sm text-brand-100/75">
                          {nav.servicesMenuPromoBody}
                        </p>
                        <Link
                          to="/tevta"
                          onClick={close}
                          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-300 hover:text-accent-200"
                        >
                          {common.learnMore}
                          <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
            {nav.links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={linkClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Desktop actions */}
          <div className="hidden items-center gap-1.5 lg:flex">
            <LanguageToggle tone={tone} />
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className={cn(
                    'flex items-center gap-2 rounded-full py-1 pe-3 ps-1 text-[0.95rem] font-semibold transition-colors',
                    solid ? 'text-ink hover:bg-slate-100' : 'text-white hover:bg-white/10',
                  )}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-400 text-sm font-bold text-brand-950">
                    {user.fullName.charAt(0).toUpperCase() || '•'}
                  </span>
                  {nav.dashboard}
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label={nav.logout}
                  title={nav.logout}
                  className={cn(
                    'grid h-10 w-10 place-items-center rounded-xl transition-colors',
                    solid ? 'text-ink-soft hover:bg-slate-100' : 'text-white/80 hover:bg-white/10',
                  )}
                >
                  <LogOut className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-[0.95rem] font-semibold transition-colors',
                    solid ? 'text-ink hover:bg-slate-100' : 'text-white hover:bg-white/10',
                  )}
                >
                  {nav.login}
                </Link>
                <ButtonLink to="/signup" variant="accent" size="md" className="ms-1">
                  {nav.signup}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </ButtonLink>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-2 lg:hidden">
            {mobileOpen ? null : (
              <ButtonLink
                to={user ? '/dashboard' : '/signup'}
                variant="accent"
                size="sm"
                className="hidden rounded-full px-4 sm:inline-flex"
              >
                {user ? nav.dashboard : nav.signup}
              </ButtonLink>
            )}
            <LanguageToggle
              tone={tone}
              showLabel={false}
              className={cn(
                'h-11 w-11 justify-center rounded-full border px-0',
                solid ? 'border-slate-200 bg-white shadow-sm' : 'border-white/20 bg-white/10',
              )}
            />
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls={mobilePanelId}
              aria-label={mobileOpen ? nav.closeMenu : nav.openMenu}
              onClick={() => {
                toggle('mobile');
              }}
              className={cn(
                'relative grid h-11 w-11 place-items-center rounded-full border transition-all duration-300 active:scale-95',
                solid
                  ? 'border-slate-200 bg-white text-ink shadow-sm'
                  : 'border-white/20 bg-white/10 text-white',
                mobileOpen && 'border-accent-300/50 bg-accent-400 text-brand-950',
              )}
            >
              {/* Animated hamburger ⇄ close icon */}
              <span aria-hidden="true" className="relative block h-4 w-5">
                <span
                  className={cn(
                    'absolute start-0 top-0 h-0.5 w-5 rounded-full bg-current transition-all duration-300',
                    mobileOpen && 'top-[7px] rotate-45',
                  )}
                />
                <span
                  className={cn(
                    'absolute start-0 top-[7px] h-0.5 w-5 rounded-full bg-current transition-all duration-300',
                    mobileOpen && 'scale-x-0 opacity-0',
                  )}
                />
                <span
                  className={cn(
                    'absolute start-0 top-[14px] h-0.5 w-5 rounded-full bg-current transition-all duration-300',
                    mobileOpen && 'top-[7px] -rotate-45',
                  )}
                />
              </span>
            </button>
          </div>
        </nav>
      </div>

      {mobileOpen ? <MobileMenu id={mobilePanelId} onNavigate={close} onLogout={onLogout} /> : null}
    </header>
  );
}
