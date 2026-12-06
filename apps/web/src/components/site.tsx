import { getLegalDoc, OPERATOR, type LegalDocKey, type LegalLocale } from '@ab/legal';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { otherLocale, PATHS, UI, type PageKey } from '@/lib/site';

const NAV: Exclude<PageKey, 'home'>[] = ['privacy', 'terms', 'deletion', 'support'];

export function SiteShell({
  locale,
  page,
  children,
}: {
  locale: LegalLocale;
  page: PageKey;
  children: ReactNode;
}) {
  const ui = UI[locale];
  const other = otherLocale(locale);
  return (
    <>
      <header className="header">
        <div className="wrap header-row">
          <Link href={PATHS[locale].home} className="brand" aria-label="Ankara Burada">
            <Image src="/logo-mark.svg" alt="" width={32} height={32} priority />
            <span>
              Ankara <span className="brand-accent">burada</span>
            </span>
          </Link>
          <Link href={PATHS[other][page]} className="lang" hrefLang={other} lang={other}>
            {ui.switchTo}
          </Link>
        </div>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        <div className="wrap footer-inner">
          <nav aria-label={locale === 'tr' ? 'Alt menü' : 'Footer'} className="footer-nav">
            {NAV.map((key) => (
              <Link
                key={key}
                href={PATHS[locale][key]}
                aria-current={page === key ? 'page' : undefined}
              >
                {ui.nav[key]}
              </Link>
            ))}
          </nav>
          <p className="muted small">
            © {new Date().getFullYear()} Ankara Burada · {OPERATOR.name}. {ui.rights}
          </p>
        </div>
      </footer>
    </>
  );
}

export function LegalPage({ locale, doc }: { locale: LegalLocale; doc: LegalDocKey }) {
  const content = getLegalDoc(doc, locale);
  const ui = UI[locale];
  const updated = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {
    dateStyle: 'long',
  }).format(new Date(`${OPERATOR.updatedAt}T12:00:00Z`));
  return (
    <SiteShell locale={locale} page={doc}>
      <article className="wrap narrow doc">
        <h1>{content.title}</h1>
        <p className="muted">
          {ui.updated}: {updated}
        </p>
        {OPERATOR.isDraft ? (
          <p className="draft" role="note">
            {ui.draft}
          </p>
        ) : null}
        {content.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </article>
    </SiteShell>
  );
}

export function SupportPage({ locale }: { locale: LegalLocale }) {
  const ui = UI[locale];
  return (
    <SiteShell locale={locale} page="support">
      <article className="wrap narrow doc">
        <h1>{ui.supportTitle}</h1>
        <p className="muted">{ui.supportIntro}</p>
        {ui.supportItems.map((item) => (
          <details key={item.q} className="faq">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
        <section className="contact">
          <h2>{ui.contact}</h2>
          <p>
            <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          </p>
          <p className="muted">
            <Link href={PATHS[locale].deletion}>{ui.nav.deletion}</Link> ·{' '}
            <Link href={PATHS[locale].privacy}>{ui.nav.privacy}</Link>
          </p>
        </section>
      </article>
    </SiteShell>
  );
}

export function HomePage({ locale }: { locale: LegalLocale }) {
  const ui = UI[locale];
  return (
    <SiteShell locale={locale} page="home">
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">{ui.tagline}</p>
          <h1>{ui.heroTitle}</h1>
          <p className="lead">{ui.heroBody}</p>
          <p className="soon">{ui.soon}</p>
        </div>
      </section>
      <section className="wrap features">
        {ui.features.map((f) => (
          <div key={f.title} className="card">
            <h2>{f.title}</h2>
            <p className="muted">{f.body}</p>
          </div>
        ))}
      </section>
      <section className="wrap">
        <div className="card business">
          <h2>{ui.business.title}</h2>
          <p className="muted">{ui.business.body}</p>
          <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
        </div>
      </section>
    </SiteShell>
  );
}
