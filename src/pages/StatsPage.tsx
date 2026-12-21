import { useEffect, useState } from 'react';
import { BarChart3, Wallet, Coins, Users, Film, TrendingUp, CalendarDays } from 'lucide-react';
import { supabase, formatUzs, isToday, UserRow, PaymentRow, VideoRow } from '@/lib/supabase';

interface StatsPageProps {
  refreshKey: number;
}

export default function StatsPage({ refreshKey }: StatsPageProps) {
  const [revenue, setRevenue] = useState(0);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [todayVideos, setTodayVideos] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [usersRes, paymentsRes, videosRes] = await Promise.all([
          supabase.from('users').select('id,created_at'),
          supabase.from('payments').select('id,amount_uzs,status,created_at'),
          supabase.from('videos').select('id,created_at'),
        ]);
        if (cancelled) return;
        if (usersRes.error) throw usersRes.error;
        if (paymentsRes.error) throw paymentsRes.error;
        if (videosRes.error) throw videosRes.error;
        const users: UserRow[] = usersRes.data as UserRow[];
        const payments: PaymentRow[] = paymentsRes.data as PaymentRow[];
        const videos: VideoRow[] = videosRes.data as VideoRow[];

        const confirmed = payments.filter((p) => p.status === 'tasdiqlangan');
        setRevenue(confirmed.reduce((s, p) => s + Number(p.amount_uzs ?? 0), 0));
        setTodayRevenue(
          confirmed.filter((p) => isToday(p.created_at)).reduce((s, p) => s + Number(p.amount_uzs ?? 0), 0)
        );
        setUserCount(users.length);
        setTodayVideos(videos.filter((v) => isToday(v.created_at)).length);
      } catch (err) {
        if (!cancelled) setError('Maʼlumotlarni yuklashda xatolik yuz berdi.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const cards = [
    {
      title: 'Umumiy daromad',
      value: formatUzs(revenue),
      icon: Wallet,
      gradient: 'from-emerald-500/20 to-emerald-600/5',
      iconBg: 'bg-emerald-500/15 text-emerald-400',
    },
    {
      title: 'Bugungi tushum',
      value: formatUzs(todayRevenue),
      icon: Coins,
      gradient: 'from-amber-500/20 to-amber-600/5',
      iconBg: 'bg-amber-500/15 text-amber-400',
    },
    {
      title: 'Jami foydalanuvchilar',
      value: `${userCount} ta`,
      icon: Users,
      gradient: 'from-blue-500/20 to-blue-600/5',
      iconBg: 'bg-blue-500/15 text-blue-400',
    },
    {
      title: 'Bugun yaratilgan videolar',
      value: `${todayVideos} ta`,
      icon: Film,
      gradient: 'from-sky-500/20 to-sky-600/5',
      iconBg: 'bg-sky-500/15 text-sky-400',
    },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-1">
        <BarChart3 className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold text-white tracking-tight">Statistika</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">BEK AI ilovasining umumiy koʻrsatkichlari</p>

      {error && (
        <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-[#111827] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map(({ title, value, icon: Icon, gradient, iconBg }) => (
            <div
              key={title}
              className={`relative overflow-hidden bg-[#111827] border border-white/10 rounded-2xl p-5 shadow-lg shadow-black/20 hover:border-white/20 transition-all duration-300 hover:-translate-y-0.5 bg-gradient-to-br ${gradient}`}
            >
              <div className="flex items-start justify-between mb-4">
                <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconBg}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <TrendingUp className="w-4 h-4 text-slate-600" />
              </div>
              <p className="text-slate-400 text-xs font-medium mb-1">{title}</p>
              <p className="text-white text-xl sm:text-2xl font-bold tracking-tight">{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-center gap-2 text-slate-500 text-xs">
        <CalendarDays className="w-4 h-4" />
        Bugungi sana: {new Date().toLocaleDateString('uz-UZ', { day: '2-digit', month: 'long', year: 'numeric' })}
      </div>
    </div>
  );
}
