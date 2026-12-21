import { LogOut, Bot } from 'lucide-react';

interface HeaderProps {
  onLogout: () => void;
}

export default function Header({ onLogout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0A0E17]/90 backdrop-blur border-b border-white/10">
      <div className="max-w-3xl mx-auto flex items-center justify-between px-4 h-16">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md shadow-blue-600/30">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight tracking-tight">BEK AI Admin</h1>
            <p className="text-slate-500 text-[11px] leading-tight">Boshqaruv paneli</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:text-red-300 font-medium text-sm px-4 py-2 rounded-xl transition-all duration-200 active:scale-95"
        >
          <LogOut className="w-4 h-4" />
          Chiqish
        </button>
      </div>
    </header>
  );
}
