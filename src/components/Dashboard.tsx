import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Gavel, Bell, AlertCircle, Sparkles, Layout, Clock, ExternalLink, Loader2, Trash2, Plus, X, Building, User, Info, Star, Calendar } from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { WatchlistItem, UserProfile, CalendarEvent } from '../types';

interface DashboardProps {
  watchlist: WatchlistItem[];
  userProfile: UserProfile | null;
  loadDetails: (item: WatchlistItem) => void;
  onSearch: () => void;
  onViewAll?: () => void;
  canManage: boolean;
  onRemove: (id: string | number) => void;
  onToggleFavorite?: (id: string | number, currentFav: boolean) => void;
  mode?: 'home' | 'all';
  calendarEvents?: CalendarEvent[];
  onSelectFutureEvent?: (date: Date) => void;

  // Props for integrated direct registration (la app de registro de un procedimiento)
  radicacion?: string;
  setRadicacion?: (val: string) => void;
  procesoCategoria?: string;
  setProcesoCategoria?: (val: string) => void;
  onDirectSearch?: () => void;
  manualMode?: boolean;
  setManualMode?: (val: boolean) => void;
  manualData?: any;
  setManualData?: (val: any) => void;
  addManual?: () => void;
  loading?: boolean;
  error?: string | null;
  onTriggerAutoSync?: () => Promise<void>;
  autoSyncStatus?: {
    inProgress: boolean;
    total: number;
    current: number;
    currentItemName: string;
  } | null;
}

