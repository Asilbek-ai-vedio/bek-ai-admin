import { useEffect, useState } from 'react';
import { Film, Trash2, ExternalLink, RefreshCw, Loader2 } from 'lucide-react';
import { supabase, formatDate, VideoRow } from '@/lib/supabase';

interface VideosPageProps {
  refreshKey: number;
  onDataChanged: () => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export default function VideosPage({ refreshKey, onDataChanged, onToast }: VideosPageProps) {
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .order('created_at', { ascending: false })
      .range(0, 999);
    if (!error && data) setVideos(data as VideoRow[]);
    else if (error) onToast('error', 'Videolarni yuklashda xatolik.');
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const deleteVideo = async (video: VideoRow) => {
    const ok = window.confirm('Bu videoni butunlay oʻchirmoqchimisiz? Bu amalni qaytarib boʻlmaydi.');
    if (!ok) return;
    setDeletingId(video.id);
    try {
      const { error } = await supabase.from('videos').delete().eq('id', video.id);
      if (error) throw error;
      onToast('success', 'Video oʻchirildi.');
      onDataChanged();
      load();
    } catch {
      onToast('error', 'Videoni oʻchirishda xatolik.');
    } finally {
      setDeletingId(null);
    }
  };

  const statusStyle: Record<string, string> = {
    tasdiqlangan: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    kutilmoqda: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    rad_etilgan: 'bg-red-500/15 text-red-400 border-red-500/30',
    jarayonda: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    tayyor: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-3">
          <Film className="w-6 h-6 text-blue-400" />
          <h2 className="text-2xl font-bold text-white tracking-tight">Videolar</h2>
        </div>
        <button
          onClick={load}
          className="text-slate-400 hover:text-white transition p-2 rounded-xl hover:bg-white/5"
          title="Yangilash"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      <p className="text-slate-400 text-sm mb-5">Jami {videos.length} ta video yaratilgan</p>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#111827] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Film className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Hozircha video mavjud emas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((v) => (
            <div
              key={v.id}
              className="bg-[#111827] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <p className="text-white font-medium truncate">{v.user_email || 'Email koʻrsatilmagan'}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{formatDate(v.created_at)}</p>
                </div>
                {v.status && (
                  <span
                    className={`shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                      statusStyle[v.status] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                    }`}
                  >
                    {v.status}
                  </span>
                )}
              </div>

              {v.prompt && (
                <p className="text-slate-300 text-sm bg-[#0A0E17] border border-white/5 rounded-xl px-3 py-2.5 mb-3 line-clamp-2 leading-relaxed">
                  {v.prompt}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                {v.video_url && (
                  <a
                    href={v.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-xs font-medium text-sky-400 bg-sky-500/10 border border-sky-500/30 px-3 py-2 rounded-xl hover:bg-sky-500/20 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Koʻrish
                  </a>
                )}
                <button
                  onClick={() => deleteVideo(v)}
                  disabled={deletingId === v.id}
                  className="flex items-center gap-1.5 text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-2 rounded-xl hover:bg-red-500/20 transition active:scale-95 disabled:opacity-50"
                >
                  {deletingId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Oʻchirish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
