import { useEffect, useState } from 'react';
import { Video, Trash2, RefreshCw, Download, Film } from 'lucide-react';
import { supabase, formatDate } from '@/lib/supabase';

interface VideosPageProps {
  refreshKey: number;
  onDataChanged: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

interface AdminVideoRow {
  id: string;
  user_email: string;
  title?: string | null;
  prompt: string;
  video_url?: string | null;
  format?: string | null;
  quality?: string | null;
  status: string;
  created_at: string;
}

export default function VideosPage({ refreshKey, onDataChanged, onToast }: VideosPageProps) {
  const [videos, setVideos] = useState<AdminVideoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .not('video_url', 'is', null)
      .order('created_at', { ascending: false })
      .range(0, 299);
    if (!error && data) {
      setVideos((data as AdminVideoRow[]).filter((v) => Boolean(v.video_url)));
    } else if (error) {
      onToast('error', 'Videolarni yuklashda xatolik.');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const remove = async (id: string) => {
    if (!window.confirm('Videoni oʻchirasizmi?')) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from('videos').delete().eq('id', id);
      if (error) throw error;
      onToast('success', 'Video oʻchirildi.');
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Oʻchirishda xatolik.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-3">
          <Video className="w-6 h-6 text-blue-400" />
          <h2 className="text-2xl font-bold text-white">Tayyor videolar</h2>
        </div>
        <button
          onClick={load}
          className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      <p className="text-slate-400 text-sm mb-5">Jami {videos.length} ta yaratilgan video</p>

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-[#111827] animate-pulse" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Film className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p>Hozircha tayyor videolar yoʻq.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {videos.map((v) => (
            <div key={v.id} className="bg-[#111827] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-white text-sm font-semibold truncate">{v.title || v.prompt}</p>
                  <p className="text-blue-400 text-xs truncate">{v.user_email}</p>
                  <p className="text-slate-500 text-[11px]">{formatDate(v.created_at)}</p>
                </div>
                <span className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {v.format || '9:16'} · {v.quality || '1080p'}
                </span>
              </div>

              <div className="rounded-xl overflow-hidden bg-black border border-white/10 max-h-72 flex items-center justify-center">
                <video
                  src={v.video_url || undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-72 object-contain bg-black"
                />
              </div>

              <div className="flex items-center gap-2">
                {v.video_url && (
                  <a
                    href={v.video_url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 py-2.5 rounded-xl transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Yuklab olish
                  </a>
                )}
                <button
                  onClick={() => remove(v.id)}
                  disabled={deletingId === v.id}
                  className="flex items-center justify-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 px-4 py-2.5 rounded-xl hover:bg-red-500/20 disabled:opacity-50 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingId === v.id ? 'Oʻchirilmoqda...' : 'Oʻchirish'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
