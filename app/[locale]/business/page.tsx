/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SiteShell } from '@/components/SiteShell';
import {
  AnalyticsPanel,
  GuestListPanel,
  Kpi,
  OverviewPanel,
  PrPanel,
  PushNotification,
  PushPanel,
  QrMock,
  cx,
  type PanelCopy,
} from '@/components/business/BusinessPanels';
import s from '@/components/business/business.module.css';
import { CopyEmailButton, MobileCopyBar } from '@/components/site/CopyEmailButton';
import { FaqSection } from '@/components/site/FaqSection';
import { SectionHeader } from '@/components/site/Section';
import { getDiscoverData } from '@/lib/discover';
import {
  OG_LOCALE,
  ORGANIZATION_ID,
  absoluteUrl,
  alternatesFor,
  faqJsonLd,
  jsonLdHtml,
  type FaqItem,
} from '@/lib/seo';
import { PARTNERSHIP_EMAIL, formatCount, localizedPath } from '@/lib/site';

type Props = { params: Promise<{ locale: string }> };

type Phase = { label: string; tag: string; title: string; desc: string; items: Array<[string, string]> };
type Module = { kicker: string; title: string; sub: string; text?: string; items?: string[] };
type Card = { t: string; d: string };
type Party = { who: string; title: string; text: string };
type Step = { label: string; title: string; text: string };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Business' });
  const url = absoluteUrl(locale, '/business');
  return {
    title: { absolute: t('meta_title') },
    description: t('meta_description'),
    alternates: alternatesFor(locale, '/business'),
    openGraph: { title: t('meta_title'), description: t('meta_description'), url, type: 'website', locale: OG_LOCALE[locale] },
  };
}

function Eyebrow({ n, label }: { n: string; label: string }) {
  return (
    <span className={s.eyebrow}>
      <span className={s.n}>{n}</span>
      <span className={s.sl}>/</span>
      {label}
    </span>
  );
}

