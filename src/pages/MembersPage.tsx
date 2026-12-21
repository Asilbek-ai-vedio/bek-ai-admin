import { useEffect, useState } from 'react';
import { Users, Search, Plus, Ban, MessageSquare, Loader2, RefreshCw, UserCircle2 } from 'lucide-react';
import Modal from '@/components/Modal';
import { supabase, formatDate, UserRow } from '@/lib/supabase';

interface MembersPageProps {
  refreshKey: number;
  onDataChanged: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function MembersPage({ refreshKey, onDataChanged, onToast }: MembersPageProps) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messageUser, setMessageUser] = useState<UserRow | null>(null);
  const [msgTitle, setMsgTitle] = useState('');
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false }).range(0, 999);
    if (!error && data) setUsers(data as UserRow[]);
    else if (error) onToast('error', 'Aʼzolarni yuklashda xatolik.');
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const addCredits = async (user: UserRow, amount: number) => {
    setBusyId(user.id);
    try {
      const { error } = await supabase
        .from('users')
        .update({ credits: Number(user.credits ?? 0) + amount })
        .eq('id', user.id);
      if (error) throw error;
      onToast('success', `${user.full_name || user.email} ga +${amount} tanga qoʻshildi.`);
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Tangalarni qoʻshishda xatolik.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleBlock = async (user: UserRow) => {
    const blocking = !user.is_blocked;
    const ok = window.confirm(
      blocking
        ? `${user.full_name || user.email} foydalanuvchini bloklaysizmi?`
        : `${user.full_name || user.email} blokini ochmoqchimisiz?`
    );
    if (!ok) return;
    setBusyId(user.id);
    try {
      const { error } = await supabase.from('users').update({ is_blocked: blocking }).eq('id', user.id);
      if (error) throw error;
      onToast('success', blocking ? 'Foydalanuvchi bloklandi.' : 'Blok olib tashlandi.');
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Amalni bajarishda xatolik.');
    } finally {
      setBusyId(null);
    }
  };

  const sendPersonalMessage = async () => {
    if (!messageUser || !msgTitle.trim() || !msgText.trim()) {
      onToast('error', 'Sarlavha va xabar matnini toʻliq kiriting.');
      return;
    }
    setSending(true);
    try {
      const { error } = await supabase.from('notifications').insert({
        title: msgTitle.trim(),
        message: msgText.trim(),
        user_email: messageUser.email,
        is_all: false,
      });
      if (error) throw error;
      onToast('success', 'Shaxsiy xabar yuborildi.');
      setMessageUser(null);
      setMsgTitle('');
      setMsgText('');
    } catch {
      onToast('error', 'Xabar yuborishda xatolik.');
    } finally {
      setSending(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = users.filter(
    (u) =>
      !q ||
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-blue-400" />
          <h2 className="text-2xl font-bold text-white tracking-tight">Aʼzolar</h2>
        </div>
        <button
          onClick={load}
          className="text-slate-400 hover:text-white transition p-2 rounded-xl hover:bg-white/5"
          title="Yangilash"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      <p className="text-slate-400 text-sm mb-5">Jami {users.length} ta foydalanuvchi</p>

      <div className="relative mb-5">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Ism yoki email boʻyicha qidirish..."
          className="w-full bg-[#111827] border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white text-sm placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#111827] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Foydalanuvchi topilmadi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="bg-[#111827] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all duration-200"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 overflow-hidden">
                  <UserCircle2 className="w-6 h-6 text-blue-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-white font-medium truncate">{u.full_name || 'Ism yoʻq'}</p>
                    {u.is_blocked && (
                      <span className="shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                        BLOKLANGAN
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 text-xs truncate">{u.email}</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">Roʻyxatdan oʻtgan: {formatDate(u.created_at)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-amber-400 font-bold text-lg leading-none">{u.credits ?? 0}</p>
                  <p className="text-slate-500 text-[10px] mt-1">tanga</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => addCredits(u, 10)}
                  disabled={busyId === u.id}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg hover:bg-emerald-500/20 transition active:scale-95 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  10 tanga
                </button>
                <button
                  onClick={() => addCredits(u, 50)}
                  disabled={busyId === u.id}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg hover:bg-emerald-500/20 transition active:scale-95 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  50 tanga
                </button>
                <button
                  onClick={() => toggleBlock(u)}
                  disabled={busyId === u.id}
                  className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition active:scale-95 disabled:opacity-50 ${
                    u.is_blocked
                      ? 'text-amber-400 bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20'
                      : 'text-red-400 bg-red-500/10 border-red-500/30 hover:bg-red-500/20'
                  }`}
                >
                  {busyId === u.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Ban className="w-3.5 h-3.5" />
                  )}
                  {u.is_blocked ? 'Blokni ochish' : 'Bloklash'}
                </button>
                <button
                  onClick={() => setMessageUser(u)}
                  className="ml-auto flex items-center gap-1 text-xs font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/30 px-3 py-1.5 rounded-lg hover:bg-sky-500/20 transition active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Xabar yozish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!messageUser}
        onClose={() => setMessageUser(null)}
        title={`Xabar yozish: ${messageUser?.full_name || messageUser?.email || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">Sarlavha</label>
            <input
              type="text"
              value={msgTitle}
              onChange={(e) => setMsgTitle(e.target.value)}
              placeholder="Xabar sarlavhasi"
              className="w-full bg-[#0A0E17] border border-white/10 rounded-xl py-2.5 px-3.5 text-white text-sm placeholder-slate-500 outline-none focus:border-blue-500 transition"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">Xabar matni</label>
            <textarea
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Xabar matnini kiriting..."
              rows={4}
              className="w-full bg-[#0A0E17] border border-white/10 rounded-xl py-2.5 px-3.5 text-white text-sm placeholder-slate-500 outline-none focus:border-blue-500 transition resize-none"
            />
          </div>
          <button
            onClick={sendPersonalMessage}
            disabled={sending}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-xl transition active:scale-[0.98] disabled:opacity-60"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
            Yuborish
          </button>
        </div>
      </Modal>
    </div>
  );
}
