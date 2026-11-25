import React from 'react';
import { LogIn, LogOut, User } from 'lucide-react';

export interface HeaderProps {
  userEmail?: string | null;
  onLogout?: () => void;
  onOpenAuth?: () => void;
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
  onLogout, 
  onOpenAuth, 
  isCupTheme, 
  onToggleCupTheme, 
  setActiveTab
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-pink-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveTab && setActiveTab('menu')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-12 h-12 rounded-2xl p-0.5 shadow-sm border border-pink-100 group-hover:scale-105 transition-transform bg-white flex items-center justify-center shrink-0">
              <img 
                src="/favicon.svg" 
                alt="Karolícias" 
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-pink-600 group-hover:text-pink-700 transition-colors">
                Karolícias
              </span>
            </div>
          </div>

          {/* User & Action Controls */}
          <div className="flex items-center gap-3">


            {userEmail ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 text-pink-700 text-xs font-bold border border-pink-100">
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[140px] truncate">{userEmail}</span>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition flex items-center gap-1 border border-transparent hover:border-rose-100"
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
                  className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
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
