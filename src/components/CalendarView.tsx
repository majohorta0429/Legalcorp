import React, { useState, useMemo, useEffect } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO,
  isToday
} from 'date-fns';
import { es } from 'date-fns/locale';
import { getDayStatus } from '../utils/colombiaHolidays';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Calendar as CalendarIcon, 
  Gavel, 
  Clock,
  Layout,
  MessageSquare,
  Trash2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WatchlistItem, UserProfile, CalendarEvent } from '../types';

interface CalendarViewProps {
  watchlist: WatchlistItem[];
  userProfile: UserProfile | null;
  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onRemoveEvent: (id: string) => void;
  onSelectProcess?: (item: WatchlistItem) => void;
  initialSelectedDate?: Date | null;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ 
  watchlist, 
  userProfile, 
  events: personalEvents,
  onAddEvent,
  onRemoveEvent,
  onSelectProcess,
  initialSelectedDate
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', description: '', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00' });
  
  useEffect(() => {
    if (initialSelectedDate) {
      setSelectedDate(initialSelectedDate);
      setCurrentMonth(initialSelectedDate);
    }
  }, [initialSelectedDate]);
  
  const isDark = userProfile?.theme === 'dark';

  // Sincronizar actuaciones de los juzgados como eventos
  const allEvents = useMemo(() => {
    const judicialEvents: CalendarEvent[] = [];

    watchlist.forEach(item => {
      const listActuaciones = item.detailInfo?.actuaciones || item.data?.detailInfo?.actuaciones || [];
      if (Array.isArray(listActuaciones)) {
        // Solo las últimas 5 actuaciones se sincronizan con el calendario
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

      // Fallback si no tiene actuaciones detalladas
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

    // Combinamos con los eventos personales (que ya vienen del backend)
    return [...judicialEvents, ...personalEvents];
  }, [watchlist, personalEvents]);

  // Clasificar eventos futuros y último evento pasado
  const { futureEvents, lastPastEvent } = useMemo(() => {
    const now = new Date();
    
    const parsedEvents = allEvents.map(e => {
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
    }).filter(e => e.dateObj.getTime() > 0);

    // Separar futuros de pasados
    const future = parsedEvents
      .filter(e => e.dateObj.getTime() > now.getTime())
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime()); // Cronológica (más cercanos primero)

    const past = parsedEvents
      .filter(e => e.dateObj.getTime() <= now.getTime())
      .sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime()); // Inversa (más reciente primero)

    const lastPast = past.length > 0 ? past[0] : null;

    return { futureEvents: future, lastPastEvent: lastPast };
  }, [allEvents]);

  const handleSaveEvent = () => {
    if (!newEvent.title || !newEvent.date) return;
    
    // Crear fecha combinada
    const combinedDate = `${newEvent.date}T${newEvent.time}:00`;
    
    onAddEvent({
      title: newEvent.title,
      description: newEvent.description,
      date: combinedDate,
      type: 'personal'
    });
    
    setShowAddModal(false);
    setNewEvent({ title: '', description: '', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00' });
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const renderHeader = () => (
    <div className="flex items-center justify-between mb-8">
      <div className="space-y-1">
        <h2 className={`text-2xl font-black uppercase tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {format(currentMonth, 'MMMM yyyy', { locale: es })}
        </h2>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Calendario de Actuaciones</p>
      </div>
      <div className="flex items-center gap-4">
        <div className={`p-1 rounded-xl flex gap-1 ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-100 shadow-sm'}`}>
          <button onClick={prevMonth} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-50 text-slate-600'}`}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => setCurrentMonth(new Date())} className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-blue-400' : 'hover:bg-slate-50 text-blue-600'}`}>
            Hoy
          </button>
          <button onClick={nextMonth} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-50 text-slate-600'}`}>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-900/20 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Nuevo Evento
        </button>
      </div>
    </div>
  );

  const renderDays = () => {
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return (
      <div className="grid grid-cols-7 mb-4">
        {days.map(day => (
          <div key={day} className="text-center text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const allDays = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="grid grid-cols-7 gap-px rounded-[32px] overflow-hidden border border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shadow-2xl">
        {allDays.map((d) => {
          const dayEvents = allEvents.filter(e => {
            if (!e.date) return false;
            try {
              return isSameDay(parseISO(e.date), d);
            } catch {
              return isSameDay(new Date(e.date), d);
            }
          });
          const isSelected = isSameDay(d, selectedDate);
          const isCurrentMonth = isSameMonth(d, monthStart);
          const isTodayDate = isToday(d);

          // Get Colombian holiday and weekend status
          const { isHoliday, holidayName, isWeekend } = getDayStatus(d);

          let dayBgClass = '';
          if (isCurrentMonth) {
            if (isHoliday) {
              dayBgClass = isDark
                ? 'bg-rose-950/15 text-rose-350 border-l border-rose-900/60 hover:bg-rose-950/25'
                : 'bg-rose-50/45 text-rose-910 border-l border-rose-200 hover:bg-rose-100/50';
            } else if (isWeekend) {
              dayBgClass = isDark
                ? 'bg-slate-950/40 text-slate-400 border-l border-slate-800/40 hover:bg-slate-950/50'
                : 'bg-slate-50/40 text-slate-500 hover:bg-slate-100/35';
            } else {
              dayBgClass = isDark
                ? 'bg-slate-900 text-white hover:bg-slate-850'
                : 'bg-white text-slate-800 hover:bg-slate-50';
            }
          } else {
            if (isHoliday || isWeekend) {
              dayBgClass = isDark
                ? 'bg-slate-950/20 text-slate-800'
                : 'bg-slate-50/20 text-slate-300';
            } else {
              dayBgClass = isDark
                ? 'bg-slate-950/50 text-slate-700'
                : 'bg-slate-50/50 text-slate-300';
            }
          }

          return (
            <div
              key={d.toString()}
              onClick={() => setSelectedDate(d)}
              className={`min-h-[165px] p-2.5 cursor-pointer transition-all relative group flex flex-col justify-between
                ${dayBgClass}
                ${isSelected ? (isDark ? 'ring-2 ring-blue-500 inset-0 z-10 bg-blue-950/10' : 'ring-2 ring-blue-600 inset-0 z-10 bg-blue-50/10') : ''}
              `}
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold ${isTodayDate ? 'w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30' : ''}`}>
                    {format(d, 'd')}
                  </span>
                  <div className="flex items-center gap-1">
                    {isHoliday && isCurrentMonth && (
                      <span className="text-[7px] font-black uppercase text-rose-600 dark:text-rose-400 bg-rose-500/10 px-1 py-0.5 rounded leading-none">
                        COL
                      </span>
                    )}
                    {dayEvents.length > 0 && (
                      <span className={`text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-full ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                        {dayEvents.length} E
                      </span>
                    )}
                  </div>
                </div>

                {isHoliday && isCurrentMonth && (
                  <div className="text-[7.5px] font-black text-rose-600 dark:text-rose-400 pb-1.5 leading-tight uppercase tracking-tight truncate max-w-full" title={holidayName}>
                    🇨🇴 {holidayName}
                  </div>
                )}

                <div className="space-y-1 max-h-[105px] overflow-y-auto scrollbar-hide">
                  {dayEvents.map(event => (
                    <div 
                      key={event.id}
                      className={`p-1 rounded text-[8px] font-medium leading-normal whitespace-normal break-words transition-all hover:scale-[1.02] hover:shadow-xs group/event relative
                        ${event.type === 'judicial' 
                          ? (isDark ? 'bg-blue-950/40 text-blue-300 border border-blue-800/25' : 'bg-blue-50/80 text-blue-800 border border-blue-150/50') 
                          : (isDark ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/25' : 'bg-emerald-50/80 text-emerald-800 border border-emerald-150/50')}
                      `}
                    >
                      <div className="flex items-start gap-1">
                        {event.type === 'judicial' ? (
                          <Gavel className="w-2 h-2 text-blue-500 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-2 h-2 text-emerald-500 shrink-0 mt-0.5" />
                        )}
                        <span className="line-clamp-2 font-semibold break-words tracking-tight">
                          {event.title}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className={`flex-1 p-8 overflow-y-auto ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
      <div className="max-w-7xl mx-auto flex gap-8 h-full">
        <div className="flex-1">
          {renderHeader()}
          {renderDays()}
          {renderCells()}
        </div>

        {/* Sidebar de detalles del día y actuaciones con dos cuadros del mismo tamaño */}
        <div className="w-80 shrink-0 flex flex-col gap-6 min-h-[700px]">
          {/* CUADRO 1: Detalles del Día */}
          <div className={`flex-1 border rounded-[40px] p-6 shadow-sm flex flex-col min-h-0 justify-between ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <div className="space-y-4 flex-1 flex flex-col min-h-0">
              <div className="space-y-2">
                 <h3 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Detalles del Día</h3>
                 <div className="flex items-end gap-2">
                    <span className={`text-4xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{format(selectedDate, 'd')}</span>
                    <div className="mb-1">
                      <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{format(selectedDate, 'EEEE', { locale: es })}</p>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{format(selectedDate, 'MMMM yyyy', { locale: es })}</p>
                    </div>
                 </div>
              </div>

              {/* Indicador de Estado del Día en Colombia */}
              {(() => {
                const status = getDayStatus(selectedDate);
                return (
                  <div className={`px-4 py-2.5 rounded-2xl flex items-center justify-between text-[9px] uppercase font-black tracking-wider ${
                    status.isHoliday 
                      ? (isDark ? 'bg-rose-500/10 text-rose-400 border border-rose-950/45' : 'bg-rose-50 text-rose-600 border border-rose-100')
                      : status.isWeekend
                      ? (isDark ? 'bg-slate-950/65 text-slate-400 border border-slate-800' : 'bg-slate-50 text-slate-500 border border-slate-100')
                      : (isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-950/45' : 'bg-emerald-50 text-emerald-700 border border-emerald-100')
                  }`}>
                    <span className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        status.isHoliday ? 'bg-rose-500' : status.isWeekend ? 'bg-slate-400' : 'bg-emerald-500'
                      }`}></span>
                      {status.isHoliday ? 'Festivo Colombia' : status.isWeekend ? 'Fin de Semana' : 'Día Hábil judicial'}
                    </span>
                    {status.isHoliday && (
                      <span className="opacity-95 font-bold truncate max-w-[130px] text-right">
                        {status.holidayName}
                      </span>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-4 flex-1 overflow-y-auto pr-1 scrollbar-hide">
                 {allEvents.filter(e => {
                   if (!e.date) return false;
                   try {
                     return isSameDay(parseISO(e.date), selectedDate);
                   } catch {
                     return isSameDay(new Date(e.date), selectedDate);
                   }
                 }).length === 0 ? (
                   <div className="flex flex-col items-center justify-center py-8 text-center space-y-3">
                     <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-700' : 'bg-slate-55 text-slate-200'}`}>
                       <CalendarIcon className="w-5 h-5" />
                     </div>
                     <p className="text-[10px] font-medium text-slate-400 px-4">No hay eventos para este día.</p>
                   </div>
                 ) : (
                   allEvents.filter(e => {
                     if (!e.date) return false;
                     try {
                       return isSameDay(parseISO(e.date), selectedDate);
                     } catch {
                       return isSameDay(new Date(e.date), selectedDate);
                     }
                   }).map(event => {
                     const targetProcess = watchlist.find(p => p.radicacion === event.radicacion);
                     return (
                       <div 
                         key={`detail-${event.id}`}
                         className={`p-4 rounded-3xl border space-y-2.5 transition-all hover:scale-[1.01] ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'} group/item`}
                       >
                         <div className="flex items-center justify-between">
                           <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-full ${event.type === 'judicial' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'}`}>
                             {event.type === 'judicial' ? 'Judicial' : 'Personal'}
                           </span>
                           <div className="flex items-center gap-2">
                             <span className="text-[9px] font-bold text-slate-400">
                               {(() => {
                                 if (!event.date) return '--:--';
                                 try {
                                   if (event.date.includes('T')) {
                                     return format(parseISO(event.date), 'HH:mm');
                                   }
                                   return 'Todo el día';
                                 } catch {
                                   return 'Todo el día';
                                 }
                               })()}
                             </span>
                             {event.type === 'personal' && (
                               <button 
                                 onClick={(e) => { e.stopPropagation(); onRemoveEvent(event.id); }}
                                 className="opacity-0 group-hover/item:opacity-100 p-1 hover:text-red-500 transition-opacity"
                               >
                                 <Trash2 className="w-3 h-3" />
                               </button>
                             )}
                           </div>
                         </div>
                         <h4 className={`text-xs font-bold leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{event.title}</h4>
                         {event.description && <p className="text-[10px] text-slate-500 font-medium leading-relaxed">{event.description}</p>}
                         {event.radicacion && (
                           <div className="pt-1.5 space-y-1.5">
                             <div className="flex items-center gap-2">
                               <Layout className="w-3 h-3 text-blue-600" />
                               <span className="text-[9px] font-mono text-blue-500">{event.radicacion}</span>
                             </div>
                             {targetProcess && onSelectProcess && (
                               <button 
                                 onClick={(e) => { e.stopPropagation(); onSelectProcess(targetProcess); }}
                                 className="w-fit text-[9px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 uppercase tracking-widest mt-0.5 block"
                               >
                                 Ver Expediente →
                               </button>
                             )}
                           </div>
                         )}
                       </div>
                     );
                   })
                 )}
              </div>
            </div>

            <button 
              onClick={() => setShowAddModal(true)}
              className={`w-full py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 mt-4 ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-900 text-white hover:bg-blue-600'}`}
            >
              <Plus className="w-4 h-4" />
              Añadir Actuación Propia
            </button>
          </div>

          {/* CUADRO 2: Próximas y Recientemente Pasadas Actuaciones */}
          <div className={`flex-1 border rounded-[40px] p-6 shadow-sm flex flex-col min-h-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Siguientes & Recientes</h3>
              {futureEvents.length > 0 && (
                <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${isDark ? 'bg-blue-950 text-blue-400 border border-blue-900/30' : 'bg-blue-50 text-blue-600'}`}>
                  {futureEvents.length}
                </span>
              )}
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto pr-1 scrollbar-hide">
              {/* Próximas (Futuras) primero */}
              <div className="space-y-2">
                <div className="text-blue-500 dark:text-blue-400 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 pt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 animate-pulse"></span>
                  Siguientes Actuaciones
                </div>

                {futureEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-4">Sin actuaciones futuras</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {futureEvents.slice(0, 3).map(event => {
                      const targetProcess = watchlist.find(p => p.radicacion === event.radicacion);
                      return (
                        <div 
                          key={`future-${event.id}`}
                          className={`p-3.5 rounded-3xl border space-y-2 transition-all hover:scale-[1.01] ${isDark ? 'bg-slate-800/30 border-slate-800/60' : 'bg-slate-50/50 border-slate-100'} group/item`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-[7px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded-md ${event.type === 'judicial' ? 'bg-blue-600/10 text-blue-500' : 'bg-emerald-600/10 text-emerald-500'}`}>
                              {event.type === 'judicial' ? 'Judicial' : 'Personal'}
                            </span>
                            <span className="text-[9px] font-mono font-bold text-slate-400">
                              {format(event.dateObj, "d 'de' MMM", { locale: es })}
                            </span>
                          </div>
                          <h4 className={`text-[11px] font-bold leading-tight ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>{event.title}</h4>
                          {event.radicacion && (
                            <div className="flex items-center justify-between pt-0.5">
                              <span className="text-[8.5px] font-mono text-blue-500 truncate max-w-[120px]">{event.radicacion}</span>
                              {targetProcess && onSelectProcess && (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); onSelectProcess(targetProcess); }}
                                  className="text-[8.5px] font-black text-blue-600 dark:text-blue-400 hover:underline uppercase tracking-wider"
                                >
                                  Ver →
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Última Actuación Reciente (Pasada) después */}
              {lastPastEvent && (
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800/60 pt-4">
                  <div className="flex items-center gap-1.5 text-amber-500 dark:text-amber-400 text-[9px] font-black uppercase tracking-widest">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                    Última Reciente (Pasada)
                  </div>
                  <div className={`p-4 rounded-3xl border space-y-2 transition-all hover:scale-[1.01] ${isDark ? 'bg-slate-850/80 border-slate-800' : 'bg-amber-50/20 border-amber-100/60'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[7px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded-md ${lastPastEvent.type === 'judicial' ? 'bg-blue-600/10 text-blue-500' : 'bg-emerald-600/10 text-emerald-500'}`}>
                        {lastPastEvent.type === 'judicial' ? 'Judicial' : 'Personal'}
                      </span>
                      <span className="text-[9px] font-mono font-bold text-slate-400">
                        {format(lastPastEvent.dateObj, "d 'de' MMM", { locale: es })}
                      </span>
                    </div>
                    <h4 className={`text-[11px] font-bold leading-tight ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{lastPastEvent.title}</h4>
                    {lastPastEvent.radicacion && (
                      <span className="text-[8.5px] font-mono text-blue-500 block truncate">{lastPastEvent.radicacion}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal para añadir evento */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={`w-full max-w-lg rounded-[40px] overflow-hidden shadow-2xl relative z-10 ${isDark ? 'bg-slate-900 border border-slate-800 text-white' : 'bg-white border text-slate-900'}`}
            >
              <div className="p-8 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold uppercase tracking-tight">Nueva Actuación</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Añade un evento manual a tu calendario</p>
                  </div>
                  <button onClick={() => setShowAddModal(false)} className="p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Título del Evento</label>
                    <input 
                      type="text" 
                      placeholder="Ej: Audiencia de Conciliación"
                      value={newEvent.title}
                      onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                      className={`w-full px-6 py-4 rounded-2xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Fecha</label>
                       <input 
                        type="date" 
                        value={newEvent.date}
                        onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                        className={`w-full px-6 py-4 rounded-2xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}
                      />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Hora (Opcional)</label>
                       <input 
                        type="time" 
                        value={newEvent.time}
                        onChange={e => setNewEvent({...newEvent, time: e.target.value})}
                        className={`w-full px-6 py-4 rounded-2xl text-sm focus:ring-2 focus:ring-blue-600 outline-none ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Descripción</label>
                    <textarea 
                      placeholder="Detalles adicionales sobre el evento..."
                      value={newEvent.description}
                      onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                      className={`w-full px-6 py-4 rounded-2xl text-sm focus:ring-2 focus:ring-blue-600 outline-none min-h-[100px] resize-none ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => setShowAddModal(false)}
                    className={`flex-1 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${isDark ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleSaveEvent}
                    className="flex-1 py-4 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-blue-700 shadow-xl shadow-blue-900/20 active:scale-95"
                  >
                    Guardar Evento
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
