import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Sparkles, Gavel, Calendar, Building, Info, Loader2, Clock, StickyNote, Save, Trash2, AlertCircle, CheckCircle2, RotateCw, Edit2, Check, X } from 'lucide-react';
import { WatchlistItem, Actuacion } from '../types';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
};

interface ProcessDetailProps {
  activeProcess: WatchlistItem;
  actuaciones: Actuacion[];
  loading: boolean;
  summarizing: boolean;
  summary: string | null;
  onBack: () => void;
  onSummarize: () => void;
  onUpdateNote: (id: string | number, note: string) => void;
  onToggleVisibility?: (id: string | number, isVisible: boolean) => void;
  onUpdateCategory?: (id: string | number, category: string) => void;
  onRemove: (id: string | number) => void;
  canManage: boolean;
  theme?: 'light' | 'dark';
  userProfile?: any;
  onReloadProcess?: (id: string | number) => Promise<void>;
  onUpdateSubtitle?: (id: string | number, subtitle: string) => Promise<void> | void;
}

export const ProcessDetail: React.FC<ProcessDetailProps> = ({
  activeProcess,
  actuaciones,
  loading,
  summarizing,
  summary,
  onBack,
  onSummarize,
  onUpdateNote,
  onToggleVisibility,
  onUpdateCategory,
  onRemove,
  canManage,
  theme = 'light',
  userProfile,
  onReloadProcess,
  onUpdateSubtitle
}) => {
  const [localNote, setLocalNote] = React.useState(activeProcess.privateNote || '');
  const [isSavingNote, setIsSavingNote] = React.useState(false);
  const [isReporting, setIsReporting] = React.useState(false);
  const [reportSent, setReportSent] = React.useState(false);
  const [showReportForm, setShowReportForm] = React.useState(false);
  const [reportDescription, setReportDescription] = React.useState('');
  const [isTogglingVisibility, setIsTogglingVisibility] = React.useState(false);
  const [selectedCat, setSelectedCat] = React.useState(activeProcess.categoria || 'Otro');
  const [isAddingCustomTag, setIsAddingCustomTag] = React.useState(false);
  const [customTagName, setCustomTagName] = React.useState('');
  const [isReloading, setIsReloading] = React.useState(false);
  
  // Custom Editable Subtitle State
  const [isEditingSubtitle, setIsEditingSubtitle] = React.useState(false);
  const [tempSubtitle, setTempSubtitle] = React.useState(activeProcess.customSubtitle || '');

  React.useEffect(() => {
    setTempSubtitle(activeProcess.customSubtitle || '');
  }, [activeProcess.customSubtitle, activeProcess.idProceso]);

  const handleSaveSubtitle = async () => {
    if (onUpdateSubtitle) {
      await onUpdateSubtitle(activeProcess.idProceso, tempSubtitle.trim());
    }
    setIsEditingSubtitle(false);
  };
  
  const isDark = theme === 'dark';
  const detailInfo = activeProcess.detailInfo || activeProcess.data?.detailInfo;
  const hasToggleVisibilityPerm = canManage || userProfile?.permissions?.canToggleVisibility !== false;
  const canManageTags = canManage || userProfile?.permissions?.canCreateTags !== false;

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    await onUpdateNote(activeProcess.idProceso, localNote);
    setIsSavingNote(false);
  };

  const handleToggleVisibility = async () => {
    if (!onToggleVisibility || isTogglingVisibility) return;
    setIsTogglingVisibility(true);
    try {
      await onToggleVisibility(activeProcess.idProceso, !(activeProcess.isVisibleToMembers ?? true));
    } finally {
      setIsTogglingVisibility(false);
    }
  };

  const handleReportError = async () => {
    if (isReporting || reportSent || !reportDescription.trim()) return;
    setIsReporting(true);
    try {
      await addDoc(collection(db, 'support_tickets'), {
        asunto: `Inconsistencia en proceso ${activeProcess.radicacion}`,
        mensaje: reportDescription,
        detallesSistema: `Radicado: ${activeProcess.radicacion}, ID: ${activeProcess.idProceso}, Usuario: ${userProfile?.email}`,
        prioridad: 'media',
        tipo: 'inconsistencia_datos',
        radicadoTarget: activeProcess.radicacion,
        idProcesoTarget: String(activeProcess.idProceso),
        uid: userProfile?.uid || 'anonymous',
        userEmail: userProfile?.email || 'N/A',
        firmId: userProfile?.firmId || 'N/A',
        createdAt: serverTimestamp()
      });
      setReportSent(true);
      setShowReportForm(false);
      setReportDescription('');
      setTimeout(() => setReportSent(false), 5000);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'support_tickets');
    } finally {
      setIsReporting(false);
    }
  };

  const handleReload = async () => {
    if (!onReloadProcess || isReloading) return;
    setIsReloading(true);
    try {
      await onReloadProcess(activeProcess.idProceso);
    } finally {
      setIsReloading(false);
    }
  };

  const handleRemove = () => {
    console.log("[DETAIL DELETE CLICK]", activeProcess.idProceso);
    onRemove(activeProcess.idProceso);
    onBack();
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`flex-1 overflow-hidden flex flex-col ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}
    >
      {/* Detail Header */}
      <div className={`p-8 shrink-0 border-b transition-colors duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
        {/* Navigation & Actions Top Row */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={onBack}
            className={`flex items-center gap-2 transition-colors group ${isDark ? 'text-slate-400 hover:text-blue-400' : 'text-slate-400 hover:text-blue-600'}`}
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-bold uppercase tracking-widest">Volver al Tablero</span>
          </button>

          {canManage && (
            <button 
              onClick={handleRemove}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all border ${isDark ? 'text-red-400 border-red-500/20 hover:bg-red-400/10' : 'text-red-500 border-red-200 hover:bg-red-50'}`}
              title="Dejar de vigilar este proceso"
            >
              <Trash2 className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Dejar de vigilar</span>
            </button>
          )}
        </div>

        {/* Brand/Principal Info Block */}
        <div className="space-y-4">
          <div className="space-y-2">
            {/* Process Class & ID badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-705'}`}>
                {activeProcess.data.claseProceso || detailInfo?.baselineInfo?.claseProceso || 'Expediente'}
              </span>
              <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md border ${isDark ? 'bg-slate-800/40 border-slate-700/60 text-slate-500' : 'bg-slate-50 border-slate-150 text-slate-400'}`}>
                ID: {activeProcess.idProceso}
              </span>
            </div>

            {/* Radicado / Case Filing Number */}
            <h1 className={`text-2xl md:text-3.5xl font-black tracking-tight font-mono leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {activeProcess.radicacion}
            </h1>

            {/* Juzgado / Court */}
            <div className="flex items-start gap-2 max-w-4xl pt-1">
              <Building className="w-4.5 h-4.5 text-blue-500 shrink-0 mt-0.5" />
              <p className={`text-sm font-semibold leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {activeProcess.data.despacho || detailInfo?.baselineInfo?.despacho || 'Despacho judicial no especificado'}
              </p>
            </div>
          </div>

          {/* EDITABLE SUBTITLE (Reference / Custom Title) */}
          <div className={`p-4 rounded-2xl border transition-all duration-300 ${isDark ? 'bg-slate-950/40 border-slate-800 hover:border-slate-750' : 'bg-slate-50 border-slate-200/60 hover:border-slate-300/80'}`}>
            {isEditingSubtitle ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-wider text-blue-500">Subtítulo / Referencia del Abogado</span>
                  <span className="text-[9px] text-slate-400 italic">Enter para guardar, Esc para cancelar</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tempSubtitle}
                    onChange={(e) => setTempSubtitle(e.target.value)}
                    placeholder="Ej. Entrada de cliente: Familia García - Cobro Ejecutivo de Obligación"
                    className={`flex-1 text-sm font-bold px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-600 ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-250 text-slate-950'}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveSubtitle();
                      if (e.key === 'Escape') setIsEditingSubtitle(false);
                    }}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveSubtitle}
                    className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                    title="Guardar"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsEditingSubtitle(false)}
                    className={`p-2 border rounded-xl hover:bg-slate-100 dark:hover:bg-slate-850 transition-colors ${isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'}`}
                    title="Cancelar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => setIsEditingSubtitle(true)}
                className="flex items-start justify-between cursor-pointer group/sub"
              >
                <div className="flex-1 min-w-0 pr-6">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Referencia del Abogado (Subtítulo Personalizable)</span>
                  <p className={`text-sm font-bold leading-relaxed truncate ${tempSubtitle ? (isDark ? 'text-slate-100' : 'text-slate-850') : 'text-slate-400 italic font-medium'}`}>
                    {tempSubtitle || '✍️ Haz clic aquí para agregar una referencia o cliente (ej. Ejecutivo Familiar, Cliente: Carlos, deudor, etc.)'}
                  </p>
                </div>
                <button 
                  className={`p-1.5 rounded-lg border flex items-center gap-1 shrink-0 opacity-40 group-hover/sub:opacity-100 transition-opacity duration-200 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
                  title="Editar Referencia"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-wider hidden sm:inline">Modificar</span>
                </button>
              </div>
            )}
          </div>

          {/* LOWER ROW: TAGS AND ACTIONS (UNDERNEATH) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
            {/* Dynamic Tag/Category section (Placed below) */}
            <div className="flex items-center gap-2 flex-wrap text-slate-400">
              <span className="text-[10px] font-bold uppercase tracking-widest mr-1">Etiqueta Especialidad:</span>
              {canManageTags ? (
                <div className="flex flex-wrap items-center gap-2">
                  {!isAddingCustomTag ? (
                    <>
                      <select
                        value={selectedCat}
                        onChange={async (e) => {
                          const val = e.target.value;
                          if (val === '_custom_') {
                            setIsAddingCustomTag(true);
                          } else {
                            setSelectedCat(val);
                            if (onUpdateCategory) {
                              onUpdateCategory(activeProcess.idProceso, val);
                            }
                          }
                        }}
                        className={`text-xs font-black rounded-xl py-1.5 px-3 outline-none border focus:ring-2 focus:ring-blue-600 transition-colors cursor-pointer ${
                          isDark 
                            ? 'bg-slate-800 border-slate-700 text-slate-200' 
                            : 'bg-slate-100 border-slate-205 text-slate-800'
                        }`}
                      >
                        <option value="Civil">⚖️ Civil</option>
                        <option value="Laboral">💼 Laboral</option>
                        <option value="Penal">🚨 Penal</option>
                        <option value="Administrativo">🏛️ Administrativo</option>
                        <option value="Otro">🏷️ Otro</option>
                        {!['civil', 'laboral', 'penal', 'administrativo', 'otro'].includes(selectedCat.toLowerCase()) && (
                          <option value={selectedCat}>🏷️ {selectedCat}</option>
                        )}
                        <option value="_custom_" className="text-blue-500 font-bold">+ Crear Nueva Etiqueta...</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsAddingCustomTag(true)}
                        className="px-2.5 py-1.5 border border-dashed rounded-lg transition-colors text-[10px] font-bold uppercase text-blue-500 hover:bg-blue-500/5 dark:border-blue-500/30"
                      >
                        + Crear Etiqueta
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={customTagName}
                        onChange={(e) => setCustomTagName(e.target.value)}
                        placeholder="Nombre de etiqueta..."
                        className={`text-xs px-2.5 py-1.5 w-36 rounded-xl border outline-none focus:ring-2 focus:ring-blue-600 ${
                          isDark 
                            ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' 
                            : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                        }`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const trimmed = customTagName.trim();
                            if (trimmed) {
                              setSelectedCat(trimmed);
                              if (onUpdateCategory) {
                                onUpdateCategory(activeProcess.idProceso, trimmed);
                              }
                            }
                            setIsAddingCustomTag(false);
                            setCustomTagName('');
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = customTagName.trim();
                          if (trimmed) {
                            setSelectedCat(trimmed);
                            if (onUpdateCategory) {
                              onUpdateCategory(activeProcess.idProceso, trimmed);
                            }
                          }
                          setIsAddingCustomTag(false);
                          setCustomTagName('');
                        }}
                        className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-xl transition-colors"
                      >
                        Fijar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingCustomTag(false);
                          setCustomTagName('');
                        }}
                        className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 text-slate-500 text-[10px] font-bold rounded-xl"
                      >
                        X
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <span className={`px-3 py-1 text-xs font-bold rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-100 text-slate-750'}`}>
                  🏷️ {selectedCat}
                </span>
              )}
            </div>

            {/* Core Action Triggers: Actualizar Expediente y Resumir con IA (Placed beautifully below) */}
            <div className="flex items-center gap-2 flex-wrap">
              <button 
                onClick={handleReload}
                disabled={isReloading || loading}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-xs transition-all border shadow-sm disabled:opacity-50 ${
                  isDark 
                    ? 'bg-slate-800 border-slate-700 text-slate-250 hover:bg-slate-700 hover:text-white' 
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
                title="Actualizar expediente desde el portal de la Rama Judicial en tiempo real"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isReloading || loading ? 'animate-spin text-blue-500' : 'text-slate-400'}`} />
                {isReloading || loading ? 'Actualizando...' : 'Actualizar Expediente'}
              </button>

              <button 
                onClick={onSummarize}
                disabled={summarizing || actuaciones.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-xs transition-all shadow-md disabled:opacity-50 ${isDark ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-900 text-white hover:bg-blue-600'}`}
              >
                {summarizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Resumir con IA
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto p-8 transition-colors duration-300 ${isDark ? 'bg-slate-950' : 'bg-slate-50/50'}`}>
        <div className="max-w-6xl mx-auto grid lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-10">
            
            {/* 1. INFORMACIÓN DETALLADA (Main) */}
            <section className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Información del Expediente</h2>
                <div className="flex items-center gap-4">
                  {hasToggleVisibilityPerm && (
                    <div className="flex items-center gap-2">
                       <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                         { (activeProcess.isVisibleToMembers ?? true) ? 'Visible para dependientes' : 'Oculto para dependientes' }
                       </span>
                       <button 
                        onClick={handleToggleVisibility}
                        disabled={isTogglingVisibility}
                        className={`relative w-10 h-5 rounded-full transition-all duration-300 ${
                          (activeProcess.isVisibleToMembers ?? true) ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                       >
                         <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform duration-300 shadow-sm ${
                           (activeProcess.isVisibleToMembers ?? true) ? 'translate-x-5' : 'translate-x-0'
                         }`} />
                       </button>
                    </div>
                  )}
                  <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-50 text-slate-400'}`}>ID: {activeProcess.idProceso}</span>
                </div>
              </div>

              <div className={`border rounded-[32px] p-8 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                {/* Baseline Info (Stable) */}
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-4 mb-8 pb-8 border-b border-slate-100 dark:border-slate-800">
                  <div className="col-span-2 flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Datos Base (Verificados)</span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Departamento / Ciudad</label>
                    <p className="text-sm font-bold">{activeProcess.data.departamento || detailInfo?.baselineInfo?.departamento || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Última Actualización (Portal)</label>
                    <p className="text-sm font-bold text-blue-600">{activeProcess.lastUpdate || 'Desconocida'}</p>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block font-sans">Etiqueta de Especialidad</label>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">🏷️ {selectedCat}</p>
                  </div>
                  <div className="col-span-2 space-y-1 mt-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Sujetos Procesales (Resumen)</label>
                    <p className="text-xs font-medium italic text-slate-500">{activeProcess.data.sujetosProcesales || detailInfo?.baselineInfo?.sujetosProcesalesBase || 'Cargando...'}</p>
                  </div>
                </div>

                {detailInfo?.datosBasicos ? (
                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
                    <div className="col-span-2 flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-500">Detalles Avanzados (Scraped)</span>
                    </div>
                    {typeof detailInfo.datosBasicos === 'object' && !Array.isArray(detailInfo.datosBasicos) ? (
                      Object.entries(detailInfo.datosBasicos).map(([key, val]: [string, any], idx: number) => (
                        <div key={idx} className="border-b border-dashed border-slate-100 dark:border-slate-800 pb-3 last:border-0 sm:even:border-l sm:even:pl-6 sm:even:border-b-0 sm:odd:border-b">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">{key}</label>
                          <p className={`text-sm font-semibold leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{val}</p>
                        </div>
                      ))
                    ) : Array.isArray(detailInfo.datosBasicos) ? (
                      <div className="col-span-2 space-y-2">
                        {detailInfo.datosBasicos.map((row: string[], idx: number) => (
                          <div key={idx} className="flex justify-between items-center text-sm p-2 rounded-lg bg-slate-50/50 dark:bg-slate-800/50">
                            <span className="font-bold text-slate-500">{row[0]}</span>
                            <span className="text-right">{row.slice(1).join(': ')}</span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {detailInfo?.sujetosProcesales && (
                      <div className="col-span-2 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-4">Sujetos Procesales</label>
                        <div className="grid sm:grid-cols-2 gap-3">
                          {Array.isArray(detailInfo.sujetosProcesales) ? (
                            detailInfo.sujetosProcesales.map((row: any, idx: number) => {
                              const displayText = Array.isArray(row) ? row.join(' | ') : String(row);
                              return (
                                <div key={idx} className={`text-[11px] p-3 rounded-2xl border flex items-center gap-3 ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-300 font-medium' : 'bg-slate-50 border-slate-100 text-slate-700 font-bold'}`}>
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                                  {displayText}
                                </div>
                              );
                            })
                          ) : (
                            <div className={`col-span-2 text-[11px] p-3 rounded-2xl border flex items-center gap-3 ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-300 font-medium' : 'bg-slate-50 border-slate-100 text-slate-700 font-bold'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                              {String(detailInfo.sujetosProcesales)}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                   <div className="text-center py-8">
                      <p className="text-slate-400 italic text-sm">Información detallada aún no procesada.</p>
                   </div>
                )}
              </div>
            </section>

            {/* 2. ACTUACIONES (Main) */}
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Historial de Actuaciones</h2>
                <span className="text-[10px] font-bold text-slate-400">{actuaciones.length} Registros</span>
              </div>

              {loading && actuaciones.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-300 gap-4">
                  <Loader2 className="w-10 h-10 animate-spin" />
                  <p className="text-sm font-medium">Sincronizando con el Juzgado...</p>
                </div>
              ) : actuaciones.length === 0 ? (
                <div className={`border rounded-3xl p-12 text-center space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto ${isDark ? 'bg-slate-800' : 'bg-slate-50'}`}>
                      <Info className="w-8 h-8 text-slate-300" />
                  </div>
                  <p className="text-slate-500 font-medium italic">No se han encontrado actuaciones registradas para este proceso.</p>
                </div>
              ) : (
                <div className="space-y-4 relative">
                  <div className={`absolute left-6 top-6 bottom-6 w-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
                  {actuaciones.map((act, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`border rounded-3xl p-6 shadow-sm hover:shadow-md transition-all relative z-10 ml-6 group ${isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-100'}`}
                    >
                      <div className="absolute -left-[31px] top-6 w-2.5 h-2.5 bg-white border-2 border-blue-600 rounded-full group-hover:scale-125 transition-transform" />
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2 text-blue-600">
                          <Calendar className="w-4 h-4" />
                          <span className="text-xs font-black uppercase tracking-widest">{act.fechaActuacion}</span>
                        </div>
                        <div className={`px-2 py-0.5 text-[9px] font-bold rounded-md ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-50 text-slate-400'}`}>
                          {act.idRegActuacion}
                        </div>
                      </div>
                      <h3 className={`font-bold mb-2 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{act.actuacion}</h3>
                      <p className={`text-sm leading-relaxed p-4 rounded-xl border italic ${isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-50/50 text-slate-500 border-slate-100/50'}`}>
                        {act.anotacion || 'Sin anotaciones adicionales.'}
                      </p>
                      <div className="mt-4 flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {act.fechaRegistro}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. NOTAS DE LA FIRMA (Main) */}
            <div className={`border rounded-[32px] p-6 shadow-sm space-y-6 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h3 className={`text-xs font-black uppercase tracking-widest border-b pb-4 flex items-center gap-2 ${isDark ? 'text-white border-slate-800' : 'text-slate-900 border-slate-100'}`}>
                <StickyNote className="w-4 h-4 text-blue-600" />
                Notas de la Firma
              </h3>
              
              <div className="space-y-4">
                <textarea 
                  value={localNote}
                  onChange={(e) => setLocalNote(e.target.value)}
                  placeholder="Escribe una nota interna para este proceso..."
                  className={`w-full rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none resize-none min-h-[120px] transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                />
                <button 
                  onClick={handleSaveNote}
                  disabled={isSavingNote || localNote === (activeProcess.privateNote || '')}
                  className="w-full py-3 bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50 shadow-lg shadow-blue-900/20"
                >
                  {isSavingNote ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                  Guardar Nota
                </button>
              </div>
            </div>

            {/* 4. AYUDA / REPORTAR (Main) */}
            <div className={`border rounded-[32px] p-8 text-center space-y-6 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
               <div className="flex flex-col md:flex-row items-center gap-6 text-left">
                 <div className={`w-16 h-16 rounded-3xl shrink-0 flex items-center justify-center ${isDark ? 'bg-slate-800 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                    <AlertCircle className="w-8 h-8" />
                 </div>
                 <div className="flex-1">
                    <h4 className={`text-sm font-black uppercase tracking-widest mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>¿Detectaste algún error?</h4>
                    <p className="text-xs font-medium text-slate-500 leading-relaxed">Repórtalo para una revisión técnica manual. Describe detalladamente qué información consideras que está incorrecta o faltante.</p>
                 </div>
               </div>
               
               {showReportForm ? (
                 <motion.div 
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="space-y-4 max-w-2xl mx-auto"
                 >
                   <textarea
                     value={reportDescription}
                     onChange={(e) => setReportDescription(e.target.value)}
                     placeholder="Describe la inconsistencia detalladamente..."
                     className={`w-full rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none resize-none min-h-[100px] ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                   />
                   <div className="flex gap-3">
                     <button 
                       onClick={() => setShowReportForm(false)}
                       className={`flex-1 py-4 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${isDark ? 'bg-slate-800 text-slate-400 hover:bg-slate-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                     >
                       Cancelar
                     </button>
                     <button 
                       onClick={handleReportError}
                       disabled={isReporting || !reportDescription.trim()}
                       className="flex-1 py-4 bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                     >
                       {isReporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                       Enviar Reporte
                     </button>
                   </div>
                 </motion.div>
               ) : (
                 <button 
                   onClick={() => setShowReportForm(true)}
                   disabled={reportSent}
                   className={`w-full max-w-sm mx-auto py-4 rounded-xl text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-3 ${
                     reportSent 
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-900/20' 
                      : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-900 text-white hover:bg-blue-600 shadow-lg shadow-slate-900/20'
                   }`}
                 >
                   {reportSent ? <CheckCircle2 className="w-4 h-4" /> : null}
                   {reportSent ? 'Gracias, Reporte Enviado' : 'Reportar Inconsistencia Ahora'}
                 </button>
               )}
            </div>
          </div>

          {/* Side Column */}
          <div className="space-y-6">
            {summary && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-blue-600 text-white rounded-[32px] p-6 shadow-2xl shadow-blue-200 relative overflow-hidden"
              >
                <div className="relative z-10 space-y-4">
                    <div className="flex items-center gap-2 text-blue-100 mb-2">
                        <Sparkles className="w-5 h-5" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Resumen Inteligente</span>
                    </div>
                    <p className="text-sm leading-relaxed font-medium">
                        {summary}
                    </p>
                </div>
                <div className="absolute top-[-20%] right-[-20%] w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
