'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';

type Provider = 'google' | 'apple';
type View = 'loading' | 'signIn' | 'confirm' | 'done';
type Busy = Provider | 'email' | 'delete' | 'signOut' | null;
type ErrorKey = 'error_credentials' | 'error_oauth' | 'error_generic' | 'error_delete' | 'error_session';

let client: SupabaseClient | null = null;

// Separate from the shared client: an admin session on this browser must never be
// offered for deletion, and this sign-in should not outlive the tab.
function getClient() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { flowType: 'pkce', storage: window.sessionStorage, storageKey: 'bouncinn_delete_account' },
  });
  return client;
}

function oauthReturnUrl() {
  // The auth server only allows returning to bouncinn.com, which redirects to www
  // with the path and query intact, so the sign-in still completes on this origin.
  const origin =
    window.location.origin === 'https://www.bouncinn.com' ? 'https://bouncinn.com' : window.location.origin;
  return `${origin}${window.location.pathname}`;
}

const buttonBase =
  'flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl px-4 text-[15px] font-bold transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:pointer-events-none disabled:opacity-50';
const inputClass =
  'h-14 rounded-2xl border-white/10 bg-black/50 px-5 text-base text-white placeholder:text-white/30 focus-visible:border-[#FF3332]/50 focus-visible:ring-[#FF3332]/50';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.500 5.500 0 0 1-2.400 3.600v3h3.900c2.300-2.100 3.500-5.200 3.500-8.800z" />
      <path fill="#34A853" d="M12 24c3.200 0 6-1.100 8-2.900l-3.900-3c-1.100.7-2.500 1.200-4.100 1.200-3.100 0-5.800-2.100-6.700-5H1.300v3.100A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600h-4a12 12 0 0 0 0 10.800l4-3.100z" />
      <path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800L20 3.200A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.900 3.600-4.900 6.700-4.900z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M17.050 20.280c-.980.950-2.050.800-3.080.350-1.090-.460-2.090-.480-3.240 0-1.440.620-2.200.440-3.060-.350C2.790 15.250 3.510 7.590 9.050 7.310c1.350.070 2.290.740 3.080.800 1.180-.240 2.310-.930 3.570-.840 1.510.120 2.650.720 3.400 1.800-3.120 1.870-2.380 5.980.480 7.130-.570 1.500-1.310 2.990-2.540 4.090zM12.030 7.250c-.150-2.230 1.660-4.070 3.740-4.250.290 2.580-2.340 4.500-3.740 4.250z" />
    </svg>
  );
}

export function DeleteAccount() {
  const t = useTranslations('DeleteAccount');
  const [view, setView] = useState<View>('loading');
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [account, setAccount] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    let active = true;

    // Also finishes the OAuth round trip when the URL carries a code.
    async function restore() {
      const auth = getClient().auth;
      const { error: callbackError } = await auth.initialize();
      const { data } = await auth.getUser();
      if (!active) return;

      if (data.user) {
        setAccount(data.user.email || data.user.id);
        setView('confirm');
        return;
      }
      if (callbackError) setError('error_oauth');
      setView('signIn');
    }

    restore().catch(() => {
      if (!active) return;
      setError('error_generic');
      setView('signIn');
    });

    // Coming back with the browser's back button restores the page mid-redirect.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(null);
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      active = false;
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  async function signInWithProvider(provider: Provider) {
    setError(null);
    setBusy(provider);
    const { error: oauthError } = await getClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: oauthReturnUrl(),
        // Let people with several Google accounts pick the right one.
        queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined,
      },
    });
    if (oauthError) {
      setError('error_oauth');
      setBusy(null);
    }
  }

  async function signInWithEmail(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy('email');
    const { data, error: signInError } = await getClient().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(null);

    if (signInError || !data.user) {
      setError(signInError?.code === 'invalid_credentials' ? 'error_credentials' : 'error_generic');
      return;
    }
    setPassword('');
    setAccount(data.user.email || data.user.id);
    setView('confirm');
  }

  async function signOut() {
    setError(null);
    setBusy('signOut');
    await getClient().auth.signOut({ scope: 'local' });
    setBusy(null);
    setView('signIn');
  }

  async function deleteAccount() {
    setError(null);
    setBusy('delete');
    const supabase = getClient();

    // Without a live session the request would go out as anonymous.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setBusy(null);
      setError('error_session');
      setView('signIn');
      return;
    }

    // Same database function the mobile app uses; it only ever deletes the caller.
    const { error: deleteError } = await supabase.rpc('delete_account');
    if (deleteError) {
      setBusy(null);
      setError('error_delete');
      return;
    }

    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    setBusy(null);
    setView('done');
  }

  const errorMessage = error ? (
    <p role="alert" className="flex gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {t(error)}
    </p>
  ) : null;

  return (
    <section className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center px-4 py-12 md:py-20">
      <div className="rounded-3xl border border-white/10 bg-[#0d0d0f] p-6 sm:p-8">
        {view === 'done' ? (
          <div role="status" className="py-6 text-center">
            <CheckCircle2 className="mx-auto size-12 text-emerald-400" aria-hidden />
            <h1 className="mt-5 text-2xl font-black tracking-tight">{t('done_title')}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">{t('done_body')}</p>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{t('title')}</h1>

            {view === 'loading' && (
              <div role="status" className="flex justify-center py-16">
                <Loader2 className="size-7 animate-spin text-white/50" aria-hidden />
                <span className="sr-only">{t('loading')}</span>
              </div>
            )}

            {view === 'signIn' && (
              <div className="mt-3 space-y-5">
                <p className="text-[15px] leading-relaxed text-white/60">{t('intro')}</p>
                {errorMessage}

                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => signInWithProvider('google')}
                    className={`${buttonBase} bg-white text-black hover:bg-white/90`}
                  >
                    {busy === 'google' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <GoogleIcon />}
                    {t('google')}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => signInWithProvider('apple')}
                    className={`${buttonBase} bg-white text-black hover:bg-white/90`}
                  >
                    {busy === 'apple' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <AppleIcon />}
                    {t('apple')}
                  </button>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold text-white/45">
                  <span className="h-px flex-1 bg-white/10" />
                  {t('or')}
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                <form onSubmit={signInWithEmail} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="delete-email" className="text-sm font-semibold text-white/80">
                      {t('email')}
                    </label>
                    <Input
                      id="delete-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="delete-password" className="text-sm font-semibold text-white/80">
                      {t('password')}
                    </label>
                    <Input
                      id="delete-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className={`${buttonBase} border border-white/15 bg-white/[0.06] text-white hover:bg-white/10`}
                  >
                    {busy === 'email' && <Loader2 className="size-5 animate-spin" aria-hidden />}
                    {t('sign_in')}
                  </button>
                </form>
              </div>
            )}

            {view === 'confirm' && (
              <div className="mt-5 space-y-5">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold text-white/50">{t('signed_in_as')}</p>
                  <p className="mt-1 break-all text-[15px] font-bold">{account}</p>
                </div>
                <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-white/70">
                  <li>{t('warning_permanent')}</li>
                  <li>{t('warning_content')}</li>
                  <li>{t('warning_subscription')}</li>
                </ul>
                {errorMessage}
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={deleteAccount}
                    className={`${buttonBase} bg-[#d92322] text-white hover:bg-[#c01d1c]`}
                  >
                    {busy === 'delete' && <Loader2 className="size-5 animate-spin" aria-hidden />}
                    {t('confirm')}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={signOut}
                    className={`${buttonBase} border border-white/15 text-white/80 hover:bg-white/[0.06]`}
                  >
                    {t('cancel')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
