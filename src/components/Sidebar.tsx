import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Layout, Search, User, Trash2, LifeBuoy, Moon, Sun, Gavel, Calendar, Users } from 'lucide-react';
import { WatchlistItem, UserProfile } from '../types';

interface SidebarProps {
  view: string;
  setView: (view: any) => void;
  watchlist: WatchlistItem[];
  activeProcess: WatchlistItem | null;
  loadDetails: (item: WatchlistItem) => void;
  removeFromWatchlist: (id: string | number) => void;
  canManage: boolean;
  userProfile: UserProfile | null;
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  setView,
  watchlist,
  activeProcess,
  loadDetails,
  removeFromWatchlist,
  canManage,
  userProfile,
  onToggleTheme
}) => {
  const isDark = userProfile?.theme === 'dark';

  return (
    <aside className={`w-64 flex flex-col border-r print:hidden shrink-0 transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
      <div className="p-6">
        <div 
          className="flex items-center gap-3 mb-8 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => setView('dashboard')}
        >
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Justi Alert</span>
        </div>
        
        <nav className="space-y-1 mb-8">
          <button 
            onClick={() => setView('dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              view === 'dashboard' 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Layout className="w-4 h-4" />
            <span className="text-sm font-medium">Inicio</span>
          </button>
          <button 
            onClick={() => { setView('search'); }}
            className={`w-full items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              view === 'search' 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            } ${canManage ? 'flex' : 'hidden'}`}
          >
            <Search className="w-4 h-4" />
            <span className="text-sm font-medium">Consultar</span>
          </button>
          <button 
            onClick={() => setView('processes')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              view === 'processes' 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Gavel className="w-4 h-4" />
            <span className="text-sm font-medium">Procesos</span>
          </button>
          <button 
            onClick={() => setView('calendar')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              view === 'calendar' 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span className="text-sm font-medium">Calendario</span>
          </button>
          <button 
            onClick={() => setView('admin_management')}
            className={`w-full items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              view === 'admin_management' 
                ? 'bg-blue-600 text-white' 
                : isDark 
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            } ${canManage && ((userProfile?.membership || 'free') === 'business' || (userProfile?.membership || 'free') === 'total') ? 'flex' : 'hidden'}`}
          >
            <Users className="w-4 h-4" />
            <span className="text-sm font-medium">Administración</span>
          </button>
          
          {(userProfile?.email === 'otorresmacias0609@gmail.com' || userProfile?.email === 'terecomiendaoscar@gmail.com') && (
            <button 
              onClick={() => setView('super_admin')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                view === 'super_admin' 
                  ? 'bg-blue-600 text-white' 
                  : isDark 
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-white' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Shield className="w-4 h-4 text-amber-500 animate-pulse" />
              <span className="text-sm font-bold text-amber-500">Control Admin</span>
            </button>
          )}
        </nav>

        <nav className="space-y-1 flex-1 overflow-y-auto max-h-[calc(100vh-450px)] scrollbar-hide">
          <h2 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 px-3 text-left">
            Atajos
          </h2>
          
          <div className="space-y-1">
            <AnimatePresence mode="popLayout">
              {watchlist.length === 0 ? (
                <div className="px-3 py-4 text-slate-500 text-sm italic">
                  No hay procesos registrados.
                </div>
              ) : (
                watchlist.map((item) => (
                  <motion.div
                    key={item.idProceso}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => loadDetails(item)}
                    className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-colors ${
                      activeProcess?.idProceso === item.idProceso 
                        ? isDark 
                          ? 'bg-blue-600/10 text-blue-400' 
                          : 'bg-blue-50 text-blue-600 font-semibold' 
                        : isDark 
                          ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200' 
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-mono opacity-70 truncate">
                        {item.radicacion.slice(-10)}
                      </span>
                      {item.customSubtitle && (
                        <span className="text-[10px] text-amber-500 dark:text-amber-400 font-semibold truncate italic">
                          {item.customSubtitle}
                        </span>
                      )}
                      <span className={`text-[11px] font-medium truncate ${
                        activeProcess?.idProceso === item.idProceso 
                          ? isDark ? 'text-blue-400' : 'text-blue-600' 
                          : 'text-slate-500'
                      }`}>
                        {item.data.claseProceso}
                      </span>
                    </div>
                    {item.hasNewActions && (
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    )}
                    {canManage && (
                      <button 
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          console.log("[SIDEBAR DELETE CLICK]", item.idProceso);
                          removeFromWatchlist(item.idProceso); 
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </nav>
      </div>

      <div className="mt-auto space-y-0">
        <div className={`px-6 py-4 flex items-center justify-between border-t transition-colors duration-300 ${
          isDark ? 'border-slate-800 bg-slate-900/30' : 'border-slate-200 bg-slate-50'
        }`}>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Modo {isDark ? 'Oscuro' : 'Clásico'}</span>
          <button 
            onClick={onToggleTheme}
            className={`w-10 h-6 rounded-full p-1 transition-colors duration-300 flex items-center ${isDark ? 'bg-blue-600' : 'bg-slate-300'}`}
          >
            <motion.div 
              animate={{ x: isDark ? 16 : 0 }}
              className="w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm"
            >
              {isDark ? <Moon className="w-2.5 h-2.5 text-blue-600" /> : <Sun className="w-2.5 h-2.5 text-slate-700" />}
            </motion.div>
          </button>
        </div>

        <div 
          onClick={() => setView('profile')}
          className={`p-6 border-t cursor-pointer transition-colors ${
            isDark 
              ? 'border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-white' 
              : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100 text-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${userProfile?.role === 'DUENO' ? 'bg-blue-600 text-white' : 'bg-amber-600 text-white'}`}>
              {userProfile?.nombre?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{userProfile?.nombre || 'Usuario'}</p>
              <p className="text-[10px] text-slate-500 truncate">{userProfile?.empresa || 'Firma'}</p>
            </div>
          </div>
        </div>

        <div 
          onClick={() => setView('support')}
          className={`flex items-center gap-3 px-6 py-4 cursor-pointer border-t transition-all ${
            isDark 
              ? 'border-slate-800 hover:bg-slate-800' 
              : 'border-slate-200 hover:bg-slate-100'
          } ${
            view === 'support' 
              ? isDark ? 'bg-blue-600/10 text-blue-400' : 'bg-blue-50 text-blue-600 font-semibold' 
              : isDark ? 'text-slate-400' : 'text-slate-600'
          }`}
        >
          <LifeBuoy className="w-4 h-4" />
          <span className="text-[10px] font-bold uppercase tracking-widest">Soporte Técnico</span>
        </div>
      </div>
    </aside>
  );
};
