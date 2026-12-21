import { useCallback, useEffect, useState } from 'react';
import LoginScreen from '@/components/LoginScreen';
import Header from '@/components/Header';
import BottomNav, { TabKey } from '@/components/BottomNav';
import StatsPage from '@/pages/StatsPage';
import PaymentsPage from '@/pages/PaymentsPage';
import MembersPage from '@/pages/MembersPage';
import VideosPage from '@/pages/VideosPage';
import MessagePage from '@/pages/MessagePage';
import { Toast } from '@/components/Modal';
import { supabase } from '@/lib/supabase';

const AUTH_KEY = 'bek-ai-admin-auth';

function readAuth(): boolean {
  try {
    return sessionStorage.getItem(AUTH_KEY) === '1';
  } catch {
    return false;
  }
}

function App() {
  const [authed, setAuthed] = useState(readAuth);
  const [tab, setTab] = useState<TabKey>('stats');
  const [refreshKey, setRefreshKey] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const loadPendingCount = useCallback(async () => {
    const { count, error } = await supabase
      .from('payments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'kutilmoqda');
    if (!error && count !== null) setPendingCount(count);
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadPendingCount();

    const channel = supabase
      .channel('admin-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => {
        loadPendingCount();
        setRefreshKey((k) => k + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        setRefreshKey((k) => k + 1);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [authed, loadPendingCount]);

  if (!authed) {
    return (
      <LoginScreen
        onSuccess={() => {
          try {
            sessionStorage.setItem(AUTH_KEY, '1');
          } catch {
            /* storage blocked */
          }
          setAuthed(true);
        }}
      />
    );
  }

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      /* storage blocked */
    }
    setAuthed(false);
    setTab('stats');
  };

  const handleDataChanged = () => {
    setRefreshKey((k) => k + 1);
    loadPendingCount();
  };

  return (
    <div className="min-h-screen bg-[#0A0E17] text-white">
      <Header onLogout={handleLogout} />
      <main className="max-w-3xl mx-auto px-4 pt-6 pb-28">
        {tab === 'stats' && <StatsPage refreshKey={refreshKey} />}
        {tab === 'payments' && (
          <PaymentsPage refreshKey={refreshKey} onDataChanged={handleDataChanged} onToast={showToast} />
        )}
        {tab === 'members' && (
          <MembersPage refreshKey={refreshKey} onDataChanged={handleDataChanged} onToast={showToast} />
        )}
        {tab === 'videos' && (
          <VideosPage refreshKey={refreshKey} onDataChanged={handleDataChanged} onToast={showToast} />
        )}
        {tab === 'message' && <MessagePage onToast={showToast} />}
      </main>
      <BottomNav active={tab} onChange={setTab} pendingCount={pendingCount} />
      {toast && <Toast type={toast.type} text={toast.text} />}
    </div>
  );
}

export default App;
