import React, { useState, useMemo } from 'react';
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
}

export const CalendarView: React.FC<CalendarViewProps> = ({ 
  watchlist, 
  userProfile, 
  events: personalEvents,
  onAddEvent,
  onRemoveEvent
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', description: '', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00' });
  
  const isDark = userProfile?.theme === 'dark';

  // Sincronizar actuaciones de los juzgados como eventos
  const allEvents = useMemo(() => {
    const judicialEvents: CalendarEvent[] = watchlist.map(item => ({
      id: `judicial-${item.idProceso}`,
      title: `Actuación: ${item.radicacion.slice(-5)}`,
      date: item.lastUpdate, // Guardamos como string ISO
      type: 'judicial',
      description: item.data.claseProceso,
      radicacion: item.radicacion
    }));

    // Combinamos con los eventos personales (que ya vienen del backend)
    return [...judicialEvents, ...personalEvents];
  }, [watchlist, personalEvents]);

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

    const rows = [];
    let days = [];
    let day = startDate;

    const allDays = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="grid grid-cols-7 gap-px rounded-[32px] overflow-hidden border border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shadow-2xl">
        {allDays.map((d, i) => {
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

          return (
            <div
              key={d.toString()}
              onClick={() => setSelectedDate(d)}
              className={`min-h-[140px] p-4 cursor-pointer transition-all relative group
                ${isCurrentMonth ? (isDark ? 'bg-slate-900 text-white' : 'bg-white') : (isDark ? 'bg-slate-950/50 text-slate-700' : 'bg-slate-50/50 text-slate-300')}
                ${isSelected ? (isDark ? 'ring-2 ring-blue-500 inset-0 z-10' : 'ring-2 ring-blue-600 inset-0 z-10') : ''}
              `}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-bold ${isTodayDate ? 'w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30' : ''}`}>
                  {format(d, 'd')}
                </span>
                {dayEvents.length > 0 && (
                  <span className={`text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded-full ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                    {dayEvents.length} {dayEvents.length === 1 ? 'E' : 'E'}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 max-h-[80px] overflow-y-auto scrollbar-hide">
                {dayEvents.map(event => (
                  <div 
                    key={event.id}
                    className={`p-2 rounded-lg text-[9px] font-bold leading-tight truncate group/event relative
                      ${event.type === 'judicial' 
                        ? (isDark ? 'bg-blue-900/20 text-blue-300 border border-blue-800/30' : 'bg-blue-50 text-blue-700 border border-blue-100') 
                        : (isDark ? 'bg-emerald-900/20 text-emerald-300 border border-emerald-800/30' : 'bg-emerald-50 text-emerald-700 border border-emerald-100')}
                    `}
                  >
                    <div className="flex items-center gap-1">
                      {event.type === 'judicial' ? <Gavel className="w-2 h-2" /> : <Clock className="w-2 h-2" />}
                      {event.title}
                    </div>
                  </div>
                ))}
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

        {/* Sidebar de detalles del día seleccionado */}
        <div className={`w-80 shrink-0 border rounded-[40px] p-8 shadow-sm space-y-8 flex flex-col ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
          <div className="space-y-2">
             <h3 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>Detalles del Día</h3>
             <div className="flex items-end gap-2">
               <span className={`text-4xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{format(selectedDate, 'd')}</span>
               <div className="mb-1">
                 <p className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{format(selectedDate, 'EEEE', { locale: es })}</p>
                 <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{format(selectedDate, 'MMMM yyyy', { locale: es })}</p>
               </div>
             </div>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto">
             {allEvents.filter(e => {
               if (!e.date) return false;
               try {
                 return isSameDay(parseISO(e.date), selectedDate);
               } catch {
                 return isSameDay(new Date(e.date), selectedDate);
               }
             }).length === 0 ? (
               <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                 <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-700' : 'bg-slate-50 text-slate-200'}`}>
                   <CalendarIcon className="w-6 h-6" />
                 </div>
                 <p className="text-[11px] font-medium text-slate-400 px-8">No hay eventos ni actuaciones para este día.</p>
               </div>
             ) : (
               allEvents.filter(e => {
                if (!e.date) return false;
                try {
                  return isSameDay(parseISO(e.date), selectedDate);
                } catch {
                  return isSameDay(new Date(e.date), selectedDate);
                }
               }).map(event => (
                 <div 
                   key={`detail-${event.id}`}
                   className={`p-5 rounded-3xl border space-y-3 transition-all hover:scale-[1.02] ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'} group/item`}
                 >
                   <div className="flex items-center justify-between">
                     <span className={`text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-full ${event.type === 'judicial' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'}`}>
                       {event.type === 'judicial' ? 'Judicial' : 'Personal'}
                     </span>
                     <div className="flex items-center gap-2">
                       <span className="text-[9px] font-bold text-slate-400">
                         {event.date ? format(parseISO(event.date), 'HH:mm') : '--:--'}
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
                     <div className="pt-2 flex items-center gap-2">
                       <Layout className="w-3 h-3 text-blue-600" />
                       <span className="text-[9px] font-mono text-blue-500">{event.radicacion}</span>
                     </div>
                   )}
                 </div>
               ))
             )}
          </div>

          <button 
            onClick={() => setShowAddModal(true)}
            className={`w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${isDark ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-900 text-white hover:bg-blue-600'}`}
          >
            <Plus className="w-4 h-4" />
            Añadir Actuación Propia
          </button>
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
