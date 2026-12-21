import { BarChart3, CreditCard, Users, Video, MessageSquare } from 'lucide-react';

export type TabKey = 'stats' | 'payments' | 'members' | 'videos' | 'message';

interface BottomNavProps {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  pendingCount: number;
}

const tabs: { key: TabKey; label: string; icon: typeof BarChart3 }[] = [
  { key: 'stats', label: 'Statistika', icon: BarChart3 },
  { key: 'payments', label: 'Toʻlovlar', icon: CreditCard },
  { key: 'members', label: 'Aʼzolar', icon: Users },
  { key: 'videos', label: 'Videolar', icon: Video },
  { key: 'message', label: 'Xabar', icon: MessageSquare },
];

export default function BottomNav({ active, onChange, pendingCount }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#111827]/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {tabs.map(({ key, label, icon: Icon }) => {
          const isActive = active === key;
          const showBadge = key === 'payments' && pendingCount > 0;
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition-colors duration-200 ${
                isActive ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-blue-400 rounded-full" />
              )}
              <span className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} />
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-[10px] font-bold text-[#0A0E17] flex items-center justify-center shadow">
                    {pendingCount > 99 ? '99+' : pendingCount}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
