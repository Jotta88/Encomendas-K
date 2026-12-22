import React from 'react';
import { LogIn, LogOut, User, Settings } from 'lucide-react';

export interface HeaderProps {
  userEmail?: string | null;
  userName?: string | null;
  userAvatarUrl?: string | null;
  onLogout?: () => void;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
  isCupTheme?: boolean;
  onToggleCupTheme?: () => void;
  canInstall?: boolean;
  onInstall?: () => Promise<void> | void;
  activeTab?: string;
  setActiveTab?: (tab: any) => void;
  cartCount?: number;
}

export const Header: React.FC<HeaderProps> = ({ 
  userEmail, 
  userName,
  userAvatarUrl,
  onLogout, 
  onOpenAuth, 
  onOpenProfile,
  isCupTheme, 
  onToggleCupTheme, 
  setActiveTab
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#c8993a]/35 shadow-xs">
      <div className="h-1.5 w-full natal-stripes-bar" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveTab && setActiveTab('menu')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-13 h-13 rounded-2xl p-0.5 shadow-sm border border-[#c8993a]/55 group-hover:scale-105 transition-transform bg-[#fcf7f5] flex items-center justify-center shrink-0">
              <img 
                src="/assets/natal-theme/web/17-guirlanda.webp" 
                alt="Karolícias Natal" 
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center">
              <img
                src="/assets/natal-theme/web/18-nome-karolicias.webp"
                alt="Karolícias"
                referrerPolicy="no-referrer"
                className="h-8 sm:h-9 w-auto object-contain drop-shadow-xs group-hover:brightness-105 transition-all"
              />
            </div>
          </div>

          {/* User & Action Controls */}
          <div className="flex items-center gap-3">

            {userEmail ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1a3d28]/8 text-[#1a3d28] text-xs font-bold border border-[#c8993a]/40 hover:bg-[#1a3d28]/15 transition cursor-pointer"
                  title="Editar meu perfil e foto"
                >
                  <div className="w-6 h-6 rounded-full bg-[#1a3d28] text-white overflow-hidden flex items-center justify-center shrink-0 border border-[#c8993a]">
                    {userAvatarUrl ? (
                      <img src={userAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-[#e5c678]" />
                    )}
                  </div>
                  <span className="max-w-[140px] truncate">{userName || userEmail}</span>
                  <Settings className="w-3 h-3 text-[#c8993a] ml-0.5" />
                </button>

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold text-gray-600 hover:text-rose-700 hover:bg-rose-50 transition flex items-center gap-1 border border-transparent hover:border-rose-200 cursor-pointer"
                    title="Sair da Conta"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                )}
              </div>
            ) : (
              onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-4 py-2 rounded-xl bg-[#1a3d28] hover:bg-[#122b1c] text-white font-bold text-xs shadow-sm border border-[#c8993a]/60 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-[#e5c678]" />
                  <span>Entrar</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
