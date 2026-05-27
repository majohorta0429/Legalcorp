import React from 'react';
import { motion } from 'motion/react';
import { Search as SearchIcon, ArrowLeft, Building, User, Info, Loader2, Sparkles } from 'lucide-react';

interface SearchProps {
  radicacion: string;
  setRadicacion: (val: string) => void;
  onSearch: () => void;
  manualMode: boolean;
  setManualMode: (val: boolean) => void;
  manualData: any;
  setManualData: (data: any) => void;
  addManual: () => void;
  loading: boolean;
  error: string | null;
  onBack: () => void;
  theme?: 'light' | 'dark';
}

export const Search: React.FC<SearchProps> = ({
  radicacion,
  setRadicacion,
  onSearch,
  manualMode,
  setManualMode,
  manualData,
  setManualData,
  addManual,
  loading,
  error,
  onBack,
  theme = 'light'
}) => {
  const isDark = theme === 'dark';

  return (
    <div className={`flex-1 p-8 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={onBack}
          className={`flex items-center gap-2 transition-colors mb-10 group ${isDark ? 'text-slate-400 hover:text-blue-400' : 'text-slate-400 hover:text-blue-600'}`}
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs font-bold uppercase tracking-widest">Volver al Inicio</span>
        </button>

        {!manualMode ? (
          <div className="space-y-12">
            <div className="text-center space-y-4">
               <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-[32px] flex items-center justify-center mx-auto mb-6 transform rotate-3">
                  <SearchIcon className="w-10 h-10" />
               </div>
               <h1 className={`text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Nueva Consulta Judicial</h1>
               <p className="text-slate-500 max-w-md mx-auto">Ingresa el número de radicación de 23 dígitos para sincronizar el proceso con tu firma.</p>
            </div>

            <div className="max-w-2xl mx-auto space-y-6">
               <div className="relative group">
                  <input 
                    type="text" 
                    placeholder="Ejem: 11001400302520230012300"
                    value={radicacion}
                    onChange={(e) => setRadicacion(e.target.value)}
                    className={`w-full border-2 rounded-[32px] py-6 px-10 text-xl font-mono focus:border-blue-600 focus:ring-0 transition-all outline-none shadow-xl ${isDark ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-600 shadow-slate-950' : 'bg-white border-slate-100 shadow-slate-100/50'}`}
                    onKeyDown={(e) => e.key === 'Enter' && onSearch()}
                  />
                  <button 
                    onClick={onSearch}
                    disabled={loading || radicacion.trim().length < 23}
                    className="absolute right-3 top-3 bottom-3 px-8 bg-blue-600 text-white rounded-[24px] font-bold text-sm hover:bg-blue-700 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Consultar Ahora
                  </button>
               </div>

               {error && (
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.95 }}
                   animate={{ opacity: 1, scale: 1 }}
                   className={`border p-6 rounded-[28px] text-sm flex flex-col gap-3 shadow-lg ${isDark ? 'bg-red-900/20 border-red-900/40 text-red-100' : 'bg-red-50 border-red-200 text-red-700'}`}
                 >
                   <div className="flex gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isDark ? 'bg-red-500/20' : 'bg-red-500/10'}`}>
                        <SearchIcon className="w-5 h-5 text-red-500" />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-base mb-1">¡Atención!</p>
                        <p className="leading-relaxed whitespace-pre-wrap">{error}</p>
                      </div>
                   </div>
                   <div className={`mt-4 pt-4 border-t h-px ${isDark ? 'border-red-900/40' : 'border-red-100'}`} />
                   <p className="text-xs opacity-70 italic">
                     Si el sistema de la rama judicial está fallando o el radicado es muy reciente, puedes optar por la carga manual.
                   </p>
                   <button 
                    onClick={() => setManualMode(true)}
                    className="mt-2 w-max py-2 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-white/5 hover:bg-white/10 transition-colors"
                   >
                     Activar Carga Manual
                   </button>
                 </motion.div>
               )}

               <div className={`rounded-[32px] p-8 border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="flex gap-4">
                     <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-white border-slate-200'}`}>
                        <Info className="w-5 h-5 text-slate-400" />
                     </div>
                     <div className="space-y-1">
                        <h4 className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-300' : 'text-slate-900'}`}>Información de Seguridad</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Nuestra plataforma se conecta directamente con los servidores de la rama judicial. Si la consulta tarda más de lo usual, es posible que los servidores oficiales tengan alta demanda.
                        </p>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h1 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Registro Manual de Proceso</h1>
                <p className="text-slate-500">Completa la información básica para iniciar el seguimiento</p>
              </div>
              <button 
                onClick={() => setManualMode(false)}
                className="text-xs font-bold text-blue-600 uppercase tracking-widest hover:underline"
              >
                Volver a consulta automática
              </button>
            </div>

            <div className={`border rounded-[40px] p-10 shadow-xl space-y-8 ${isDark ? 'bg-slate-900 border-slate-800 shadow-slate-950' : 'bg-white border-slate-200 shadow-slate-100'}`}>
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-2">
                   <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Número de Radicación</label>
                   <input 
                     value={radicacion}
                     onChange={(e) => setRadicacion(e.target.value)}
                     className={`w-full rounded-2xl p-4 text-sm font-mono focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                     placeholder="23 dígitos numéricos"
                   />
                </div>
                <div className="space-y-2">
                   <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Clase de Proceso</label>
                   <input 
                     value={manualData.claseProceso}
                     onChange={(e) => setManualData({...manualData, claseProceso: e.target.value})}
                     className={`w-full rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                     placeholder="Ej: Ejecutivo, Ordinario, Tutela"
                   />
                </div>
              </div>

              <div className="space-y-2">
                   <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Despacho / Juzgado</label>
                   <div className="relative">
                      <Building className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                      <input 
                        value={manualData.despacho}
                        onChange={(e) => setManualData({...manualData, despacho: e.target.value})}
                        className={`w-full rounded-2xl p-4 pl-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                        placeholder="Nombre completo del juzgado"
                      />
                   </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">⚖️ Demandante (Actor / Fiscalía)</label>
                     <div className="relative">
                        <User className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                        <input 
                          value={manualData.demandante || ''}
                          onChange={(e) => setManualData({...manualData, demandante: e.target.value})}
                          className={`w-full rounded-2xl p-4 pl-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                          placeholder="Ej: Juan Pérez"
                        />
                     </div>
                </div>

                <div className="space-y-2">
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">👤 Demandado (Opositor / Procesado)</label>
                     <div className="relative">
                        <User className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                        <input 
                          value={manualData.demandado || ''}
                          onChange={(e) => setManualData({...manualData, demandado: e.target.value})}
                          className={`w-full rounded-2xl p-4 pl-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                          placeholder="Ej: Inversiones ABC S.A.S."
                        />
                     </div>
                </div>
              </div>

              <button 
                onClick={addManual}
                disabled={radicacion.length < 23 || !manualData.claseProceso}
                className={`w-full py-5 rounded-3xl font-bold text-lg transition-all flex items-center justify-center gap-3 shadow-2xl disabled:opacity-50 ${isDark ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-900/20' : 'bg-slate-900 text-white hover:bg-blue-600 shadow-slate-200'}`}
              >
                Vincular Proceso Manualmente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
