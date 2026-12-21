import { useEffect, useState } from 'react';
import { Send, Users, CreditCard, Save, Loader2, Globe, User, Trash2, Bell } from 'lucide-react';
import { supabase, SettingsRow, NotificationRow, formatDate } from '@/lib/supabase';

interface MessagePageProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function MessagePage({ onToast }: MessagePageProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'single'>('all');
  const [targetEmail, setTargetEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sentList, setSentList] = useState<NotificationRow[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [supportUsername, setSupportUsername] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  const loadNotifications = async () => {
    const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setSentList(data as NotificationRow[]);
  };

  useEffect(() => {
    supabase.from('settings').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (!error && data) {
        const s = data as SettingsRow;
        setCardNumber(s.card_number || '');
        setCardHolder(s.card_holder || '');
        setSupportUsername(s.support_username || '');
      }
      setLoadingSettings(false);
    });
    loadNotifications();
  }, []);

  const sendMessage = async () => {
    if (!title.trim() || !message.trim()) {
      onToast('error', 'Sarlavha va matnni kiriting.');
      return;
    }
    if (targetType === 'single' && !targetEmail.trim()) {
      onToast('error', 'Email kiriting.');
      return;
    }
    setSending(true);
    try {
      const payload = targetType === 'all'
        ? { title: title.trim(), message: message.trim(), is_all: true, user_email: null }
        : { title: title.trim(), message: message.trim(), is_all: false, user_email: targetEmail.trim() };
      const { error } = await supabase.from('notifications').insert(payload);
      if (error) throw error;
      onToast('success', 'Xabar yuborildi.');
      setTitle('');
      setMessage('');
      setTargetEmail('');
      loadNotifications();
    } catch {
      onToast('error', 'Xatolik.');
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
      onToast('success', 'Saqlandi.');
    } catch {
      onToast('error', 'Xatolik.');
    } finally {
      setSavingSettings(false);
    }
  };

  const inputCls = 'w-full bg-[#0A0E17] border border-white/10 rounded-xl py-2.5 px-3.5 text-white text-sm outline-none focus:border-blue-500';

  return (
    <div>
      <div className="flex items-center gap-3 mb-1">
        <Send className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white">Xabar</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">Xabar yuborish, oʻchirish va karta sozlamalari</p>

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-semibold">Yangi xabar</h3>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button onClick={() => setTargetType('all')} className={`flex items-center justify-center gap-2 text-sm py-2.5 rounded-xl border ${targetType === 'all' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#0A0E17] border-white/10 text-slate-400'}`}>
            <Globe className="w-4 h-4" /> Hammaga
          </button>
          <button onClick={() => setTargetType('single')} className={`flex items-center justify-center gap-2 text-sm py-2.5 rounded-xl border ${targetType === 'single' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#0A0E17] border-white/10 text-slate-400'}`}>
            <User className="w-4 h-4" /> Bitta odamga
          </button>
        </div>
        {targetType === 'single' && <input type="email" value={targetEmail} onChange={(e) => setTargetEmail(e.target.value)} placeholder="Email" className={`${inputCls} mb-4`} />}
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sarlavha" className={`${inputCls} mb-4`} />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Xabar matni..." rows={3} className={`${inputCls} resize-none mb-4`} />
        <button onClick={sendMessage} disabled={sending} className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 rounded-xl">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Yuborish
        </button>
      </div>

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-semibold">Yuborilgan xabarlar ({sentList.length})</h3>
        </div>
        {sentList.length === 0 ? (
          <p className="text-slate-500 text-xs text-center py-4">Xabarlar yoʻq.</p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {sentList.map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-3 bg-[#0A0E17] border border-white/10 rounded-xl p-3.5">
                <div className="min-w-0">
                  <p className="text-white text-sm font-semibold truncate">{n.title} <span className="text-[10px] text-blue-400">({n.is_all ? 'Hammaga' : n.user_email})</span></p>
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

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-semibold">Toʻlov kartasi</h3>
        </div>
        {loadingSettings ? (
          <div className="h-36 rounded-xl bg-[#0A0E17] animate-pulse" />
        ) : (
          <div className="space-y-3">
            <input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="8600 0000 0000 0000" inputMode="numeric" className={`${inputCls} font-mono`} />
            <input type="text" value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} placeholder="KARTA EGASI" className={`${inputCls} uppercase`} />
            <input type="text" value={supportUsername} onChange={(e) => setSupportUsername(e.target.value)} placeholder="@admin" className={inputCls} />
            <button onClick={saveSettings} disabled={savingSettings} className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-semibold py-3 rounded-xl">
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Saqlash
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
