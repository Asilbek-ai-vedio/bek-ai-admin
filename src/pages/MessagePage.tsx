import { useEffect, useState } from 'react';
import { Send, Users, CreditCard, Save, Loader2, Globe, User } from 'lucide-react';
import { supabase, SettingsRow } from '@/lib/supabase';

interface MessagePageProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function MessagePage({ onToast }: MessagePageProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'all' | 'single'>('all');
  const [targetEmail, setTargetEmail] = useState('');
  const [sending, setSending] = useState(false);

  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [supportUsername, setSupportUsername] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      const { data, error } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
      if (!error && data) {
        const s = data as SettingsRow;
        setCardNumber(s.card_number || '');
        setCardHolder(s.card_holder || '');
        setSupportUsername(s.support_username || '');
      }
      setLoadingSettings(false);
    };
    loadSettings();
  }, []);

  const sendMessage = async () => {
    if (!title.trim() || !message.trim()) {
      onToast('error', 'Sarlavha va xabar matnini toʻliq kiriting.');
      return;
    }
    if (targetType === 'single' && !targetEmail.trim()) {
      onToast('error', 'Shaxsiy xabar uchun email kiriting.');
      return;
    }
    setSending(true);
    try {
      const payload =
        targetType === 'all'
          ? { title: title.trim(), message: message.trim(), is_all: true, user_email: null }
          : { title: title.trim(), message: message.trim(), is_all: false, user_email: targetEmail.trim() };
      const { error } = await supabase.from('notifications').insert(payload);
      if (error) throw error;
      onToast('success', targetType === 'all' ? 'Umumiy xabar barcha foydalanuvchilarga yuborildi.' : 'Shaxsiy xabar yuborildi.');
      setTitle('');
      setMessage('');
      setTargetEmail('');
    } catch {
      onToast('error', 'Xabar yuborishda xatolik yuz berdi.');
    } finally {
      setSending(false);
    }
  };

  const saveSettings = async () => {
    if (!cardNumber.trim() || !cardHolder.trim() || !supportUsername.trim()) {
      onToast('error', 'Karta raqami, egasi va Telegram username kiritilishi shart.');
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
      onToast('error', 'Saqlashda xatolik yuz berdi.');
    } finally {
      setSavingSettings(false);
    }
  };

  const inputCls =
    'w-full bg-[#0A0E17] border border-white/10 rounded-xl py-2.5 px-3.5 text-white text-sm placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition';

  return (
    <div>
      <div className="flex items-center gap-3 mb-1">
        <Send className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white tracking-tight">Xabar</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">Foydalanuvchilarga xabar yuborish va toʻlov kartasini boshqarish</p>

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 shadow-lg shadow-black/20 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-semibold">Yangi xabar yuborish</h3>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            onClick={() => setTargetType('all')}
            className={`flex items-center justify-center gap-2 text-sm font-medium py-2.5 rounded-xl border transition-all duration-200 ${
              targetType === 'all'
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#0A0E17] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            Hammaga
          </button>
          <button
            onClick={() => setTargetType('single')}
            className={`flex items-center justify-center gap-2 text-sm font-medium py-2.5 rounded-xl border transition-all duration-200 ${
              targetType === 'single'
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#0A0E17] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            Bitta odamga
          </button>
        </div>

        {targetType === 'single' && (
          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-1.5">Foydalanuvchi emaili</label>
            <input
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="masalan: user@gmail.com"
              className={inputCls}
            />
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm text-slate-300 mb-1.5">Sarlavha</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Xabar sarlavhasi"
            className={inputCls}
          />
        </div>

        <div className="mb-5">
          <label className="block text-sm text-slate-300 mb-1.5">Xabar matni</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Xabar matnini kiriting..."
            rows={4}
            className={`${inputCls} resize-none`}
          />
        </div>

        <button
          onClick={sendMessage}
          disabled={sending}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Yuborish
        </button>
      </div>

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 shadow-lg shadow-black/20">
        <div className="flex items-center gap-2 mb-4">
          <CreditCard className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-semibold">Toʻlov kartasi maʼlumotlari</h3>
        </div>

        {loadingSettings ? (
          <div className="h-48 rounded-xl bg-[#0A0E17] animate-pulse" />
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Karta raqami (Uzcard/Humo)</label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="8600 0000 0000 0000"
                inputMode="numeric"
                className={`${inputCls} font-mono tracking-wider`}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Karta egasi</label>
              <input
                type="text"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder="ASILBEK"
                className={`${inputCls} uppercase`}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Telegram username</label>
              <input
                type="text"
                value={supportUsername}
                onChange={(e) => setSupportUsername(e.target.value)}
                placeholder="@admin"
                className={inputCls}
              />
            </div>
            <button
              onClick={saveSettings}
              disabled={savingSettings}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Saqlash
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