export const Dashboard: React.FC<DashboardProps> = ({
  watchlist,
  userProfile,
  loadDetails,
  onSearch,
  onViewAll,
  canManage,
  onRemove,
  onToggleFavorite,
  mode = 'home',
  calendarEvents = [],
  onSelectFutureEvent,

  // Destructured registration props
  radicacion = '',
  setRadicacion,
  procesoCategoria = 'Civil',
  setProcesoCategoria,
  onDirectSearch,
  manualMode = false,
  setManualMode,
  manualData,
  setManualData,
  addManual,
  loading = false,
  error = null,
  onTriggerAutoSync,
  autoSyncStatus = null
}) => {
  const isDark = userProfile?.theme === 'dark';
  const isOwner = userProfile?.role === 'DUENO';

  // States for tagging filter and panel visibility
  const [filterCategory, setFilterCategory] = React.useState<string>('Todos');
  const [expandRegister, setExpandRegister] = React.useState(false);
  const [searchText, setSearchText] = React.useState('');
  const [sortOrder, setSortOrder] = React.useState<'recent' | 'oldest' | 'favorite'>('recent');
  
  // Filtrar procesos ocultos si el usuario no es el dueño
  const filteredWatchlist = watchlist.filter(item => isOwner || (item.isVisibleToMembers ?? true));
  
  // Filtrar por categoría seleccionada y por buscador
  const filteredByCategory = filteredWatchlist.filter(item => {
    // Filtrado por categoría
    if (filterCategory !== 'Todos') {
      if ((item.categoria || 'Otro').toLowerCase() !== filterCategory.toLowerCase()) {
        return false;
      }
    }
    // Filtrado por texto buscado (radicacion o customSubtitle)
    if (searchText.trim() !== '') {
      const term = searchText.trim().toLowerCase();
      const hasRadic = item.radicacion.toLowerCase().includes(term);
      const hasSubtitle = item.customSubtitle ? item.customSubtitle.toLowerCase().includes(term) : false;
      return hasRadic || hasSubtitle;
    }
    return true;
  });

  // Ordenar lista filtrada según selección del usuario
  const sortedAndFiltered = [...filteredByCategory].sort((a, b) => {
    if (sortOrder === 'favorite') {
      const favA = a.favorito ? 1 : 0;
      const favB = b.favorito ? 1 : 0;
      if (favA !== favB) return favB - favA;

      const tA = a.addedAt ? new Date(a.addedAt).getTime() : 0;
      const tB = b.addedAt ? new Date(b.addedAt).getTime() : 0;
      return tB - tA;
    }

    const timeA = a.addedAt ? new Date(a.addedAt).getTime() : 0;
    const timeB = b.addedAt ? new Date(b.addedAt).getTime() : 0;

    if (sortOrder === 'recent') {
      return timeB - timeA;
    } else {
      return timeA - timeB;
    }
  });

  // Procesos recientes (tomamos los primeros 4 de la lista filtrada)
  const recentProcesses = filteredWatchlist.slice(0, 4);

  // Procesos favoritos
  const favoriteProcesses = filteredWatchlist.filter(item => item.favorito === true);

  // Listado unificado de eventos
  const allEvents = React.useMemo(() => {
    const personalEvents = calendarEvents || [];
    const judicialEvents: CalendarEvent[] = [];

    watchlist.forEach(item => {
      const listActuaciones = item.detailInfo?.actuaciones || item.data?.detailInfo?.actuaciones || [];
      if (Array.isArray(listActuaciones)) {
        // Tomamos las actuaciones
        const limitedActuaciones = listActuaciones.slice(0, 5);
        limitedActuaciones.forEach((act: any, index: number) => {
          let dateStr = act.fechaActuacion || act.fechaRegistro || item.lastUpdate;
          if (!dateStr) return;

          // Normalizar formato de fecha si es necesario (DD/MM/YYYY -> YYYY-MM-DD)
          if (typeof dateStr === 'string' && dateStr.includes('/') && !dateStr.includes('T')) {
            const parts = dateStr.split('/');
            if (parts.length === 3) {
              const cleanedYear = parts[2].trim();
              const cleanedMonth = parts[1].trim();
              const cleanedDay = parts[0].trim();
              if (cleanedYear.length === 4) {
                dateStr = `${cleanedYear}-${cleanedMonth.padStart(2, '0')}-${cleanedDay.padStart(2, '0')}`;
              }
            }
          }

          judicialEvents.push({
            id: `judicial-${item.idProceso}-${act.idRegActuacion || index}`,
            title: `${act.actuacion || 'Actuación'} (${item.radicacion.slice(-5)})`,
            date: dateStr,
            type: 'judicial',
            description: act.anotacion || item.data.claseProceso || 'Detalle de actuación judicial',
            radicacion: item.radicacion
          });
        });
      }

      // Fallback
      if ((!listActuaciones || listActuaciones.length === 0) && item.lastUpdate) {
        let dateStr = item.lastUpdate;
        if (typeof dateStr === 'string' && dateStr.includes('/') && !dateStr.includes('T')) {
          const parts = dateStr.split('/');
          if (parts.length === 3) {
            const cleanedYear = parts[2].trim();
            const cleanedMonth = parts[1].trim();
            const cleanedDay = parts[0].trim();
            if (cleanedYear.length === 4) {
              dateStr = `${cleanedYear}-${cleanedMonth.padStart(2, '0')}-${cleanedDay.padStart(2, '0')}`;
            }
          }
        }
        judicialEvents.push({
          id: `judicial-${item.idProceso}-fallback`,
          title: `Act: ${item.radicacion.slice(-5)}`,
          date: dateStr,
          type: 'judicial',
          description: item.data.claseProceso || 'Última actualización de expediente',
          radicacion: item.radicacion
        });
      }
    });

    return [...judicialEvents, ...personalEvents];
  }, [watchlist, calendarEvents]);

  // Filtrar eventos futuros (a partir de hoy inclusive)
  const futureEvents = React.useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return allEvents.map(e => {
      let dateObj: Date;
      try {
        if (!e.date) {
          dateObj = new Date(0);
        } else if (e.date.includes('T')) {
          dateObj = parseISO(e.date);
        } else {
          dateObj = new Date(e.date);
        }
      } catch {
        dateObj = new Date(0);
      }
      return { ...e, dateObj };
    })
    .filter(e => e.dateObj.getTime() >= startOfToday.getTime())
    .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
  }, [allEvents]);

  return (
    <div className={`flex-1 p-8 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-6xl mx-auto space-y-12">
        {mode === 'home' && (
          <div className="flex items-end justify-between">
            <div className="space-y-1">
              <h1 className={`text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Bienvenido, {userProfile?.nombre?.split(' ')[0]}</h1>
              <p className="text-slate-500 font-medium opacity-80">Hoy es {format(new Date(), "EEEE, d 'de' MMMM", { locale: es })}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className={`p-3 border rounded-2xl shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Procesos Activos</p>
                    <p className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{filteredWatchlist.length}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                    <Gavel className="w-5 h-5" />
                  </div>
              </div>
            </div>
          </div>
        )}

        {/* SECCIÓN: ACTUACIONES FUTURAS Y VENCIMIENTOS URGENTES (Sincronizado) */}
        {mode === 'home' && (
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4 dark:border-slate-800 border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-rose-950/40 text-rose-350 border border-rose-900/40' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                  <Bell className="w-4 h-4 animate-bounce" />
                </div>
                <div>
                  <h2 className={`text-xs font-black uppercase tracking-[0.2em] ${isDark ? 'text-white' : 'text-slate-900'}`}>Agenda de Actuaciones Futuras</h2>
                  <p className="text-[10px] text-slate-400 font-medium">Información inmediata sobre próximos vencimientos y audiencias</p>
                </div>
              </div>
              {futureEvents.length > 0 && (
                <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full animate-pulse ${isDark ? 'bg-rose-500/10 text-rose-400' : 'bg-rose-50 text-rose-700'}`}>
                  {futureEvents.length} Pendientes
                </span>
              )}
            </div>

            {futureEvents.length === 0 ? (
              <div className={`p-6 rounded-[28px] border text-center space-y-4 ${isDark ? 'bg-slate-900/30 border-slate-850' : 'bg-white border-slate-100 shadow-sm'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${isDark ? 'bg-slate-900 text-slate-700' : 'bg-slate-50 text-slate-305'}`}>
                  <Calendar className="w-6 h-6 animate-pulse text-indigo-500" />
                </div>
                <div>
                  <p className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Estás al día por ahora</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">No se tienen programadas actuaciones futuras o vencimientos en tus expedientes.</p>
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {futureEvents.slice(0, 6).map((event, idx) => {
                  const targetProcess = watchlist.find(p => p.radicacion === event.radicacion);
                  
                  // Diferencia de días
                  const diff = differenceInDays(event.dateObj, new Date());
                  let urgencyBg = '';
                  let urgencyText = '';
                  if (diff === 0) {
                    urgencyBg = isDark ? 'bg-red-950/60 text-red-400 border border-red-900/40' : 'bg-red-50 text-red-650 border border-red-100';
                    urgencyText = 'Hoy 🚨';
                  } else if (diff === 1) {
                    urgencyBg = isDark ? 'bg-amber-950/60 text-amber-400 border border-amber-900/40' : 'bg-amber-50 text-amber-655 border border-amber-100';
                    urgencyText = 'Mañana ⚠️';
                  } else {
                    urgencyBg = isDark ? 'bg-blue-950/40 text-blue-400 border border-blue-900/30' : 'bg-blue-50 text-blue-650 border border-blue-105';
                    urgencyText = `En ${diff} días 📅`;
                  }

                  return (
                    <motion.div
                      key={`future-home-${event.id}-${idx}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.04 }}
                      onClick={() => {
                        if (onSelectFutureEvent) {
                          onSelectFutureEvent(event.dateObj);
                        } else if (targetProcess) {
                          loadDetails(targetProcess);
                        }
                      }}
                      className={`p-5 rounded-[32px] border transition-all cursor-pointer group flex flex-col justify-between h-full relative overflow-hidden ${
                        diff <= 1 
                          ? isDark 
                            ? 'bg-rose-950/10 border-rose-900/45 hover:border-rose-500/40' 
                            : 'bg-rose-50/20 border-rose-100 hover:border-rose-300'
                          : isDark 
                            ? 'bg-slate-900 border-slate-850 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-950/10' 
                            : 'bg-white border-slate-100 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[8.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${urgencyBg}`}>
                            {urgencyText}
                          </span>
                          <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${event.type === 'judicial' ? (isDark ? 'text-blue-400 bg-blue-950/40 font-bold' : 'text-blue-700 bg-blue-50') : (isDark ? 'text-emerald-400 bg-emerald-950/40 font-bold' : 'text-emerald-700 bg-emerald-50')}`}>
                            {event.type === 'judicial' ? 'Judicial 🏛️' : 'Personal 👤'}
                          </span>
                        </div>

                        <div>
                          <h4 className={`text-xs font-bold leading-tight group-hover:text-blue-600 transition-colors uppercase line-clamp-2 ${isDark ? 'text-white' : 'text-slate-900'}`} title={event.title}>
                            {event.title}
                          </h4>
                          {event.description && (
                            <p className="text-[10px] text-slate-500 font-medium leading-relaxed mt-1.5 line-clamp-2" title={event.description}>
                              {event.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          Fecha: {format(event.dateObj, "d 'de' MMMM, yyyy", { locale: es })}
                        </p>
                        {event.radicacion && (
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              if (targetProcess) {
                                loadDetails(targetProcess);
                              }
                            }}
                            className="flex items-center justify-between text-[9px] font-bold text-blue-600 dark:text-blue-400 pt-0.5 cursor-pointer hover:text-blue-700 dark:hover:text-blue-300"
                          >
                            <span className="font-mono bg-blue-500/10 px-1.5 py-0.5 rounded">
                              📌 Rad. {event.radicacion.slice(-8)}
                            </span>
                            <span className="group-hover:translate-x-1 transition-transform uppercase tracking-widest text-[8px] text-right">
                              Ver Exp. →
                            </span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* SECCIÓN: EXPEDIENTES FAVORITOS (Sólo en Home si existen) */}
        {mode === 'home' && favoriteProcesses.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-amber-500' : 'bg-amber-50 text-amber-650'}`}>
                  <Star className="w-4 h-4 fill-amber-500" />
                </div>
                <h2 className={`text-xs font-black uppercase tracking-[0.2em] ${isDark ? 'text-white' : 'text-slate-900'}`}>Expedientes Favoritos</h2>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {favoriteProcesses.map((item) => (
                <motion.div
                  key={`fav-${item.idProceso}`}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={() => loadDetails(item)}
                  className={`p-5 rounded-[28px] border transition-all cursor-pointer group relative overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800 hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-950/20' : 'bg-white border-slate-100 hover:border-amber-200 hover:shadow-xl hover:shadow-amber-100'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${item.hasNewActions ? 'bg-blue-600 text-white shadow-lg' : isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-50 text-slate-400'}`}>
                      <Gavel className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.hasNewActions && <div className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite && onToggleFavorite(item.idProceso, !!item.favorito);
                        }}
                        className="p-1.5 rounded-lg bg-amber-100 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400"
                        title="Quitar de favoritos"
                      >
                        <Star className="w-4 h-4 fill-amber-500" />
                      </button>
                    </div>
                  </div>
                  <h3 className={`text-sm font-bold truncate mb-0.5 ${isDark ? 'text-white' : 'text-slate-900 group-hover:text-blue-600'}`}>
                    {item.radicacion}
                  </h3>
                  {item.customSubtitle && (
                    <p className={`text-[11px] italic font-medium truncate mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {item.customSubtitle}
                    </p>
                  )}
                  <p className="text-[10px] font-bold text-slate-400 uppercase truncate">
                    {item.data.claseProceso || 'Manual'}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* SECCIÓN 1: RECIENTEMENTE VISITADOS (Sólo en Home) */}
        {mode === 'home' && recentProcesses.length > 0 && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                  <Clock className="w-4 h-4" />
                </div>
                <h2 className={`text-xs font-black uppercase tracking-[0.2em] ${isDark ? 'text-white' : 'text-slate-900'}`}>Recientemente Visitados</h2>
              </div>
              <button 
                onClick={() => onViewAll ? onViewAll() : onSearch()}
                className="text-[10px] font-bold text-blue-600 uppercase tracking-widest hover:underline"
              >
                Ver todos
              </button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentProcesses.map((item) => (
                <motion.div
                  key={`recent-${item.idProceso}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => loadDetails(item)}
                  className={`p-5 rounded-[28px] border transition-all cursor-pointer group relative overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-900/20' : 'bg-white border-slate-100 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${item.hasNewActions ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-50 text-slate-400'}`}>
                      <Gavel className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.hasNewActions && <div className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite && onToggleFavorite(item.idProceso, !!item.favorito);
                        }}
                        className={`p-1.5 rounded-lg transition-all ${
                          item.favorito 
                            ? 'bg-amber-100 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400' 
                            : isDark 
                              ? 'text-slate-500 hover:bg-slate-800 hover:text-amber-400' 
                              : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500'
                        }`}
                        title={item.favorito ? "Quitar de favoritos" : "Marcar como favorito"}
                      >
                        <Star className={`w-4 h-4 ${item.favorito ? 'fill-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <h3 className={`text-sm font-bold truncate mb-0.5 ${isDark ? 'text-white' : 'text-slate-900 group-hover:text-blue-600'}`}>
                    {item.radicacion}
                  </h3>
                  {item.customSubtitle && (
                    <p className={`text-[11px] italic font-medium truncate mb-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {item.customSubtitle}
                    </p>
                  )}
                  <p className="text-[10px] font-bold text-slate-400 uppercase truncate">
                    {item.data.claseProceso || 'Manual'}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* SECCIÓN 2: TODOS LOS PROCESOS (Sólo en mode 'all') */}
        {mode === 'all' && (
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                  <Layout className="w-4 h-4" />
                </div>
                <h2 className={`text-xs font-black uppercase tracking-[0.2em] ${isDark ? 'text-white' : 'text-slate-900'}`}>Procesos Registrados</h2>
              </div>
              <div className="flex items-center gap-4">
                {onTriggerAutoSync && (
                  <button
                    onClick={onTriggerAutoSync}
                    disabled={autoSyncStatus?.inProgress}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] uppercase font-bold tracking-wider transition-all border ${
                      autoSyncStatus?.inProgress
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 cursor-not-allowed'
                        : isDark
                          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
                    }`}
                    title="Actualizar todos los expedientes secuencialmente de más reciente a más antiguo"
                  >
                    <Clock className={`w-3.5 h-3.5 ${autoSyncStatus?.inProgress ? 'animate-spin text-blue-500' : 'text-slate-400'}`} />
                    {autoSyncStatus?.inProgress ? 'Actualizando...' : 'Actualizar Todos'}
                  </button>
                )}
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{filteredWatchlist.length} expedientes totales</span>
              </div>
            </div>

            {/* BUSCADOR DE EXPEDIENTES POR RADICACIÓN O SUBTÍTULO */}
            <div className={`p-4 rounded-[20px] border flex items-center gap-3 transition-colors ${
              isDark 
                ? 'bg-slate-900 border-slate-800 text-white focus-within:border-blue-500/50' 
                : 'bg-white border-slate-200 text-slate-900 focus-within:border-blue-400'
            }`}>
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Buscar expediente por número de radicación (radicado) o por el subtítulo/referencia..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className={`w-full text-xs font-semibold outline-none bg-transparent ${isDark ? 'text-white placeholder-slate-600' : 'text-slate-900 placeholder-slate-400'}`}
              />
              {searchText && (
                <button 
                  onClick={() => setSearchText('')}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white transition-all shrink-0"
                  title="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* FORMULARIO DE REGISTRO DIRECTO INTEGRADO (Hacer lo que hace en automático la app) */}
            {canManage && onDirectSearch && (
              <div className={`border rounded-[32px] p-6 shadow-md transition-all ${
                expandRegister 
                  ? isDark ? 'border-blue-500/30 bg-slate-900' : 'border-blue-200 bg-blue-50/10' 
                  : isDark ? 'border-slate-850 bg-slate-900/30 hover:border-slate-800' : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50'
              }`}>
                <div 
                  className="flex items-center justify-between cursor-pointer" 
                  onClick={() => setExpandRegister(!expandRegister)}
                >
                  <div className="flex items-center gap-4 select-none">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-200 shrink-0">
                      <Plus className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className={`text-xs font-black uppercase tracking-[0.12em] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Registrar Nuevo Expediente Aquí
                      </h3>
                      <p className="text-[10px] text-slate-400 font-medium">
                        Vincular proceso automático de 23 dígitos o carga manual
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setExpandRegister(!expandRegister); }}
                    className={`px-4 py-2 text-[10px] rounded-xl font-bold uppercase tracking-wider transition-all border ${
                      expandRegister 
                        ? 'bg-slate-800 text-slate-300 border-slate-700' 
                        : 'bg-blue-600 text-white border-transparent hover:bg-blue-700 shadow-sm'
                    }`}
                  >
                    {expandRegister ? 'Cerrar Registro' : 'Registrar Proceso'}
                  </button>
                </div>

                <AnimatePresence>
                  {expandRegister && (
                    <motion.div 
                      key="direct-register-panel"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden mt-6 pt-6 border-t border-slate-150 dark:border-slate-800 space-y-6"
                    >
                      {/* Selector de Modo */}
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setManualMode && setManualMode(false)}
                          className={`py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all border text-center ${
                            !manualMode 
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-transparent text-white shadow-lg' 
                              : isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          ⚡ Consulta Automática (23 dígitos)
                        </button>
                        <button 
                          onClick={() => setManualMode && setManualMode(true)}
                          className={`py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all border text-center ${
                            manualMode 
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 border-transparent text-white shadow-lg' 
                              : isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          ✍️ Carga Manual
                        </button>
                      </div>

                      {/* Selector de Categorías */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">
                          Rama / Categoria del Proceso
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {['Civil', 'Laboral', 'Penal', 'Administrativo', 'Otro'].map((cat) => {
                            const isSelected = procesoCategoria === cat;
                            let emoji = '🏷️';
                            if (cat === 'Civil') emoji = '⚖️';
                            if (cat === 'Laboral') emoji = '💼';
                            if (cat === 'Penal') emoji = '🚨';
                            if (cat === 'Administrativo') emoji = '🏛️';

                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setProcesoCategoria && setProcesoCategoria(cat)}
                                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all flex items-center gap-1.5 ${
                                  isSelected 
                                    ? 'bg-slate-900 border-transparent text-white shadow-md dark:bg-white dark:text-slate-900' 
                                    : isDark
                                      ? 'bg-slate-800 border-slate-700 text-slate-450 hover:text-white'
                                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                <span>{emoji}</span>
                                <span>{cat}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Consulta Automática */}
                      {!manualMode ? (
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">
                            Número de Radicación (Siguiente Formato: 23 dígitos numéricos)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-3">
                            <input 
                              type="text" 
                              maxLength={23}
                              placeholder="Ej: 11001400302520230012300"
                              value={radicacion}
                              onChange={(e) => setRadicacion && setRadicacion(e.target.value)}
                              className={`flex-1 rounded-2xl py-4 px-6 text-sm font-mono focus:ring-2 focus:ring-blue-600 outline-none transition-all border ${
                                isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-650' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                              }`}
                              onKeyDown={(e) => e.key === 'Enter' && onDirectSearch()}
                            />
                            <button 
                              onClick={onDirectSearch}
                              disabled={loading || (radicacion ? radicacion.trim().length < 23 : true)}
                              className="px-6 py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-blue-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                              Consultar y Sincronizar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">Número de Radicación</label>
                               <input 
                                 value={radicacion}
                                 onChange={(e) => setRadicacion && setRadicacion(e.target.value)}
                                 className={`w-full rounded-2xl p-4 text-xs font-mono focus:ring-2 focus:ring-blue-600 outline-none border ${
                                   isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-205 text-slate-900'
                                 }`}
                                 placeholder="23 dígitos numéricos"
                               />
                            </div>
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">Clase de Proceso</label>
                               <input 
                                 value={manualData?.claseProceso || ''}
                                 onChange={(e) => setManualData && setManualData({...manualData, claseProceso: e.target.value})}
                                 className={`w-full rounded-2xl p-4 text-xs focus:ring-2 focus:ring-blue-600 outline-none border ${
                                   isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-205 text-slate-900'
                                 }`}
                                 placeholder="Ej: Ejecutivo, Ordinario, Tutela"
                               />
                            </div>
                          </div>

                          <div className="space-y-1">
                             <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">Despacho / Juzgado</label>
                             <div className="relative">
                               <Building className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                               <input 
                                 value={manualData?.despacho || ''}
                                 onChange={(e) => setManualData && setManualData({...manualData, despacho: e.target.value})}
                                 className={`w-full rounded-2xl p-4 pl-12 text-xs focus:ring-2 focus:ring-blue-600 outline-none border ${
                                   isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-205 text-slate-900'
                                 }`}
                                 placeholder="Nombre completo del despacho o juzgado"
                               />
                             </div>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">⚖️ Demandante (Actor / Fiscalía)</label>
                               <div className="relative">
                                 <User className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                                 <input 
                                   value={manualData?.demandante || ''}
                                   onChange={(e) => setManualData && setManualData({...manualData, demandante: e.target.value})}
                                   className={`w-full rounded-2xl p-4 pl-12 text-xs focus:ring-2 focus:ring-blue-600 outline-none border ${
                                     isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-205 text-slate-900'
                                   }`}
                                   placeholder="Ej: Juan Pérez"
                                 />
                               </div>
                            </div>
                            <div className="space-y-1">
                               <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-1 block">👤 Demandado (Opositor / Procesado)</label>
                               <div className="relative">
                                 <User className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                                 <input 
                                   value={manualData?.demandado || ''}
                                   onChange={(e) => setManualData && setManualData({...manualData, demandado: e.target.value})}
                                   className={`w-full rounded-2xl p-4 pl-12 text-xs focus:ring-2 focus:ring-blue-600 outline-none border ${
                                     isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-205 text-slate-900'
                                   }`}
                                   placeholder="Ej: Inversiones ABC S.A.S."
                                 />
                               </div>
                            </div>
                          </div>

                          <button 
                            onClick={addManual}
                            disabled={!radicacion || radicacion.length < 23 || !manualData?.claseProceso}
                            className="w-full py-4 rounded-2xl font-bold text-xs uppercase tracking-widest bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-md"
                          >
                            Vincular Expediente Manual
                          </button>
                        </div>
                      )}

                      {/* Notificación de error si ocurre */}
                      {error && (
                        <div className={`p-4 rounded-2xl text-xs flex gap-3 border ${
                          isDark ? 'bg-red-950/45 border-red-900/40 text-red-200' : 'bg-red-50 border-red-150 text-red-700'
                        }`}>
                          <Info className="w-4 h-4 text-red-500 shrink-0" />
                          <div>
                            <p className="font-bold">Error en Registro de Proceso</p>
                            <p className="mt-0.5">{error}</p>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Filtros de Categoría para Expedientes */}
            {filteredWatchlist.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 pt-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  {['Todos', 'Civil', 'Laboral', 'Penal', 'Administrativo', 'Otro'].map((cat) => {
                    const isSelected = filterCategory.toLowerCase() === cat.toLowerCase();
                    let emoji = '🏷️';
                    if (cat === 'Todos') emoji = '📁';
                    if (cat === 'Civil') emoji = '⚖️';
                    if (cat === 'Laboral') emoji = '💼';
                    if (cat === 'Penal') emoji = '🚨';
                    if (cat === 'Administrativo') emoji = '🏛️';
                    
                    // Calcular cantidad de esta categoria
                    const count = cat === 'Todos' 
                      ? filteredWatchlist.length 
                      : filteredWatchlist.filter(item => (item.categoria || 'Otro').toLowerCase() === cat.toLowerCase()).length;

                    return (
                      <button
                        key={cat}
                        onClick={() => setFilterCategory(cat)}
                        className={`px-4 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-2 border ${
                          isSelected 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-900/10' 
                            : isDark
                              ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-850'
                              : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-[12px]">{emoji}</span>
                        <span>{cat}</span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${
                          isSelected 
                            ? 'bg-white/20 text-white' 
                            : isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-150 text-slate-400'
                        }`}>{count}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Filtros de Orden - Reciente, Favorito, Antiguo */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1.5">Organizar por:</span>
                    {[
                      { id: 'recent', label: 'Más Reciente ⚡', title: 'Mostrar agregados recientemente gratis' },
                      { id: 'favorite', label: 'Favorito Primero ⭐', title: 'Mostrar favoritos al principio' },
                      { id: 'oldest', label: 'Más Antiguo ⏳', title: 'Mostrar agregados más antiguos de primero' }
                    ].map((opt) => {
                      const isSelected = sortOrder === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => setSortOrder(opt.id as any)}
                          title={opt.title}
                          className={`px-3 py-1.5 rounded-xl text-[10px] uppercase font-black tracking-wider transition-all border cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow shadow-indigo-900/15'
                              : isDark
                                ? 'bg-slate-900 border-slate-800 text-slate-450 hover:text-white hover:bg-slate-850'
                                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {sortedAndFiltered.length} expedientes organizados
                  </div>
                </div>
              </div>
            )}

            {filteredWatchlist.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`border-2 border-dashed rounded-[40px] p-20 text-center space-y-6 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
              >
                <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto ${isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-50 text-slate-300'}`}>
                  <Search className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Tu lista está vacía</h2>
                  <p className="text-slate-500 max-w-sm mx-auto leading-relaxed">Comienza a monitorear tus trámites judiciales ingresando un número de radicación válido.</p>
                </div>
                {canManage && (
                  <button 
                    onClick={() => { setExpandRegister(true); }}
                    className={`px-8 py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl active:scale-95 ${isDark ? 'shadow-blue-900/20' : 'shadow-blue-100'}`}
                  >
                    Añadir primer proceso
                  </button>
                )}
              </motion.div>
            ) : filteredByCategory.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`border rounded-[32px] p-16 text-center space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
              >
                <div className="text-4xl">🔎</div>
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Sin expedientes</h3>
                <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed">No tienes ningún proceso registrado con la categoría <strong>"{filterCategory}"</strong>.</p>
                <button 
                  onClick={() => setFilterCategory('Todos')}
                  className="px-5 py-2.5 rounded-xl border text-xs font-bold uppercase transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Ver todos los expedientes
                </button>
              </motion.div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AnimatePresence mode="popLayout">
                  {sortedAndFiltered.map((item, idx) => {
                    const catInfo = (item.categoria || 'Otro').toLowerCase();
                    const badgeStyles = 
                      catInfo === 'civil' ? 'bg-blue-950/40 text-blue-400 border-blue-900/40' :
                      catInfo === 'laboral' ? 'bg-amber-950/40 text-amber-450 border-amber-900/40' :
                      catInfo === 'penal' ? 'bg-rose-955/40 text-rose-400 border-rose-900/40' :
                      catInfo === 'administrativo' ? 'bg-emerald-950/40 text-emerald-450 border-emerald-900/40' :
                      'bg-slate-800 text-slate-350 border-slate-700';
                    const catIcon = 
                      catInfo === 'civil' ? '⚖️' :
                      catInfo === 'laboral' ? '💼' :
                      catInfo === 'penal' ? '🚨' :
                      catInfo === 'administrativo' ? '🏛️' :
                      '🏷️';

                    return (
                      <motion.div
                        key={item.idProceso}
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.03 }}
                        onClick={() => loadDetails(item)}
                        className={`border p-6 rounded-[32px] hover:shadow-2xl transition-all cursor-pointer group relative overflow-hidden flex flex-col h-full ${isDark ? 'bg-slate-900 border-slate-850 hover:border-slate-700 hover:shadow-slate-900' : 'bg-white border-slate-100 hover:shadow-slate-200'}`}
                      >
                        <div className="flex items-start justify-between mb-6">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${item.hasNewActions ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : isDark ? 'bg-slate-800 text-slate-600 group-hover:bg-blue-900/40 group-hover:text-blue-400' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
                            <Gavel className="w-6 h-6" />
                          </div>
                          <div className="flex gap-1.5 items-center flex-wrap justify-end">
                            <span className={`px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md border flex items-center gap-1 shrink-0 ${badgeStyles}`}>
                              <span>{catIcon}</span>
                              <span>{item.categoria || 'Otro'}</span>
                            </span>
                            {item.hasNewActions && (
                              <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full animate-pulse shadow-lg shadow-blue-200">
                                <Sparkles className="w-3 h-3" /> nueva actuación
                              </span>
                            )}
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                onToggleFavorite && onToggleFavorite(item.idProceso, !!item.favorito); 
                              }}
                              className={`p-2 rounded-xl transition-all ${
                                item.favorito 
                                  ? 'bg-amber-100 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400' 
                                  : `opacity-40 group-hover:opacity-100 ${isDark ? 'text-slate-400 hover:text-amber-400 hover:bg-slate-800' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'}`
                              }`}
                              title={item.favorito ? "Quitar de favoritos" : "Marcar como favorito"}
                            >
                              <Star className={`w-4 h-4 ${item.favorito ? 'fill-amber-500' : ''}`} />
                            </button>
                            {canManage && (
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  onRemove(item.idProceso); 
                                }}
                                className={`p-2 rounded-xl transition-all opacity-0 group-hover:opacity-100 ${isDark ? 'bg-red-900/20 text-red-400 hover:bg-red-600 hover:text-white' : 'bg-red-50 text-red-400 hover:bg-red-500 hover:text-white'}`}
                                title="Eliminar Proceso"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        <div className="space-y-4 flex-1">
                          <div>
                            <h3 className={`text-lg font-bold leading-tight group-hover:text-blue-600 transition-colors uppercase truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              {item.radicacion}
                            </h3>
                            {item.customSubtitle && (
                              <p className={`text-xs font-semibold italic mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                {item.customSubtitle}
                              </p>
                            )}
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                              {item.data.claseProceso}
                            </p>
                          </div>

                          <div className={`pt-4 border-t space-y-3 ${isDark ? 'border-slate-800' : 'border-slate-50'}`}>
                            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                              <Layout className="w-3.5 h-3.5 opacity-50" />
                              <span className="truncate">{item.data.despacho}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-blue-600 font-bold">
                              <Clock className="w-3.5 h-3.5" />
                              Ult. Movimiento: {item.lastUpdate}
                            </div>
                          </div>
                        </div>

                        <div className={`mt-6 flex items-center justify-between pt-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-50'}`}>
                          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">ID: {item.idProceso}</span>
                          <ExternalLink className="w-4 h-4 text-slate-300 group-hover:text-blue-400" />
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
