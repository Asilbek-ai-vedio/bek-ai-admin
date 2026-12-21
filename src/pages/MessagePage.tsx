import { useEffect, useRef, useState } from 'react';
import {
  Send,
  CreditCard,
  Save,
  Loader2,
  Trash2,
  Bell,
  MessageCircle,
  Crown,
  Ban,
  ArrowLeft,
  ChevronRight,
  LayoutGrid,
  Search,
} from 'lucide-react';
import { supabase, SettingsRow, NotificationRow, UserRow, formatDate } from '@/lib/supabase';

interface MessagePageProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

type SubPanel = 'menu' | 'chat' | 'broadcast' | 'card' | 'vip' | 'blocked';
type ExtUser = UserRow & { is_vip?: boolean };
interface ChatRow {
  id: string;
  user_email: string;
  user_name: string | null;
  sender: 'user' | 'admin';
  text: string;
  created_at: string;
}

export default function MessagePage({ onToast }: MessagePageProps) {
  const [panel, setPanel] = useState<SubPanel>('menu');

  // Broadcast state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentList, setSentList] = useState<NotificationRow[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Card state
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [supportUsername, setSupportUsername] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // VIP & Blocked state
  const [allUsers, setAllUsers] = useState<ExtUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // Support Chat state
  const [chatThreads, setChatThreads] = useState<{ email: string; name: string; lastText: string; time: string }[]>([]);
  const [activeChatEmail, setActiveChatEmail] = useState<string | null>(null);
  const [chatMsgs, setChatMsgs] = useState<ChatRow[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const loadNotifications = async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setSentList(data as NotificationRow[]);
  };

  const loadUsers = async () => {
    const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false }).range(0, 999);
    if (data) setAllUsers(data as ExtUser[]);
  };

  const loadThreads = async () => {
    const { data } = await supabase
      .from('support_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);
    if (!data) return;
    const map = new Map<string, { email: string; name: string; lastText: string; time: string }>();
    for (const row of data as ChatRow[]) {
      if (!map.has(row.user_email)) {
        map.set(row.user_email, {
          email: row.user_email,
          name: row.user_name || row.user_email.split('@')[0],
          lastText: row.text,
          time: row.created_at,
        });
      }
    }
    setChatThreads(Array.from(map.values()));
  };

  useEffect(() => {
    supabase.from('settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      if (data) {
        const s = data as SettingsRow;
        setCardNumber(s.card_number || '');
        setCardHolder(s.card_holder || '');
        setSupportUsername(s.support_username || '');
      }
    });
    loadNotifications();
    loadUsers();
    loadThreads();
  }, []);

  useEffect(() => {
    if (!activeChatEmail) return;
    supabase
      .from('support_messages')
      .select('*')
      .eq('user_email', activeChatEmail)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setChatMsgs(data as ChatRow[]);
        setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      });

    const ch = supabase
      .channel(`admin-chat-${activeChatEmail}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `user_email=eq.${activeChatEmail}` },
        (payload) => {
          const m = payload.new as ChatRow;
          setChatMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
          setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [activeChatEmail]);

  const sendBroadcast = async () => {
    if (!title.trim() || !message.trim()) {
      onToast('error', 'Sarlavha va xabar matnini kiriting.');
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({ title: title.trim(), message: message.trim(), is_all: true, user_email: null });
      if (error) throw error;
      onToast('success', 'Umumiy xabar barchaga yuborildi.');
      setTitle('');
      setMessage('');
      loadNotifications();
    } catch {
      onToast('error', 'Xatolik yuz berdi.');
    } finally {
      setSending(false);
    }
  };

  const deleteNotification = async (id: string) => {
    if (!window.confirm('Xabarni oʻchirasizmi?')) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from('notifications').delete().eq('id', id);
      if (error) throw error;
      setSentList((prev) => prev.filter((item) => item.id !== id));
      onToast('success', 'Xabar oʻchirildi.');
    } catch {
      onToast('error', 'Xatolik.');
    } finally {
      setDeletingId(null);
    }
  };

  const saveSettings = async () => {
    if (!cardNumber.trim() || !cardHolder.trim() || !supportUsername.trim()) {
      onToast('error', 'Barcha maydonlarni toʻldiring.');
      return;
    }
    setSavingSettings(true);
    try {
      const { error } = await supabase.from('settings').upsert({
        id: 1,
        card_number: cardNumber.trim(),
        card_holder: cardHolder.trim(),
        support_username: supportUsername.trim(),
      });
      if (error) throw error;
      onToast('success', 'Karta maʼlumotlari saqlandi.');
    } catch {
      onToast('error', 'Saqlashda xatolik.');
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleVip = async (u: ExtUser) => {
    setBusyUserId(u.id);
    const next = !u.is_vip;
    const { error } = await supabase.from('users').update({ is_vip: next }).eq('id', u.id);
    if (!error) {
      onToast('success', next ? 'VIP (Tekin) yoqildi.' : 'VIP oʻchirildi.');
      loadUsers();
    }
    setBusyUserId(null);
  };

  const unblockUser = async (u: ExtUser) => {
    setBusyUserId(u.id);
    const { error } = await supabase.from('users').update({ is_blocked: false }).eq('id', u.id);
    if (!error) {
      onToast('success', 'Blok olib tashlandi.');
      loadUsers();
    }
    setBusyUserId(null);
  };

  const sendAdminReply = async () => {
    const clean = replyText.trim();
    if (!clean || !activeChatEmail || sendingReply) return;
    setReplyText('');
    setSendingReply(true);
    const { data } = await supabase
      .from('support_messages')
      .insert({ user_email: activeChatEmail, sender: 'admin', text: clean, is_read: true })
      .select('*')
      .single();
    if (data) {
      setChatMsgs((prev) => (prev.some((x) => x.id === data.id) ? prev : [...prev, data as ChatRow]));
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      loadThreads();
    }
    setSendingReply(false);
  };
    const inputCls =
    'w-full bg-[#0A0E17] border border-white/10 rounded-xl py-2.5 px-3.5 text-white text-sm outline-none focus:border-blue-500';

  if (panel === 'chat') {
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0E17] flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-[#111827]">
          <button
            onClick={() => (activeChatEmail ? setActiveChatEmail(null) : setPanel('menu'))}
            className="p-2 rounded-xl bg-white/5 text-slate-300"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white truncate">
              {activeChatEmail || 'Obunachilar bilan chat'}
            </h2>
            <p className="text-[11px] text-slate-400">
              {activeChatEmail ? 'Jonli yozishma' : `${chatThreads.length} ta suhbat`}
            </p>
          </div>
        </div>

        {!activeChatEmail ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {chatThreads.length === 0 ? (
              <p className="text-center text-slate-500 text-sm py-16">Hozircha yozgan obunachilar yoʻq.</p>
            ) : (
              chatThreads.map((t) => (
                <button
                  key={t.email}
                  onClick={() => setActiveChatEmail(t.email)}
                  className="w-full flex items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-4 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{t.name}</p>
                    <p className="text-slate-400 text-xs truncate">{t.email}</p>
                    <p className="text-blue-400 text-xs truncate mt-1">{t.lastText}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMsgs.map((m) => (
                <div key={m.id} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.sender === 'admin'
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-[#111827] text-slate-200 border border-white/10 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>
                    <p className="text-[9px] opacity-60 mt-1">{formatDate(m.created_at)}</p>
                  </div>
                </div>
              ))}
              <div ref={chatBottomRef} />
            </div>
            <div className="p-3 border-t border-white/10 bg-[#111827] flex items-center gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendAdminReply()}
                placeholder="Javob yozing..."
                className="flex-1 bg-[#0A0E17] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
              />
              <button
                onClick={sendAdminReply}
                disabled={!replyText.trim() || sendingReply}
                className="w-11 h-11 rounded-xl bg-blue-600 disabled:opacity-40 flex items-center justify-center shrink-0"
              >
                <Send className="w-4.5 h-4.5 text-white" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (panel === 'broadcast') {
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0E17] flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-[#111827]">
          <button onClick={() => setPanel('menu')} className="p-2 rounded-xl bg-white/5 text-slate-300">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-white">Umumiy xabar yuborish</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div className="bg-[#111827] border border-white/10 rounded-2xl p-4 space-y-3">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sarlavha" className={inputCls} />
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Barcha obunachilarga xabar matni..." rows={3} className={`${inputCls} resize-none`} />
            <button onClick={sendBroadcast} disabled={sending} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 rounded-xl">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Hammaga yuborish
            </button>
          </div>
          <div className="bg-[#111827] border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-blue-400" />
              <h3 className="text-white font-semibold text-sm">Yuborilgan xabarlar ({sentList.length})</h3>
            </div>
            {sentList.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-4">Xabarlar yoʻq.</p>
            ) : (
              <div className="space-y-2.5">
                {sentList.map((n) => (
                  <div key={n.id} className="flex items-start justify-between gap-3 bg-[#0A0E17] border border-white/10 rounded-xl p-3">
                    <div className="min-w-0">
                      <p className="text-white text-sm font-semibold truncate">{n.title}</p>
                      <p className="text-slate-400 text-xs">{n.message}</p>
                      <p className="text-slate-600 text-[10px] mt-1">{formatDate(n.created_at)}</p>
                    </div>
                    <button onClick={() => deleteNotification(n.id)} disabled={deletingId === n.id} className="shrink-0 p-2 rounded-lg bg-red-500/10 text-red-400">
                      {deletingId === n.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
    if (panel === 'card') {
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0E17] flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-[#111827]">
          <button onClick={() => setPanel('menu')} className="p-2 rounded-xl bg-white/5 text-slate-300">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-white">Toʻlov kartasi sozlamalari</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Karta raqami (Uzcard/Humo)</label>
              <input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="8600 0000 0000 0000" inputMode="numeric" className={`${inputCls} font-mono tracking-wider`} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Karta egasi</label>
              <input type="text" value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} placeholder="KARTA EGASI" className={`${inputCls} uppercase`} />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Telegram username</label>
              <input type="text" value={supportUsername} onChange={(e) => setSupportUsername(e.target.value)} placeholder="@admin" className={inputCls} />
            </div>
            <button onClick={saveSettings} disabled={savingSettings} className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 rounded-xl">
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Saqlash
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (panel === 'vip') {
    const q = userSearch.trim().toLowerCase();
    const list = allUsers.filter((u) => !q || (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0E17] flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-[#111827]">
          <button onClick={() => setPanel('menu')} className="p-2 rounded-xl bg-white/5 text-slate-300">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-base font-bold text-white">VIP (Tekin ruxsat)</h2>
            <p className="text-[11px] text-slate-400">Obuna olmasdan ham tekin foydalanadiganlar</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input type="text" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Ism yoki email qidirish..." className={`${inputCls} pl-10`} />
          </div>
          {list.map((u) => (
            <div key={u.id} className="flex items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-3.5">
              <div className="min-w-0">
                <p className="text-white text-sm font-medium truncate">{u.full_name || 'Ism yoʻq'}</p>
                <p className="text-slate-400 text-xs truncate">{u.email}</p>
              </div>
              <button
                onClick={() => toggleVip(u)}
                disabled={busyUserId === u.id}
                className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border ${
                  u.is_vip ? 'bg-purple-600/25 border-purple-400 text-purple-300' : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                <Crown className="w-3.5 h-3.5" /> {u.is_vip ? 'VIP ✓' : 'VIP berish'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (panel === 'blocked') {
    const blockedList = allUsers.filter((u) => u.is_blocked);
    return (
      <div className="fixed inset-0 z-50 bg-[#0A0E17] flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-[#111827]">
          <button onClick={() => setPanel('menu')} className="p-2 rounded-xl bg-white/5 text-slate-300">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base font-bold text-white">Bloklanganlar ({blockedList.length})</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {blockedList.length === 0 ? (
            <p className="text-center text-slate-500 text-sm py-16">Bloklangan foydalanuvchilar yoʻq.</p>
          ) : (
            blockedList.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 bg-[#111827] border border-white/10 rounded-2xl p-3.5">
                <div className="min-w-0">
                  <p className="text-white text-sm font-medium truncate">{u.full_name || 'Ism yoʻq'}</p>
                  <p className="text-slate-400 text-xs truncate">{u.email}</p>
                </div>
                <button
                  onClick={() => unblockUser(u)}
                  disabled={busyUserId === u.id}
                  className="shrink-0 text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                >
                  Blokdan ochish
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const menuItems: { key: SubPanel; title: string; desc: string; icon: typeof MessageCircle; color: string }[] = [
    { key: 'chat', title: 'Obunachilar bilan chat', desc: `${chatThreads.length} ta suhbat`, icon: MessageCircle, color: 'text-sky-400 bg-sky-500/15' },
    { key: 'broadcast', title: 'Umumiy xabar yuborish', desc: 'Barcha obunachilarga xabar va oʻchirish', icon: Send, color: 'text-blue-400 bg-blue-500/15' },
    { key: 'card', title: 'Toʻlov kartasi sozlamalari', desc: 'Karta raqami, egasi va aloqa', icon: CreditCard, color: 'text-emerald-400 bg-emerald-500/15' },
    { key: 'vip', title: 'VIP (Tekin ruxsat)', desc: 'Obunasiz tekin foydalanuvchilar', icon: Crown, color: 'text-purple-400 bg-purple-500/15' },
    { key: 'blocked', title: 'Bloklangan foydalanuvchilar', desc: `${allUsers.filter((u) => u.is_blocked).length} ta bloklangan`, icon: Ban, color: 'text-red-400 bg-red-500/15' },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-1">
        <LayoutGrid className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white">Panellar</h2>
      </div>
      <p className="text-slate-400 text-sm mb-5">Barcha boshqaruv boʻlimlari</p>

      <div className="space-y-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => setPanel(item.key)}
              className="w-full flex items-center justify-between gap-3 bg-[#111827] border border-white/10 hover:border-blue-500/40 rounded-2xl p-4 text-left transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold text-sm truncate">{item.title}</p>
                  <p className="text-slate-400 text-xs truncate mt-0.5">{item.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
