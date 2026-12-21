import { useEffect, useState } from 'react';
import { CreditCard, ImageIcon, Check, X, Loader2, RefreshCw } from 'lucide-react';
import Modal from '@/components/Modal';
import { supabase, formatUzs, formatDate, PaymentRow } from '@/lib/supabase';

interface PaymentsPageProps {
  refreshKey: number;
  onDataChanged: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function PaymentsPage({ refreshKey, onDataChanged, onToast }: PaymentsPageProps) {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [filter, setFilter] = useState<'kutilmoqda' | 'tasdiqlangan' | 'rad_etilgan' | 'all'>('kutilmoqda');

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .range(0, 999);
    if (!error && data) {
      setPayments(data as PaymentRow[]);
    } else if (error) {
      onToast('error', 'Toʻlovlarni yuklashda xatolik.');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const setStatus = async (payment: PaymentRow, status: 'tasdiqlangan' | 'rad_etilgan') => {
    if (status === 'tasdiqlangan') {
      const ok = window.confirm(
        `${payment.user_email || 'Foydalanuvchi'} uchun ${formatUzs(payment.amount_uzs)} toʻlovni tasdiqlaysizmi? Balans avtomatik koʻpayadi.`
      );
      if (!ok) return;
    }
    setActionId(payment.id);
    try {
      const { error: upErr } = await supabase.from('payments').update({ status }).eq('id', payment.id);
      if (upErr) throw upErr;

      if (status === 'tasdiqlangan' && payment.user_email) {
        const { data: userData, error: userErr } = await supabase
          .from('users')
          .select('id,credits')
          .eq('email', payment.user_email)
          .maybeSingle();
        if (userErr) throw userErr;
        if (userData) {
          const newCredits = Number(userData.credits ?? 0) + Number(payment.credits_amount ?? 0);
          const { error: credErr } = await supabase
            .from('users')
            .update({ credits: newCredits })
            .eq('id', userData.id);
          if (credErr) throw credErr;
        }
      }
      onToast('success', status === 'tasdiqlangan' ? 'Toʻlov tasdiqlandi va balans koʻpaytirildi.' : 'Toʻlov rad etildi.');
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Amalni bajarishda xatolik yuz berdi.');
    } finally {
      setActionId(null);
    }
  };

  const filtered = payments.filter((p) => (filter === 'all' ? true : p.status === filter));
  const pendingCount = payments.filter((p) => p.status === 'kutilmoqda').length;

  const statusStyle: Record<string, string> = {
    kutilmoqda: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    tasdiqlangan: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    rad_etilgan: 'bg-red-500/15 text-red-400 border-red-500/30',
  };
  const statusLabel: Record<string, string> = {
    kutilmoqda: 'Kutilmoqda',
    tasdiqlangan: 'Tasdiqlangan',
    rad_etilgan: 'Rad etilgan',
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-1">
        <CreditCard className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white tracking-tight">Toʻlovlar</h2>
      </div>
      <p className="text-slate-400 text-sm mb-5">
        Kutilayotgan toʻlovlar: <span className="text-amber-400 font-semibold">{pendingCount} ta</span>
      </p>

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {(
          [
            ['kutilmoqda', 'Kutilmoqda'],
            ['tasdiqlangan', 'Tasdiqlangan'],
            ['rad_etilgan', 'Rad etilgan'],
            ['all', 'Barchasi'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`whitespace-nowrap text-xs font-medium px-3.5 py-2 rounded-full border transition-all duration-200 ${
              filter === key
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-[#111827] border-white/10 text-slate-400 hover:text-white hover:border-white/20'
            }`}
          >
            {label}
          </button>
        ))}
        <button
          onClick={load}
          className="ml-auto whitespace-nowrap text-xs font-medium px-3.5 py-2 rounded-full border border-white/10 bg-[#111827] text-slate-400 hover:text-white transition flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Yangilash
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-[#111827] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Bu boʻlimda toʻlovlar mavjud emas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-[#111827] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-white font-medium truncate">{p.user_email || 'Email koʻrsatilmagan'}</p>
                  <p className="text-slate-400 text-xs mt-0.5">
                    {p.plan_name || 'Tarifsiz'} · {formatDate(p.created_at)}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                    statusStyle[p.status] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                  }`}
                >
                  {statusLabel[p.status] || p.status}
                </span>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-white font-bold text-lg">{formatUzs(p.amount_uzs)}</p>
                <div className="flex items-center gap-2">
                  {p.receipt_url && (
                    <button
                      onClick={() => setReceiptUrl(p.receipt_url)}
                      className="flex items-center gap-1.5 text-xs font-medium text-sky-400 bg-sky-500/10 border border-sky-500/30 px-3 py-2 rounded-xl hover:bg-sky-500/20 transition"
                    >
                      <ImageIcon className="w-4 h-4" />
                      Chek
                    </button>
                  )}
                  {p.status === 'kutilmoqda' && (
                    <>
                      <button
                        onClick={() => setStatus(p, 'tasdiqlangan')}
                        disabled={actionId === p.id}
                        className="flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 rounded-xl transition active:scale-95 disabled:opacity-50"
                      >
                        {actionId === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        Tasdiqlash
                      </button>
                      <button
                        onClick={() => setStatus(p, 'rad_etilgan')}
                        disabled={actionId === p.id}
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 px-3.5 py-2 rounded-xl hover:bg-red-500/20 transition active:scale-95 disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        Rad etish
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!receiptUrl} onClose={() => setReceiptUrl(null)} title="Toʻlov cheki">
        {receiptUrl && (
          <img src={receiptUrl} alt="Toʻlov cheki" className="w-full rounded-xl border border-white/10" />
        )}
      </Modal>
    </div>
  );
}
