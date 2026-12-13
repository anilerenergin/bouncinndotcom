'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import type { LegalTab } from './legal-tabs';


type Props = {
  /** When set, the page shows a single agreement at /legal/{n}; tabs link to /legal/{m}. */
  initialTab?: LegalTab;
  linkTabs?: boolean;
};

export default function LegalView({ initialTab = 'kvkk', linkTabs = false }: Props) {
  const t = useTranslations('Index');
  const params = useParams<{ locale?: string }>();
  const localePrefix = params?.locale && params.locale !== 'en' ? `/${params.locale}` : '';
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  const tabs = [
    { id: 'kvkk', label: t('kvkk_title') },
    { id: 'community', label: t('community_title') },
    { id: 'terms', label: t('terms_title') },
    { id: 'privacy', label: t('privacy_title') },
  ] as const;

  const contentMap = {
    kvkk: t('kvkk_content'),
    community: t('community_content'),
    terms: t('terms_content'),
    privacy: t('privacy_content'),
  };

  return (
    <main className="min-h-screen bg-[#09090B] text-white selection:bg-live-red/30 pt-24 pb-16">
      
      {/* Simple Navbar */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-[#09090B]/80 backdrop-blur-[20px] border-b border-white/5">
        <div className="w-full max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white/70 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Back</span>
          </Link>
          <div className="text-[16px] font-bold tracking-tight text-white">{t('legal_title')}</div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 mt-12 flex flex-col md:flex-row gap-12">
        
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 flex-shrink-0 flex flex-col gap-2">
          {tabs.map((tab, index) => linkTabs ? (
            <Link
              key={tab.id}
              href={`${localePrefix}/legal/${index + 1}`}
              className={`text-left px-4 py-3 rounded-xl transition-all ${
                activeTab === tab.id
                  ? 'bg-white/10 text-white font-medium'
                  : 'text-white/50 hover:bg-white/5 hover:text-white/80'
              }`}
            >
              {tab.label}
            </Link>
          ) : (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-left px-4 py-3 rounded-xl transition-all ${
                activeTab === tab.id 
                  ? 'bg-white/10 text-white font-medium' 
                  : 'text-white/50 hover:bg-white/5 hover:text-white/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-6 md:p-10">
          <h1 className="text-2xl font-bold mb-8">{tabs.find(t => t.id === activeTab)?.label}</h1>
          <div className="prose prose-invert max-w-none">
            {contentMap[activeTab].split('\n').map((paragraph, idx) => (
              paragraph ? <p key={idx} className="text-white/70 leading-relaxed mb-4">{paragraph}</p> : <br key={idx} />
            ))}
          </div>
        </div>
      </div>

    </main>
  );
}
