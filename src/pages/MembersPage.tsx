import { useEffect, useState } from 'react';
import { Users, Search, Plus, Minus, Ban, Loader2, RefreshCw, UserCircle2, Coins } from 'lucide-react';
import Modal from '@/components/Modal';
import { supabase, formatDate, UserRow } from '@/lib/supabase';

interface MembersPageProps {
  refreshKey: number;
  onDataChanged: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

type ExtUser = UserRow & { is_vip?: boolean };

export default function MembersPage({ refreshKey, onDataChanged, onToast }: MembersPageProps) {
  const [users, setUsers] = useState<ExtUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creditUser, setCreditUser] = useState<ExtUser | null>(null);
  const [creditAmount, setCreditAmount] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false }).range(0, 999);
    if (!error && data) setUsers(data as ExtUser[]);
    else if (error) onToast('error', 'Aʼzolarni yuklashda xatolik.');
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const applyCreditChange = async (mode: 'add' | 'sub') => {
    if (!creditUser) return;
    const val = Math.abs(parseInt(creditAmount, 10));
    if (!val || val <= 0) {
      onToast('error', 'Tanga miqdorini kiriting.');
      return;
    }
    const target = creditUser;
    const current = Number(target.credits ?? 0);
    const next = mode === 'add' ? current + val : Math.max(0, current - val);

    setCreditUser(null);
    setCreditAmount('');
    setBusyId(target.id);
    try {
      const { error } = await supabase.from('users').update({ credits: next }).eq('id', target.id);
      if (error) throw error;
      onToast('success', mode === 'add' ? `+${val} tanga qoʻshildi.` : `-${val} tanga kamaytirildi.`);
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Xatolik yuz berdi.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleBlock = async (user: ExtUser) => {
    const blocking = !user.is_blocked;
    if (!window.confirm(blocking ? 'Bloklaysizmi?' : 'Blokni ochasizmi?')) return;
    setBusyId(user.id);
    try {
      const { error } = await supabase.from('users').update({ is_blocked: blocking }).eq('id', user.id);
      if (error) throw error;
      onToast('success', blocking ? 'Bloklandi.' : 'Blok olib tashlandi.');
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Xatolik.');
    } finally {
      setBusyId(null);
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = users.filter((u) => !q || (u.full_name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-blue-400" />
          <h2 className="text-2xl font-bold text-white">Aʼzolar</h2>
        </div>
        <button onClick={load} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      <p className="text-slate-400 text-sm mb-5">Jami {users.length} ta foydalanuvchi</p>

      <div className="relative mb-5">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ism yoki email..." className="w-full bg-[#111827] border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white text-sm outline-none focus:border-blue-500" />
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="h-28 rounded-2xl bg-[#111827] animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500"><p>Foydalanuvchi topilmadi.</p></div>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div key={u.id} className="bg-[#111827] border border-white/10 rounded-2xl p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-6 h-6 text-blue-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white font-medium truncate">
                    {u.full_name || 'Ism yoʻq'}{' '}
                    {u.is_vip && <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">VIP</span>}{' '}
                    {u.is_blocked && <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">BLOK</span>}
                  </p>
                  <p className="text-slate-400 text-xs truncate">{u.email}</p>
                  <p className="text-slate-500 text-[11px]">{formatDate(u.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="text-amber-400 font-bold text-lg leading-none">{u.credits ?? 0}</p>
                  <p className="text-slate-500 text-[10px] mt-1">tanga</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => { setCreditUser(u); setCreditAmount(''); }} disabled={busyId === u.id} className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg">
                  {busyId === u.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Coins className="w-3.5 h-3.5" />} Tanga (+/-)
                </button>
                <button onClick={() => toggleBlock(u)} disabled={busyId === u.id} className="ml-auto flex items-center gap-1 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded-lg">
                  <Ban className="w-3.5 h-3.5" /> {u.is_blocked ? 'Blokdan ochish' : 'Bloklash'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!creditUser} onClose={() => setCreditUser(null)} title={creditUser?.full_name || creditUser?.email || 'Tanga'}>
        <div className="space-y-4">
          <p className="text-xs text-slate-400">Balans: <span className="text-amber-400 font-bold">{creditUser?.credits ?? 0} tanga</span></p>
          <input type="number" inputMode="numeric" value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)} placeholder="Miqdorni yozing..." className="w-full bg-[#0A0E17] border border-white/10 rounded-xl py-3 px-3.5 text-white text-sm outline-none focus:border-blue-500" />
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => applyCreditChange('add')} className="flex items-center justify-center gap-1 bg-emerald-600 text-white font-semibold py-3 rounded-xl"><Plus className="w-4 h-4" /> Qoʻshish</button>
            <button onClick={() => applyCreditChange('sub')} className="flex items-center justify-center gap-1 bg-red-600 text-white font-semibold py-3 rounded-xl"><Minus className="w-4 h-4" /> Kamaytirish</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