function ModuleText({ letter, m }: { letter: string; m: Module }) {
  return (
    <div className={s.t}>
      <Eyebrow n={letter} label={m.kicker} />
      <h3>{m.title}</h3>
      <p className={s.sub}>{m.sub}</p>
      {m.items ? (
        <ul>
          {m.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>{m.text}</p>
      )}
    </div>
  );
}

export default async function BusinessPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Business' });
  const discover = await getDiscoverData(locale).catch(() => null);

  const p = t.raw('panel') as PanelCopy;
  const days = t.raw('days') as string[];
  const demo = t('demo');
  const pushTitle = t('push_title');
  const pushBody = t('push_body');
  const now = t('push_now');
  const phases = t.raw('phases') as Phase[];
  const modules = t.raw('modules') as Record<'a' | 'b' | 'c' | 'd', Module>;
  const problems = t.raw('problems') as Card[];
  const parties = t.raw('parties') as Party[];
  const steps = t.raw('steps') as Step[];
  const mock = t.raw('mock') as Record<string, string> & { aud_chips: string[] };
  const usecases = t.raw('usecases') as string[];
  const reach = t.raw('reach_cards') as Card[];
  const trust = t.raw('trust') as Card[];
  const faq = t.raw('faq') as FaqItem[];

  // Proof strip: live numbers from the same data as the home page.
  const weekAhead = discover ? discover.generatedAt + 7 * 24 * 3600_000 : 0;
  const weekly = discover
    ? discover.events.filter((e) => new Date(e.startsAt).getTime() <= weekAhead).reduce((sum, e) => sum + e.checkins, 0)
    : 0;
  // Venues we don't show by name on the Business page.
  const HIDDEN_VENUES = /klein\s*ph[öo]nix/i;
  const venues = discover
    ? [...discover.venues]
        .filter((v) => !HIDDEN_VENUES.test(v.name))
        .sort((a, b) => b.checkins - a.checkins)
        .slice(0, 6)
    : [];
  const top = venues[0];
  // Venue names shown in the "Etkinlikleri Bouncinn'de" strip, in this order.
  const FEATURED_VENUES = ['74HALL', 'FLUX', 'nacht.', 'THE END', 'DUNIA'];
  const venueKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

  const pageUrl = absoluteUrl(locale, '/business');
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': `${pageUrl}#software`,
      name: 'Bouncinn Business',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description: t('schema_description'),
      url: pageUrl,
      inLanguage: ['tr', 'en'],
      areaServed: { '@type': 'City', name: 'İstanbul' },
      featureList: t.raw('schema_features') as string[],
      provider: { '@id': ORGANIZATION_ID },
    },
    faqJsonLd(`${pageUrl}#sss`, locale, faq),
  ];

  const tabs = ['01', '02', '03', '04'];

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <div className={s.root}>
        {/* HERO */}
        <section className={s.bhero}>
          <div className={cx(s.wrap, s.grid)}>
            <div>
              <span className={s.eyebrow}>{t('hero_eyebrow')}</span>
              <h1>{t('hero_title')}</h1>
              <p className={s.lead}>{t('hero_sub')}</p>
              <div className={s.hb}>
                <CopyEmailButton className="max-sm:w-full" />
                <a className={s.ghost} href="#marka">
                  {t('hero_brand_link')} ↓
                </a>
              </div>
            </div>
            <div className={s.hvis}>
              <OverviewPanel p={p} demo={demo} />
              <PushNotification
                className={s.float}
                title={pushTitle}
                body={pushBody}
                now={now}
                style={{ background: '#1a1a1a', boxShadow: '0 20px 50px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.12)' }}
              />
            </div>
          </div>
        </section>

        {/* PROBLEM */}
        <section>
          <div className={cx(s.wrap, s.prob)}>
            <p className={s.big}>
              {t.rich('problem', { em: (chunks) => <em>{chunks}</em> })}
            </p>
            <ul>
              {problems.map((item, i) => (
                <li key={item.t}>
                  <s>{i + 1}</s>
                  <div>
                    <b>{item.t}</b>
                    {item.d}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* NIGHT FLOW */}
        <section className={s.blk}>
          <div className={s.wrap}>
            <SectionHeader index={tabs[0]} kicker={t('flow_kicker')} title={t('flow_title')} subtitle={t('flow_sub')} />
            <div className={s.flow}>
              {phases.map((phase, i) => (
                <div key={phase.label} className={cx(s.phase, i === 0 && s.on)}>
                  <div className={s.ph}>
                    <span>{phase.label}</span>
                    <i>{phase.tag}</i>
                  </div>
                  <h3>{phase.title}</h3>
                  <p>{phase.desc}</p>
                  <ul>
                    {phase.items.map(([name, kind]) => (
                      <li key={name}>
                        {name}
                        <small>{kind}</small>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CRM MODULES */}
        <section>
          <div className={s.wrap}>
            <div style={{ marginTop: 32 }}>
              <SectionHeader index={tabs[1]} kicker={t('crm_kicker')} title={t('crm_title')} subtitle={t('crm_sub')} />
            </div>

            <article className={s.feat}>
              <ModuleText letter="A" m={modules.a} />
              <div className={s.v}>
                <AnalyticsPanel p={p} days={days} demo={demo} />
              </div>
            </article>

            <article className={cx(s.feat, s.rev)}>
              <ModuleText letter="B" m={modules.b} />
              <div className={s.v}>
                <GuestListPanel p={p} demo={demo} />
              </div>
            </article>

            <article className={s.feat}>
              <ModuleText letter="C" m={modules.c} />
              <div className={s.v}>
                <PrPanel p={p} demo={demo} />
              </div>
            </article>

            <article className={cx(s.feat, s.rev)}>
              <ModuleText letter="D" m={modules.d} />
              <div className={s.v}>
                <PushPanel p={p} title={pushTitle} body={pushBody} now={now} demo={t('demo_preview')} />
              </div>
            </article>
          </div>
        </section>

        {/* BRAND CAMPAIGNS */}
        <section className={s.blk} id="marka" style={{ scrollMarginTop: 96 }}>
          <div className={s.wrap}>
            <header className="mb-6 border-t border-white/[0.08] pt-5 md:mb-8">
              <Eyebrow n={tabs[2]} label={t('brand_kicker')} />
            </header>
            <div className={s.brand}>
              <div className={s.top}>
                <div>
                  <span className={s.eyebrow}>{t('brand_eyebrow')}</span>
                  <h2>{t('brand_title')}</h2>
                  <p>{t('brand_text')}</p>
                </div>
                <div className={s.tri}>
                  {parties.map((party, i) => (
                    <div key={party.who} className={cx(s.who, i === 0 && s.r, i === 2 && s.full)}>
                      <small>{party.who}</small>
                      <b>{party.title}</b>
                      <p>{party.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={s.steps}>
                {steps.map((step, i) => (
                  <div key={step.label} className={cx(s.step, i === 1 && s.aud, i === 3 && s.res)}>
                    <div className={s.n}>
                      <b>{i + 1}</b>
                      <span>{step.label}</span>
                    </div>
                    <h4>{step.title}</h4>
                    <p>{step.text}</p>
                    <div className={s.mock}>
                      {i === 0 && (
                        <div className={s.pn}>
                          <div className={s.bd} style={{ padding: 12 }}>
                            <div className={s.fl} style={{ margin: 0 }}>
                              <small style={{ fontSize: 9, color: 'rgba(255,255,255,.5)' }}>{mock.offer}</small>
                              <div
                                style={{
                                  borderRadius: 8,
                                  background: '#151515',
                                  boxShadow: '0 0 0 1px rgba(255,255,255,.08)',
                                  padding: '7px 9px',
                                  fontSize: 11,
                                  marginTop: 3,
                                }}
                              >
                                {mock.offer_value}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8, fontSize: 10 }}>
                              <div style={{ borderRadius: 8, background: '#151515', padding: 7 }}>📍 Sector 7</div>
                              <div style={{ borderRadius: 8, background: '#151515', padding: 7 }}>📅 {mock.date_short}</div>
                            </div>
                            <span className={s.btnr} style={{ display: 'block', textAlign: 'center', marginTop: 10 }}>
                              {mock.start}
                            </span>
                          </div>
                        </div>
                      )}
                      {i === 1 && (
                        <>
                          <div className={s.chips}>
                            {mock.aud_chips.map((chip, j) => (
                              <span key={chip} className={j < 2 ? s.on : undefined}>
                                {chip}
                              </span>
                            ))}
                          </div>
                          <div className={s.cnt}>
                            <small>{mock.reach}</small>
                            <b>{mock.reach_value}</b>
                          </div>
                        </>
                      )}
                      {i === 2 && (
                        <div className={s.offer}>
                          <div className={s.star}>★</div>
                          <small>SECTOR 7</small>
                          <b>Cocktail Bar</b>
                          <div className={s.det}>
                            {mock.detail}: <strong>{mock.offer_value}</strong>
                            <br />
                            {mock.last_day}: <strong>{mock.last_day_value}</strong>
                          </div>
                          <QrMock />
                          <span className={s.qrcap}>{mock.scan}</span>
                        </div>
                      )}
                      {i === 3 && (
                        <>
                          <Kpi color="#a855f7" label={mock.active} value="14" />
                          <Kpi color="#3b82f6" label={mock.sent} value={mock.sent_value} />
                          <Kpi color="#22c55e" up="22%" label={mock.used} value={mock.used_value} />
                          <span className={s.demo}>{demo}</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className={s.usecases}>
                <span className={s.eyebrow}>{t('usecases_label')}</span>
                {usecases.map((u) => (
                  <span key={u} className={s.u}>
                    {u}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* REACH */}
        <section className={s.blk}>
          <div className={s.wrap}>
            <SectionHeader index={tabs[3]} kicker={t('reach_kicker')} title={t('reach_title')} subtitle={t('reach_sub')} />
            <div className={s.reach}>
              <div className={s.rc}>
                <div className={s.img}>
                  <img src="/images/app-home-banner-v2.jpg" alt={t('banner_alt')} />
                </div>
                <div className={s.tx}>
                  <span>01</span>
                  <h4>{reach[0].t}</h4>
                  <p>{reach[0].d}</p>
                </div>
              </div>
              <div className={s.rc}>
                <div className={s.img}>
                  <PushNotification title={pushTitle} body={pushBody} now={now} style={{ width: '80%', margin: 0 }} />
                </div>
                <div className={s.tx}>
                  <span>02</span>
                  <h4>{reach[1].t}</h4>
                  <p>{reach[1].d}</p>
                </div>
              </div>
              <div className={s.rc}>
                <div className={s.img}>
                  <div className={s.igm}>
                    <small>
                      BOUNCINN × <span style={{ color: '#FF3332' }}>{t('ig_live')}</span>
                    </small>
                    <b>{t('ig_caption')}</b>
                    <small>{t('ig_sponsored')}</small>
                  </div>
                </div>
                <div className={s.tx}>
                  <span>03</span>
                  <h4>{reach[2].t}</h4>
                  <p>{reach[2].d}</p>
                </div>
              </div>
              <div className={s.rc}>
                <div className={s.img}>
                  <div className={s.mt}>
                    <div className={s.pair}>
                      <span>
                        <img src="/images/avatars/avatar-10.jpg" alt="" loading="lazy" />
                      </span>
                      <span>
                        <img src="/images/avatars/avatar-01.jpg" alt="" loading="lazy" />
                      </span>
                    </div>
                    <b>{t('match')}</b>
                    <small>{t('match_sub')}</small>
                  </div>
                </div>
                <div className={s.tx}>
                  <span>04</span>
                  <h4>{reach[3].t}</h4>
                  <p>{reach[3].d}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROOF: live numbers */}
        {weekly > 0 && top && (
          <section>
            <div className={s.wrap} style={{ marginTop: 24 }}>
              <div className={s.facts}>
                <div>
                  <b>{formatCount(weekly, locale)}</b>
                  <span>{t('facts_weekly')}</span>
                </div>
                <div>
                  <b>{formatCount(top.checkins, locale)}</b>
                  <span>{t('facts_top', { venue: top.name })}</span>
                </div>
                <div>
                  <b>{venues.length}</b>
                  <span>{t('facts_venues', { city: t('city') })}</span>
                </div>
                <div>
                  <b>18+</b>
                  <span>{t('facts_adult')}</span>
                </div>
              </div>
              <div className={s['venues-line']}>
                <span className={s.eyebrow}>{t('venues_line')}</span>
                {FEATURED_VENUES.map((name) => {
                  const match = discover?.venues.find((v) => venueKey(v.name) === venueKey(name));
                  return match ? (
                    <Link key={name} href={localizedPath(locale, `/venue/${match.id}`)}>
                      <b>{name}</b>
                    </Link>
                  ) : (
                    <b key={name}>{name}</b>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* INFRASTRUCTURE */}
        <section className={s.blk}>
          <div className={s.wrap}>
            <SectionHeader index="05" kicker={t('trust_kicker')} title={t('trust_title')} />
            <div className={s.trust}>
              {trust.map((item, i) => (
                <div key={item.t}>
                  <i>{['🔒', '⚙︎', '🛡'][i]}</i>
                  <b>{item.t}</b>
                  <p>{item.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <FaqSection
        kicker={`${t('faq_kicker')} / ${t('faq_kicker2')}`}
        title={t('faq_title')}
        subtitle={t('faq_sub')}
        introTitle={t('faq_intro_title')}
        introText={t('faq_intro_text')}
        links={[
          { href: `mailto:${PARTNERSHIP_EMAIL}`, label: PARTNERSHIP_EMAIL },
          { href: localizedPath(locale, '/'), label: t('faq_user_link') },
        ]}
        items={faq}
        deleteAccountHref={localizedPath(locale, '/delete-account')}
      />

      {/* CLOSING */}
      <div className={s.root}>
        <section className={s.blk}>
          <div className={cx(s.wrap, s.close)}>
            <span className={s.eyebrow}>{t('hero_eyebrow').split(' · ')[0]}</span>
            <h2>{t('closing_title')}</h2>
            <div className={s.row}>
              <p>{t('closing_sub')}</p>
              <CopyEmailButton variant="light" className="max-sm:w-full" />
            </div>
          </div>
        </section>
      </div>

      <MobileCopyBar title="Bouncinn Business" subtitle={PARTNERSHIP_EMAIL} />
    </SiteShell>
  );
}
