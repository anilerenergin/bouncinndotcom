'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { supabase } from '@/lib/supabase';
import { Loader2, AlertTriangle, Send, Users, Search, X, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from 'use-debounce';

export default function NotificationsView() {
  const [genders, setGenders] = useState<any[]>([]);
  const [orientations, setOrientations] = useState<any[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  
  const [minAge, setMinAge] = useState('');
  const [maxAge, setMaxAge] = useState('');
  const [genderId, setGenderId] = useState('');
  const [orientationId, setOrientationId] = useState('');
  const [accountTier, setAccountTier] = useState('');
  
  const [titleEn, setTitleEn] = useState('');
  const [titleTr, setTitleTr] = useState('');
  const [titleDe, setTitleDe] = useState('');
  const [titleNl, setTitleNl] = useState('');
  
  const [messageEn, setMessageEn] = useState('');
  const [messageTr, setMessageTr] = useState('');
  const [messageDe, setMessageDe] = useState('');
  const [messageNl, setMessageNl] = useState('');
  
  const [pushType, setPushType] = useState<LinkType>('notification');
  const [pushLink, setPushLink] = useState('');
  const [detailsType, setDetailsType] = useState<LinkType>('none');
  const [deeplink, setDeeplink] = useState('');
  const [buttonText, setButtonText] = useState<Record<'en' | 'tr' | 'de' | 'nl', string>>({ en: '', tr: '', de: '', nl: '' });
  const [buttonLang, setButtonLang] = useState<'en' | 'tr' | 'de' | 'nl'>('en');
  const [searchFor, setSearchFor] = useState<'push' | 'details'>('details');
  // Image of the event/venue picked for each link (null = none picked / not event-venue).
  const [linkImages, setLinkImages] = useState<Record<'push' | 'details', { url: string; label: string } | null>>({ push: null, details: null });
  const [photoSource, setPhotoSource] = useState<'none' | 'upload' | 'details' | 'push'>('none');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchTarget, setSearchTarget] = useState<'event' | 'venue' | null>(null);
  const [modalSearchTerm, setModalSearchTerm] = useState('');
  const [debouncedModalSearch] = useDebounce(modalSearchTerm, 500);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [userCount, setUserCount] = useState<number | null>(null);
  const [isCounting, setIsCounting] = useState(false);
  const [countError, setCountError] = useState('');
  
  const [isSending, setIsSending] = useState(false);
  const [testers, setTesters] = useState<{ id: string; username: string | null; first_name: string | null; last_name: string | null; photo_url: string | null }[]>([]);
  const [selectedTesters, setSelectedTesters] = useState<Set<string>>(new Set());
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc('admin_list_test_recipients');
      if (data) {
        setTesters(data as any[]);
        setSelectedTesters(new Set((data as any[]).map((u) => u.id)));
      }
    })();
  }, []);
  const [sendError, setSendError] = useState('');
  const [sendSuccess, setSendSuccess] = useState(false);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [genRes, oriRes] = await Promise.all([
          supabase.from('genders').select('id, name'),
          supabase.from('sexual_orientations').select('id, name')
        ]);
        if (genRes.data) setGenders(genRes.data);
        if (oriRes.data) setOrientations(oriRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchOptions();
  }, []);

  const applyPreset = (which: 'push' | 'details', t: LinkType) => {
    const setType = which === 'push' ? setPushType : setDetailsType;
    const setValue = which === 'push' ? setPushLink : setDeeplink;
    setType(t);
    setLinkImages((prev) => ({ ...prev, [which]: null }));
    setPhotoSource((src) => (src === which ? 'none' : src));
    const preset = PRESETS.find((p) => p.type === t);
    if (t === 'event' || t === 'venue') {
      setValue('');
      openSearch(which, t);
    } else if (t !== 'custom') {
      setValue(preset?.value ?? '');
    }
  };

  const openSearch = (which: 'push' | 'details', t: 'event' | 'venue') => {
    setSearchFor(which);
    setSearchTarget(t);
    setShowSearchModal(true);
    setModalSearchTerm('');
    setSearchResults([]);
  };

  useEffect(() => {
    if (!showSearchModal || !searchTarget) return;
    const fetchResults = async () => {
      setIsSearching(true);
      try {
        if (searchTarget === 'event') {
          const { data, error } = await supabase.rpc('get_admin_events', {
            p_search: debouncedModalSearch || null,
            p_limit: 15,
            p_offset: 0,
            p_sort_column: 'checkin_count',
            p_sort_desc: true,
            p_status: 'not_past'
          });
          if (error) throw error;
          setSearchResults((data as any).events || []);
        } else if (searchTarget === 'venue') {
          const { data, error } = await supabase.rpc('get_admin_venues', {
            p_search: debouncedModalSearch || null,
            p_limit: 15,
            p_offset: 0,
            p_sort_column: 'checkins_count',
            p_sort_desc: true
          });
          if (error) throw error;
          setSearchResults((data as any).venues || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    };
    fetchResults();
  }, [debouncedModalSearch, showSearchModal, searchTarget]);

  const handleCalculateCount = async () => {
    setIsCounting(true);
    try {
      const params: any = {};
      if (minAge) params.p_min_age = parseInt(minAge);
      if (maxAge) params.p_max_age = parseInt(maxAge);
      if (genderId) params.p_gender_id = parseInt(genderId);
      if (orientationId) params.p_sexual_orientation_id = parseInt(orientationId);
      if (accountTier) params.p_account_tier = accountTier;
      
      setCountError('');
      const { data, error } = await supabase.rpc('admin_get_segmented_user_count', params);
      if (error) throw error;
      const n = typeof data === 'number' ? data : Number((data as any)?.count ?? data);
      if (!Number.isFinite(n)) throw new Error(`Unexpected response: ${JSON.stringify(data)}`);
      setUserCount(n);
    } catch (err: any) {
      console.error(err);
      setUserCount(null);
      setCountError(err?.message || 'Failed to calculate target size');
    } finally {
      setIsCounting(false);
    }
  };

  const resolvedPhotoUrl =
    photoSource === 'upload' ? uploadedPhotoUrl
    : photoSource === 'details' || photoSource === 'push' ? linkImages[photoSource]?.url ?? ''
    : '';

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setUploadError('Please choose an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadError('Image must be 5 MB or smaller.'); return; }
    setIsUploading(true);
    setUploadError('');
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from('notification_images').upload(path, file, {
        contentType: file.type,
        cacheControl: '31536000',
      });
      if (error) throw error;
      const { data } = supabase.storage.from('notification_images').getPublicUrl(path);
      setUploadedPhotoUrl(data.publicUrl);
      setPhotoSource('upload');
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const buildContentParams = () => {
    const params: any = {
        p_title_en: titleEn,
        p_title_tr: titleTr || titleEn,
        p_title_de: titleDe || titleEn,
        p_title_nl: titleNl || titleEn,
        p_message_en: messageEn,
        p_message_tr: messageTr || messageEn,
        p_message_de: messageDe || messageEn,
        p_message_nl: messageNl || messageEn,
        p_deeplink: deeplink || null,
        p_push_link: pushLink || null,
        p_photo_url: resolvedPhotoUrl || null,
      };
      if (deeplink) {
        (['en', 'tr', 'de', 'nl'] as const).forEach((l) => {
          if (buttonText[l].trim()) params[`p_button_text_${l}`] = buttonText[l].trim();
        });
      }
    return params;
  };

  const handleSendTest = async () => {
    if (!titleEn || !messageEn) { setSendError('English title and message are required.'); return; }
    if (!selectedTesters.size) { setSendError('Select at least one test account.'); return; }
    setIsSendingTest(true);
    setSendError('');
    setTestResult('');
    try {
      const { data, error } = await supabase.rpc('admin_send_test_notification', {
        ...buildContentParams(),
        p_user_ids: [...selectedTesters],
      });
      if (error) throw error;
      setTestResult(`Test sent to ${data ?? selectedTesters.size} account(s). Check the phone(s), then send to everyone.`);
    } catch (err: any) {
      setSendError(err.message || 'Failed to send test notification');
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleSend = async () => {
    if (!titleEn || !messageEn) {
      setSendError('English title and message are required.');
      return;
    }
    if (selectedTesters.size > 0) {
      setSendError('Deselect all test accounts before sending to everyone.');
      return;
    }
    if (!confirm(`Send this notification to ${userCount !== null ? userCount : 'all targeted'} users? This cannot be undone.`)) return;
    
    setIsSending(true);
    setSendError('');
    setSendSuccess(false);
    setTestResult('');
    
    try {
      const params: any = buildContentParams();
      
      if (minAge) params.p_min_age = parseInt(minAge);
      if (maxAge) params.p_max_age = parseInt(maxAge);
      if (genderId) params.p_gender_id = parseInt(genderId);
      if (orientationId) params.p_sexual_orientation_id = parseInt(orientationId);
      if (accountTier) params.p_account_tier = accountTier;
      
      const { data, error } = await supabase.rpc('admin_send_segmented_notification', params);
      if (error) throw error;
      
      setSendSuccess(true);
      setTimeout(() => setSendSuccess(false), 3000);
      
      // Reset fields
      setTitleEn(''); setTitleTr(''); setTitleDe(''); setTitleNl('');
      setMessageEn(''); setMessageTr(''); setMessageDe(''); setMessageNl('');
      setDeeplink('');
      setDetailsType('none');
      setButtonText({ en: '', tr: '', de: '', nl: '' });
      setPushLink('');
      setPushType('notification');
      setLinkImages({ push: null, details: null });
      setPhotoSource('none');
      setUploadedPhotoUrl('');
      
    } catch (err: any) {
      setSendError(err.message || 'Failed to send notifications');
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) return (
    <AdminLayout>
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-live-red" />
      </div>
    </AdminLayout>
  );

  return (
    <AdminLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Send Notification</h2>
        <p className="mt-1 text-sm text-white/60">Broadcast push notifications to specific segments of active users.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Segmentation */}
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
              <Users className="size-4" /> User Segmentation
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Min Age</label>
                <Input type="number" value={minAge} onChange={(e) => setMinAge(e.target.value)} placeholder="e.g. 18" className="bg-black/40 border-white/10" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Max Age</label>
                <Input type="number" value={maxAge} onChange={(e) => setMaxAge(e.target.value)} placeholder="e.g. 35" className="bg-black/40 border-white/10" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Gender</label>
                <select value={genderId} onChange={(e) => setGenderId(e.target.value)} className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white">
                  <option value="">All Genders</option>
                  {genders.map(g => <option key={g.id} value={g.id}>{g.name.en || g.id}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Orientation</label>
                <select value={orientationId} onChange={(e) => setOrientationId(e.target.value)} className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white">
                  <option value="">All Orientations</option>
                  {orientations.map(o => <option key={o.id} value={o.id}>{o.name.en || o.id}</option>)}
                </select>
              </div>
            </div>
            
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Account Tier</label>
              <select value={accountTier} onChange={(e) => setAccountTier(e.target.value)} className="h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm text-white">
                <option value="">All Tiers</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                {userCount !== null && (
                  <p className="text-sm">Targeting <strong className="text-live-red text-lg">{userCount}</strong> users</p>
                )}
                {countError && <p className="text-xs text-red-300 max-w-xs">{countError}</p>}
              </div>
              <Button onClick={handleCalculateCount} disabled={isCounting} variant="outline" className="border-white/20 hover:bg-white/10">
                {isCounting ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                Calculate Target Size
              </Button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6 space-y-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white/60">Message Content</h3>
            
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">English (Default) *</label>
              <div className="space-y-2">
                <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title" className="bg-black/40 border-white/10" />
                <textarea value={messageEn} onChange={(e) => setMessageEn(e.target.value)} placeholder="Message" rows={2} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white resize-none" />
              </div>
            </div>
            
            <details className="group">
              <summary className="text-sm font-medium text-white/60 cursor-pointer hover:text-white transition-colors">
                Add Translations (Optional)
              </summary>
              <div className="mt-4 space-y-4 pl-4 border-l-2 border-white/10">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Turkish</label>
                  <div className="space-y-2">
                    <Input value={titleTr} onChange={(e) => setTitleTr(e.target.value)} placeholder="Başlık" className="bg-black/40 border-white/10" />
                    <textarea value={messageTr} onChange={(e) => setMessageTr(e.target.value)} placeholder="Mesaj" rows={2} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white resize-none" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">German</label>
                  <div className="space-y-2">
                    <Input value={titleDe} onChange={(e) => setTitleDe(e.target.value)} placeholder="Titel" className="bg-black/40 border-white/10" />
                    <textarea value={messageDe} onChange={(e) => setMessageDe(e.target.value)} placeholder="Nachricht" rows={2} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white resize-none" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/50">Dutch</label>
                  <div className="space-y-2">
                    <Input value={titleNl} onChange={(e) => setTitleNl(e.target.value)} placeholder="Titel" className="bg-black/40 border-white/10" />
                    <textarea value={messageNl} onChange={(e) => setMessageNl(e.target.value)} placeholder="Bericht" rows={2} className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white resize-none" />
                  </div>
                </div>
              </div>
            </details>
            
            <div className="space-y-5">
              <LinkPicker
                label="1 · Push tap opens"
                hint="Where tapping the push notification takes the user (needs the latest app build; older builds open the notification detail)."
                mode="push"
                type={pushType}
                value={pushLink}
                onType={(t) => applyPreset('push', t)}
                onValue={setPushLink}
                onSearch={(t) => openSearch('push', t)}
              />
              <LinkPicker
                label="2 · Details button link"
                hint="Where the Details button on the notification detail page goes. None = no Details button."
                mode="details"
                type={detailsType}
                value={deeplink}
                onType={(t) => applyPreset('details', t)}
                onValue={setDeeplink}
                onSearch={(t) => openSearch('details', t)}
              />
              {deeplink && (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-white/50">Button text</label>
                  <p className="mb-2 text-xs text-white/40">Optional. Shown in the user&apos;s app language, falling back to English, then &quot;Details&quot;.</p>
                  <div className="mb-2 flex gap-1">
                    {(['en', 'tr', 'de', 'nl'] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setButtonLang(l)}
                        className={`rounded-md px-3 py-1 text-xs font-bold uppercase ${buttonLang === l ? 'bg-live-red text-white' : 'bg-black/40 text-white/50 hover:text-white'}`}
                      >
                        {l}{buttonText[l] ? ' •' : ''}
                      </button>
                    ))}
                  </div>
                  <Input
                    value={buttonText[buttonLang]}
                    onChange={(e) => setButtonText((prev) => ({ ...prev, [buttonLang]: e.target.value }))}
                    placeholder={buttonLang === 'en' ? 'Details' : buttonText.en || 'Details'}
                    maxLength={40}
                    className="bg-black/40 border-white/10 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-white/50">3 · Photo</label>
                <p className="mb-2 text-xs text-white/40">Optional. Shown at the top of the notification detail page in the app.</p>
                <div className="mb-3 flex flex-wrap gap-2">
                  {([
                    { key: 'none', label: 'No photo', show: true },
                    { key: 'upload', label: uploadedPhotoUrl ? 'Uploaded photo' : 'Upload photo', show: true },
                    { key: 'details', label: `Use ${detailsType} image`, show: !!linkImages.details && (detailsType === 'event' || detailsType === 'venue') },
                    { key: 'push', label: `Use push-tap ${pushType} image`, show: !!linkImages.push && (pushType === 'event' || pushType === 'venue') && linkImages.push?.url !== linkImages.details?.url },
                  ] as const).filter((o) => o.show).map((o) => (
                    <Button
                      key={o.key}
                      type="button"
                      variant={photoSource === o.key ? 'default' : 'outline'}
                      onClick={() => {
                        if (o.key === 'upload' && !uploadedPhotoUrl) { document.getElementById('notif-photo-input')?.click(); return; }
                        setPhotoSource(o.key);
                      }}
                      className={photoSource === o.key ? 'bg-live-red hover:bg-live-red/90 text-white' : 'border-white/10 bg-black/40 hover:bg-white/10 hover:text-white'}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
                <input
                  id="notif-photo-input"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { handlePhotoUpload(e.target.files?.[0]); e.target.value = ''; }}
                />
                {photoSource === 'upload' && (
                  <Button type="button" variant="link" className="h-auto px-0 text-xs text-live-red hover:text-live-red/80"
                    onClick={() => document.getElementById('notif-photo-input')?.click()} disabled={isUploading}>
                    {isUploading ? <Loader2 className="mr-1 size-3 animate-spin" /> : <ImagePlus className="mr-1 size-3" />}
                    {uploadedPhotoUrl ? 'Replace photo' : 'Choose photo'}
                  </Button>
                )}
                {isUploading && photoSource !== 'upload' && (
                  <p className="flex items-center gap-1 text-xs text-white/50"><Loader2 className="size-3 animate-spin" /> Uploading…</p>
                )}
                {uploadError && <p className="text-xs text-red-300">{uploadError}</p>}
                {resolvedPhotoUrl && (
                  <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-black/40">
                    <img src={resolvedPhotoUrl} alt="" className="max-h-56 w-full object-cover" />
                    {(photoSource === 'details' || photoSource === 'push') && (
                      <p className="truncate px-3 py-2 text-xs text-white/50">From {linkImages[photoSource]?.label}</p>
                    )}
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-dashed border-white/10 p-3 text-xs text-white/50">
                <span className="font-bold uppercase tracking-wider text-white/40">Preview: </span>
                Push tap → <span className="font-mono text-white/70">{describeLink(pushLink, 'push')}</span>
                <span className="mx-2">·</span>
                {(buttonText.en.trim() || 'Details')} button → <span className="font-mono text-white/70">{describeLink(deeplink, 'details')}</span>
              </div>
            </div>
            {sendError && (
              <div className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{sendError}</span>
              </div>
            )}
            
            {sendSuccess && (
              <div className="flex gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
                <span>Notification sent successfully!</span>
              </div>
            )}
            
            <div className="rounded-lg border border-white/10 bg-black/20 p-4 space-y-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white/50">Test first</div>
                <p className="text-xs text-white/40">Sends only to the selected admin accounts. Segment filters are ignored.</p>
              </div>
              {testers.length === 0 ? (
                <p className="text-xs text-white/40">No admin accounts found.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {testers.map((u) => {
                    const on = selectedTesters.has(u.id);
                    const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || u.username || 'Admin';
                    return (
                      <button key={u.id} type="button"
                        onClick={() => setSelectedTesters((p) => { const n = new Set(p); n.has(u.id) ? n.delete(u.id) : n.add(u.id); return n; })}
                        className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm ${on ? 'border-live-red bg-live-red/15 text-white' : 'border-white/10 bg-black/40 text-white/50 hover:text-white'}`}>
                        <span className="size-6 overflow-hidden rounded-full bg-white/10">
                          {u.photo_url && <img src={u.photo_url} alt="" className="h-full w-full object-cover" />}
                        </span>
                        {name}
                        <input type="checkbox" readOnly checked={on} className="accent-[#ff2d55]" />
                      </button>
                    );
                  })}
                </div>
              )}
              <Button onClick={handleSendTest} disabled={isSendingTest || isSending || !selectedTesters.size} variant="outline"
                className="w-full border-white/20 hover:bg-white/10 gap-2">
                {isSendingTest ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                Send only to selected ({selectedTesters.size})
              </Button>
              {testResult && <p className="text-xs text-green-300">{testResult}</p>}
            </div>

            <Button onClick={handleSend} disabled={isSending || isSendingTest || selectedTesters.size > 0} className="w-full bg-live-red hover:bg-live-red/90 text-white gap-2">
              {isSending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send to all targeted users
            </Button>
            {selectedTesters.size > 0 && (
              <p className="text-center text-xs text-white/40">Deselect all test accounts to enable sending to everyone.</p>
            )}
          </div>
        </div>
      </div>
      
      {/* Search Modal */}
      {showSearchModal && searchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowSearchModal(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#111114] p-6 shadow-2xl flex flex-col max-h-[80vh]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold text-white capitalize">Select {searchTarget}</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowSearchModal(false)} className="h-8 w-8 text-white/50 hover:text-white">
                <X className="size-4" />
              </Button>
            </div>
            
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-white/40" />
              <Input
                value={modalSearchTerm}
                onChange={(e) => setModalSearchTerm(e.target.value)}
                placeholder={`Search ${searchTarget}s...`}
                className="h-10 w-full pl-9 bg-black/40 border-white/10 text-sm focus-visible:ring-live-red/40 focus-visible:border-live-red/60"
                autoFocus
              />
            </div>
            
            <div className="flex-1 overflow-y-auto min-h-[200px] border border-white/5 rounded-lg bg-black/20">
              {isSearching ? (
                <div className="flex h-full items-center justify-center py-8">
                  <Loader2 className="size-6 animate-spin text-live-red" />
                </div>
              ) : searchResults.length === 0 ? (
                <div className="flex h-full items-center justify-center py-8 text-white/40 text-sm">
                  {modalSearchTerm ? `No ${searchTarget}s found.` : `Type to search for ${searchTarget}s...`}
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        const link = `/${searchTarget}/${item.id}`;
                        if (searchFor === 'push') setPushLink(link); else setDeeplink(link);
                        const img = item.cover_photo || item.photo_url;
                        setLinkImages((prev) => ({ ...prev, [searchFor]: img ? { url: img, label: item.title || item.name || searchTarget } : null }));
                        if (!img) setPhotoSource((src) => (src === searchFor ? 'none' : src));
                        setShowSearchModal(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-colors text-left"
                    >
                      <div className="h-10 w-10 shrink-0 rounded bg-white/10 overflow-hidden">
                        {(item.cover_photo || item.photo_url) ? (
                          <img src={item.cover_photo || item.photo_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-white/20 text-xs text-center leading-tight">No Img</div>
                        )}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-sm text-white truncate">{item.title || item.name}</div>
                        <div className="text-xs text-white/50 truncate font-mono">{item.id}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

type LinkType = 'notification' | 'none' | 'app' | 'event' | 'venue' | 'profile' | 'likes' | 'custom';

const PRESETS: { type: LinkType; label: string; value: string; only?: 'push' | 'details' }[] = [
  { type: 'notification', label: 'Notification detail', value: '', only: 'push' },
  { type: 'none', label: 'None', value: '', only: 'details' },
  { type: 'app', label: 'Open app', value: '/', only: 'push' },
  { type: 'event', label: 'Event', value: '' },
  { type: 'venue', label: 'Venue', value: '' },
  { type: 'profile', label: 'Profile', value: '/profile' },
  { type: 'likes', label: 'Likes', value: '/chat/likes/received' },
  { type: 'custom', label: 'Custom path', value: '' },
];

function describeLink(value: string, mode: 'push' | 'details') {
  if (!value || value === 'notification') return mode === 'push' ? 'notification detail' : '(no Details button)';
  if (value === '/') return 'Home';
  return value;
}

function LinkPicker(props: {
  label: string;
  hint: string;
  mode: 'push' | 'details';
  type: LinkType;
  value: string;
  onType: (t: LinkType) => void;
  onValue: (v: string) => void;
  onSearch: (t: 'event' | 'venue') => void;
}) {
  const { label, hint, mode, type, value, onType, onValue, onSearch } = props;
  const presets = PRESETS.filter((p) => !p.only || p.only === mode);
  return (
    <div>
      <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-white/50">{label}</label>
      <p className="mb-2 text-xs text-white/40">{hint}</p>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {presets.map((p) => (
          <Button
            key={p.type}
            variant={type === p.type ? 'default' : 'outline'}
            onClick={() => onType(p.type)}
            className={type === p.type ? 'bg-live-red hover:bg-live-red/90 text-white' : 'border-white/10 bg-black/40 hover:bg-white/10 hover:text-white'}
          >
            {p.label}
          </Button>
        ))}
      </div>
      <Input
        value={value}
        onChange={(e) => onValue(e.target.value)}
        placeholder={type === 'custom' ? 'e.g. /event/<id>, bouncinn://..., https://bouncinn.com/...' : describeLink('', mode)}
        className="bg-black/40 border-white/10 text-sm"
        readOnly={type !== 'custom' && type !== 'profile'}
      />
      {(type === 'event' || type === 'venue') && (
        <Button
          variant="link"
          className="px-0 text-live-red hover:text-live-red/80 h-auto mt-2 text-xs"
          onClick={() => onSearch(type)}
        >
          {value ? `Pick another ${type}` : `Pick ${type}`}
        </Button>
      )}
    </div>
  );
}
