import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Key, Users, Gift, RefreshCw, Copy, Trash2, Plus, 
  Search, Award, Clock, ShieldCheck, Mail, Building, Briefcase, Zap, Check, AlertTriangle, Loader2
} from 'lucide-react';
import { collection, doc, getDocs, addDoc, deleteDoc, updateDoc, query, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { UserProfile, ActivationCode } from '../types';
import firebaseConfig from '../../firebase-applet-config.json';

interface SuperAdminPanelProps {
  userProfile: UserProfile | null;
  isDark: boolean;
}

export const SuperAdminPanel: React.FC<SuperAdminPanelProps> = ({ userProfile, isDark }) => {
  const isAdmin = userProfile?.email === 'otorresmacias0609@gmail.com' || userProfile?.email === 'terecomiendaoscar@gmail.com';

  const [activeTab, setActiveTab] = React.useState<'codes' | 'users'>('codes');
  const [loadingCodes, setLoadingCodes] = React.useState(false);
  const [loadingUsers, setLoadingUsers] = React.useState(false);

  // Lists from DB
  const [codes, setCodes] = React.useState<ActivationCode[]>([]);
  const [users, setUsers] = React.useState<UserProfile[]>([]);

  // Filtering / Search
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterCodeStatus, setFilterCodeStatus] = React.useState<'all' | 'unused' | 'used'>('all');

  // Creation State
  const [targetPlan, setTargetPlan] = React.useState<'premium' | 'business' | 'total'>('premium');
  const [generating, setGenerating] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Status Actions
  const [actionLoading, setActionLoading] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchCodes = async () => {
    if (!isAdmin) return;
    setLoadingCodes(true);

    const currentUser = auth.currentUser;
    const dbName = firebaseConfig.firestoreDatabaseId || "(default)";
    const path = "activation_codes";
    console.log("[DIAGNOSTIC] fetchCodes() starting:", {
      user: currentUser ? {
        uid: currentUser.uid,
        email: currentUser.email,
        emailVerified: currentUser.emailVerified,
        isAnonymous: currentUser.isAnonymous
      } : "No authenticated user",
      firestoreDatabaseId: dbName,
      queriedPath: path,
      operation: "getDocs (list)"
    });

    try {
      const q = query(collection(db, 'activation_codes'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const list: ActivationCode[] = [];
      snap.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as ActivationCode);
      });
      setCodes(list);
    } catch (err: any) {
      console.error("[DIAGNOSTIC] fetchCodes() - Firestore Error Captured:", {
        code: err.code || err.name || "N/A",
        message: err.message,
        operation: "getDocs (list)",
        queriedPath: path,
        stack: err.stack
      });
      showFeedback(`Error al cargar códigos: ${err.message}`, 'error');
    } finally {
      setLoadingCodes(false);
    }
  };

  const fetchUsers = async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);

    const currentUser = auth.currentUser;
    const dbName = firebaseConfig.firestoreDatabaseId || "(default)";
    const path = "users";
    console.log("[DIAGNOSTIC] fetchUsers() starting:", {
      user: currentUser ? {
        uid: currentUser.uid,
        email: currentUser.email,
        emailVerified: currentUser.emailVerified,
        isAnonymous: currentUser.isAnonymous
      } : "No authenticated user",
      firestoreDatabaseId: dbName,
      queriedPath: path,
      operation: "getDocs (list)"
    });

    try {
      const snap = await getDocs(collection(db, 'users'));
      const list: UserProfile[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        list.push({ id: doc.id, ...data } as any);
      });
      // Sort users: current admin or Owners first
      list.sort((a,b) => {
        const isAAdmin = a.email === 'otorresmacias0609@gmail.com' || a.email === 'terecomiendaoscar@gmail.com';
        const isBAdmin = b.email === 'otorresmacias0609@gmail.com' || b.email === 'terecomiendaoscar@gmail.com';
        if (isAAdmin && !isBAdmin) return -1;
        if (isBAdmin && !isAAdmin) return 1;
        return (a.nombre || '').localeCompare(b.nombre || '');
      });
      setUsers(list);
    } catch (err: any) {
      console.error("[DIAGNOSTIC] fetchUsers() - Firestore Error Captured:", {
        code: err.code || err.name || "N/A",
        message: err.message,
        operation: "getDocs (list)",
        queriedPath: path,
        stack: err.stack
      });
      showFeedback(`Error al cargar usuarios: ${err.message}`, 'error');
    } finally {
      setLoadingUsers(false);
    }
  };

  React.useEffect(() => {
    if (isAdmin) {
      fetchCodes();
      fetchUsers();
    }
  }, [isAdmin]);

  const showFeedback = (message: string, type: 'success' | 'error') => {
    setFeedback({ message, type });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleGenerateCode = async () => {
    if (!isAdmin) return;
    setGenerating(true);

    const currentUser = auth.currentUser;
    const dbName = firebaseConfig.firestoreDatabaseId || "(default)";
    const path = "activation_codes";
    console.log("[DIAGNOSTIC] handleGenerateCode() starting:", {
      user: currentUser ? {
        uid: currentUser.uid,
        email: currentUser.email,
        emailVerified: currentUser.emailVerified,
        isAnonymous: currentUser.isAnonymous
      } : "No authenticated user",
      firestoreDatabaseId: dbName,
      queriedPath: path,
      operation: "addDoc (create)"
    });

    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const rand = (len: number) => {
        let result = '';
        for (let i = 0; i < len; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };
      const prefix = targetPlan === 'premium' ? 'PREM' : targetPlan === 'business' ? 'BUSI' : 'TOTA';
      const generatedCode = `JUSTI-${prefix}-${rand(4)}-${rand(4)}`;

      const newCode: ActivationCode = {
        code: generatedCode,
        plan: targetPlan,
        used: false,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'activation_codes'), newCode);
      showFeedback(`Código generado con éxito: ${generatedCode}`, 'success');
      fetchCodes();
    } catch (err: any) {
      console.error("[DIAGNOSTIC] handleGenerateCode() - Firestore Error Captured:", {
        code: err.code || err.name || "N/A",
        message: err.message,
        operation: "addDoc (create)",
        queriedPath: path,
        stack: err.stack
      });
      showFeedback(`Error al generar código: ${err.message}`, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteCode = async (id: string) => {
    if (!isAdmin) return;
    if (!window.confirm('¿Está seguro de eliminar este código? Una vez eliminado no podrá ser reactivado.')) return;
    setActionLoading(id);
    try {
      await deleteDoc(doc(db, 'activation_codes', id));
      showFeedback('Código de activación eliminado permanentemente.', 'success');
      fetchCodes();
    } catch (err: any) {
      console.error(err);
      showFeedback(`Error al eliminar código: ${err.message}`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUserPlanUpdate = async (userId: string, newPlan: 'free' | 'premium' | 'business' | 'total') => {
    if (!isAdmin) return;
    setActionLoading(userId);
    try {
      await updateDoc(doc(db, 'users', userId), {
        membership: newPlan
      });
      showFeedback('Plan del usuario actualizado directamente con éxito.', 'success');
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      showFeedback(`Error al actualizar plan de usuario: ${err.message}`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopy = (codeText: string, id: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  // Filter computations
  const filteredCodes = codes.filter(c => {
    if (filterCodeStatus === 'unused' && c.used) return false;
    if (filterCodeStatus === 'used' && !c.used) return false;
    if (searchQuery) {
      const queryClean = searchQuery.toLowerCase();
      return (
        c.code.toLowerCase().includes(queryClean) ||
        (c.usedByEmail && c.usedByEmail.toLowerCase().includes(queryClean))
      );
    }
    return true;
  });

  const filteredUsers = users.filter(u => {
    if (searchQuery) {
      const queryClean = searchQuery.toLowerCase();
      return (
        (u.nombre || '').toLowerCase().includes(queryClean) ||
        (u.email || '').toLowerCase().includes(queryClean) ||
        (u.empresa || '').toLowerCase().includes(queryClean)
      );
    }
    return true;
  });

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className={`max-w-md w-full p-8 rounded-3xl border text-center space-y-4 ${isDark ? 'bg-slate-900 border-slate-850' : 'bg-white border-slate-200'}`}>
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto text-red-500">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black tracking-tight">Acceso Denegado</h2>
          <p className="text-xs text-slate-500">
            Este es un panel de súper-administración estrictamente reservado para el administrador oficial. Si consideras que se trata de un error, solicita soporte.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 relative">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-blue-500 font-sans">Súper Administración</span>
          <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Panel de Control
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Genera códigos de activación únicos, seguros y gestiona todas las membresías del sistema.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => { fetchCodes(); fetchUsers(); }}
            className={`p-2 rounded-xl border flex items-center gap-2 hover:scale-[1.02] cursor-pointer transition-all ${
              isDark ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${(loadingCodes || loadingUsers) ? 'animate-spin' : ''}`} />
            <span className="text-xs font-bold">Sincronizar</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`fixed bottom-24 right-8 z-[9995] max-w-sm w-full p-4 rounded-2xl border shadow-2xl flex items-center gap-3 transition-all ${
          feedback.type === 'error'
            ? 'bg-red-500 border-red-600 text-white'
            : 'bg-emerald-600 border-emerald-700 text-white'
        }`}>
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            {feedback.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold leading-tight">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* TABS SELECTION */}
      <div className="flex gap-2 mb-6 border-b border-slate-200 dark:border-slate-800 pb-px">
        <button
          onClick={() => { setActiveTab('codes'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-black uppercase tracking-widest border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'codes'
              ? 'border-blue-600 text-blue-500'
              : 'border-transparent text-slate-400 hover:text-slate-500'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>Códigos de Activación</span>
        </button>
        <button
          onClick={() => { setActiveTab('users'); setSearchQuery(''); }}
          className={`px-4 py-2.5 text-xs font-black uppercase tracking-widest border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'border-blue-600 text-blue-500'
              : 'border-transparent text-slate-400 hover:text-slate-500'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Cuentas Registradas</span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'codes' ? (
          <motion.div
            key="codes-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* GENERATE SECTION */}
            <div className={`p-6 rounded-3xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h2 className="text-sm font-black uppercase tracking-wider text-blue-500 mb-4 flex items-center gap-2">
                <Key className="w-4 h-4" />
                Generación de Números de Activación
              </h2>

              <div className="flex flex-col md:flex-row gap-4 items-end">
                <div className="space-y-2 flex-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Seleccionar Plan de Activación</label>
                  <select
                    value={targetPlan}
                    onChange={(e) => setTargetPlan(e.target.value as any)}
                    className={`w-full p-3 text-xs font-bold uppercase tracking-wider rounded-xl border outline-hidden ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-950'
                    }`}
                  >
                    <option value="premium">Plan Premium</option>
                    <option value="business">Plan Business</option>
                    <option value="total">Plan Total</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateCode}
                  disabled={generating}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 cursor-pointer selection:scale-[1.02] shrink-0 disabled:opacity-50 hover:scale-[1.02] duration-250"
                >
                  {generating ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Generar Código Único</span>
                </button>
              </div>
            </div>

            {/* CODES LIST */}
            <div className={`rounded-3xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              {/* FILTERS HEADER */}
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                <div className="relative w-full md:max-w-xs">
                  <input
                    type="text"
                    placeholder="Buscar por código u oficial..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full rounded-lg py-1.5 pl-9 pr-4 text-xs font-bold ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-400" />
                </div>

                <div className="flex gap-1.5 shrink-0">
                  {(['all', 'unused', 'used'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterCodeStatus(status)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border transition-all ${
                        filterCodeStatus === status
                          ? 'bg-blue-600 text-white border-blue-600'
                          : isDark
                            ? 'bg-slate-800 border-slate-750 text-slate-400 hover:bg-slate-700'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {status === 'all' ? 'Todos' : status === 'unused' ? 'Activos/Disponibles' : 'Canjeados'}
                    </button>
                  ))}
                </div>
              </div>

              {/* LIST DISPLAY */}
              <div className="overflow-x-auto">
                {loadingCodes ? (
                  <div className="p-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
                    <p className="text-xs text-slate-500 mt-2">Cargando códigos de base de datos...</p>
                  </div>
                ) : filteredCodes.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 italic text-xs">
                    No se encontraron códigos de activación con los filtros vigentes.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-widest font-bold text-slate-400 bg-slate-50/20 dark:bg-slate-900/20`}>
                        <th className="p-4">Código Generado</th>
                        <th className="p-4">Plan Destinado</th>
                        <th className="p-4">Estado</th>
                        <th className="p-4">Canjeador / Beneficiario</th>
                        <th className="p-4">Creado el</th>
                        <th className="p-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                      {filteredCodes.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold uppercase text-blue-600 dark:text-blue-400 bg-blue-500/5 px-2.5 py-1 rounded-md border border-blue-500/10">
                                {item.code}
                              </span>
                              <button
                                onClick={() => handleCopy(item.code, item.id || '')}
                                className={`p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 ${copiedId === item.id ? 'text-emerald-500' : 'text-slate-400'}`}
                                title="Copiar código"
                              >
                                {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                              item.plan === 'premium'
                                ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                : item.plan === 'business'
                                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                  : 'bg-purple-500/10 text-purple-600 border-purple-500/20'
                            }`}>
                              {item.plan}
                            </span>
                          </td>
                          <td className="p-4">
                            {item.used ? (
                              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                Canjeado
                              </span>
                            ) : (
                              <span className="text-[10px] font-black text-emerald-500 flex items-center gap-1 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Disponible
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            {item.used ? (
                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-slate-300 flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-slate-400" />
                                  <span>{item.usedByEmail}</span>
                                </p>
                                {item.usedAt && (
                                  <p className="text-[9px] text-slate-500 flex items-center gap-1 font-mono">
                                    <Clock className="w-2.5 h-2.5" />
                                    <span>{new Date(item.usedAt).toLocaleDateString('es-CO')}</span>
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 font-medium">-</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className="text-xs text-slate-400 font-medium">
                              {new Date(item.createdAt).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              disabled={actionLoading === item.id}
                              onClick={() => handleDeleteCode(item.id || '')}
                              className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              title="Eliminar código"
                            >
                              {actionLoading === item.id ? (
                                <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="users-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* USERS LIST CARD */}
            <div className={`rounded-3xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              {/* FILTERS */}
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                <div className="relative w-full md:max-w-md">
                  <input
                    type="text"
                    placeholder="Filtrar por nombre, correo electrónico o despacho..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full rounded-lg py-2 pl-9 pr-4 text-xs font-bold ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                </div>

                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Total Registrados: {users.length}
                </div>
              </div>

              {/* LIST DISPLAY */}
              <div className="overflow-x-auto">
                {loadingUsers ? (
                  <div className="p-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
                    <p className="text-xs text-slate-500 mt-2">Cargando base de datos de usuarios...</p>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 italic text-xs">
                    No se encontraron usuarios coincidentes.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-widest font-bold text-slate-400 bg-slate-50/20 dark:bg-slate-900/20">
                        <th className="p-4">Sujeto / Ejecutivo</th>
                        <th className="p-4">Empresa / Firma</th>
                        <th className="p-4">Cargo o Rol</th>
                        <th className="p-4">Plan Activo</th>
                        <th className="p-4">Membresía Directa (ADMIN)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                      {filteredUsers.map((item: any) => (
                        <tr key={item.id} className="hover:bg-slate-50/20 dark:hover:bg-slate-900/10">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0 bg-blue-600`}>
                                {(item.nombre || 'U').charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-black truncate">{item.nombre}</p>
                                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                                  <Mail className="w-3 h-3" />
                                  <span>{item.email}</span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <p className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                              <Building className="w-3.5 h-3.5" />
                              <span>{item.empresa || 'Empresa'}</span>
                            </p>
                          </td>
                          <td className="p-4">
                            <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5" />
                              <span>{item.cargo} ({item.role})</span>
                            </span>
                          </td>
                          <td className="p-4">
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                              (item.membership || 'free') === 'free'
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200'
                                : (item.membership || 'free') === 'premium'
                                  ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                  : (item.membership || 'free') === 'business'
                                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                    : 'bg-purple-500/10 text-purple-600 border-purple-500/20'
                            }`}>
                              {(item.membership || 'free').toUpperCase()}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <select
                                disabled={actionLoading === item.id || item.email === 'otorresmacias0609@gmail.com' || item.email === 'terecomiendaoscar@gmail.com'}
                                value={item.membership || 'free'}
                                onChange={(e) => handleUserPlanUpdate(item.id, e.target.value as any)}
                                className={`px-2 py-1.5 text-[10px] font-bold uppercase rounded-lg border outline-hidden transition-all ${
                                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                }`}
                              >
                                <option value="free">Free</option>
                                <option value="premium">Premium</option>
                                <option value="business">Business</option>
                                <option value="total">Total</option>
                              </select>
                              {actionLoading === item.id && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
