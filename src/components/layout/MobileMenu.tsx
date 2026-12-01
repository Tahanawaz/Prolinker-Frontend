import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  MessageCircle,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';

import { CategoryIcon } from '@/components/marketing/CategoryIcon';
import { SocialIcons } from '@/components/marketing/SocialIcons';
import { Button, ButtonLink } from '@/components/ui/Button';
import { siteConfig } from '@/config/site';
import { CATEGORY_SLUGS, useContent } from '@/content';
import { useAuth } from '@/features/auth/authContext';
import { cn } from '@/lib/cn';
import { SUPPORTED_LANGUAGES } from '@/types/api';

interface MobileMenuProps {
  id: string;
  onNavigate: () => void;
  onLogout: () => Promise<void>;
}

/** Staggered entrance: each block appears a beat after the previous one. */
const stagger = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/**
 * Full-screen mobile navigation in the brand's dark "hero" style.
 * Rendered under the header bar; the header itself must not carry a
 * transform/filter or this fixed panel would collapse (see Navbar).
 */
export function MobileMenu({ id, onNavigate, onLogout }: MobileMenuProps) {
  const { user } = useAuth();
  const { nav, categories, footer, contact, common } = useContent();
  const { t, i18n } = useTranslation();

  const quickActions: { label: string; href: string; Icon: LucideIcon; external?: boolean }[] = [
    { label: contact.channels.phone, href: siteConfig.contact.phoneHref, Icon: Phone },
    {
      label: contact.channels.whatsapp,
      href: siteConfig.contact.whatsappHref,
      Icon: MessageCircle,
      external: true,
    },
    { label: contact.channels.email, href: `mailto:${siteConfig.contact.email}`, Icon: Mail },
  ];

  return (
    <nav
      id={id}
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 top-[4.5rem] animate-sheet-in overflow-y-auto overscroll-contain bg-brand-950 text-white lg:hidden"
    >
      {/* Backdrop: engineering grid + slow-moving glows, like the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="bg-grid-dark absolute inset-0 opacity-60" />
        <div className="absolute -start-24 -top-24 h-72 w-72 animate-blob rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-24 -end-24 h-72 w-72 animate-blob-slow rounded-full bg-accent-400/20 blur-3xl" />
      </div>

      <div className="container relative flex min-h-full flex-col gap-9 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-6">
        {/* ---- Services ------------------------------------------------- */}
        <section className="animate-item-in" style={stagger(40)}>
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-brand-200/70">
              {nav.services}
            </h2>
            <Link
              to="/services"
              onClick={onNavigate}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-300"
            >
              {common.viewAll}
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2.5">
            {CATEGORY_SLUGS.map((slug, index) => (
              <li key={slug} className="animate-item-in" style={stagger(80 + index * 35)}>
                <Link
                  to={`/services#${slug}`}
                  onClick={onNavigate}
                  className="group flex h-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-sm transition-all duration-200 active:scale-[0.97] active:bg-white/10"
                >
                  <CategoryIcon
                    slug={slug}
                    size="sm"
                    className="transition-transform duration-300 group-active:scale-110"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      {categories[slug].name}
                    </span>
                    <span className="block truncate text-[11px] text-brand-100/55">
                      {categories[slug].short}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ---- Main links: big, numbered ------------------------------------ */}
        <ul className="-mx-1">
          {nav.links.map((link, index) => (
            <li key={link.to} className="animate-item-in" style={stagger(380 + index * 55)}>
              <NavLink
                to={link.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-4 rounded-2xl px-3 py-3.5 transition-colors active:bg-white/5',
                    isActive && 'bg-white/[0.06]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-3 start-0 w-1 rounded-full bg-accent-400"
                      />
                    ) : null}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'w-6 font-display text-xs font-bold tabular-nums',
                        isActive ? 'text-accent-300' : 'text-brand-200/45',
                      )}
                      dir="ltr"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={cn(
                        'flex-1 font-display text-2xl font-bold tracking-tight',
                        isActive ? 'text-accent-300' : 'text-white',
                      )}
                    >
                      {link.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid h-9 w-9 place-items-center rounded-full border transition-all duration-300',
                        isActive
                          ? 'border-accent-300/60 bg-accent-400 text-brand-950'
                          : 'border-white/15 text-white/70 group-active:border-accent-300/60',
                      )}
                    >
                      <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* ---- CTA card ------------------------------------------------------- */}
        <div
          className="relative animate-item-in overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-5 ring-1 ring-white/10"
          style={stagger(680)}
        >
          <div
            aria-hidden="true"
            className="absolute -end-10 -top-10 h-32 w-32 rounded-full bg-accent-400/30 blur-2xl"
          />
          <p className="relative text-xs font-semibold uppercase tracking-[0.16em] text-accent-200">
            {footer.ctaEyebrow}
          </p>
          <p className="relative mt-1.5 font-display text-lg font-bold leading-snug">
            {footer.ctaTitle}
          </p>
          <div className="relative mt-4 grid grid-cols-2 gap-2.5">
            {user ? (
              <>
                <ButtonLink to="/dashboard" variant="accent" size="md" onClick={onNavigate}>
                  {nav.dashboard}
                </ButtonLink>
                <Button variant="glass" size="md" onClick={() => void onLogout()}>
                  {nav.logout}
                </Button>
              </>
            ) : (
              <>
                <ButtonLink to="/signup" variant="accent" size="md" onClick={onNavigate}>
                  {nav.signup}
                </ButtonLink>
                <ButtonLink to="/login" variant="glass" size="md" onClick={onNavigate}>
                  {nav.login}
                </ButtonLink>
              </>
            )}
          </div>
        </div>

        {/* ---- Language + quick contact + social ------------------------------ */}
        <div className="mt-auto animate-item-in space-y-6" style={stagger(760)}>
          <div
            role="group"
            aria-label={t('language.label')}
            className="grid grid-cols-2 rounded-2xl border border-white/10 bg-white/5 p-1"
          >
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = i18n.resolvedLanguage === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  lang={lang}
                  aria-pressed={active}
                  onClick={() => void i18n.changeLanguage(lang)}
                  className={cn(
                    'h-11 rounded-xl text-sm font-semibold transition-all duration-300',
                    lang === 'ur' && 'font-urdu',
                    active ? 'bg-white text-brand-900 shadow-sm' : 'text-white/70',
                  )}
                >
                  {t(`language.${lang}`)}
                </button>
              );
            })}
          </div>

          <ul className="grid grid-cols-3 gap-2.5">
            {quickActions.map(({ label, href, Icon, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] py-3 text-xs font-medium text-brand-100/80 transition-colors active:bg-white/10"
                >
                  <Icon className="h-5 w-5 text-accent-300" aria-hidden="true" />
                  {label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between border-t border-white/10 pt-5">
            <p className="text-xs text-brand-100/50">{footer.followUs}</p>
            <SocialIcons />
          </div>
        </div>
      </div>
    </nav>
  );
}
