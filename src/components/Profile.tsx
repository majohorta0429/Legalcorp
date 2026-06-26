import React from 'react';
import { motion } from 'motion/react';
import { 
  User, Mail, ShieldCheck, Clock, Settings, LogOut, Loader2, 
  Building, UserPlus, Phone, MapPin, Linkedin, Globe, Briefcase, 
  Save, X, Key, Trash2, Eye, EyeOff, ShieldAlert, Check, Zap, Gift
} from 'lucide-react';
import { 
  updatePassword, 
  reauthenticateWithCredential, 
  EmailAuthProvider, 
  deleteUser 
} from 'firebase/auth';
import { doc, deleteDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { UserProfile } from '../types';

interface ProfileProps {
  userProfile: UserProfile | null;
  onLogout: () => void;
  registerEmployee: (e: React.FormEvent) => void;
  employeeData: any;
  setEmployeeData: (data: any) => void;
  creatingEmployee: boolean;
  canManage: boolean;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  onUpdateProfile: (newFields: Partial<UserProfile>) => Promise<void>;
}

export const Profile: React.FC<ProfileProps> = ({
  userProfile,
  onLogout,
  registerEmployee,
  employeeData,
  setEmployeeData,
  creatingEmployee,
  canManage,
  showPassword,
  setShowPassword,
  onUpdateProfile
}) => {
  const isDark = userProfile?.theme === 'dark';

  const [cargo, setCargo] = React.useState(userProfile?.cargo || '');
  const [celular, setCelular] = React.useState(userProfile?.celular || '');
  const [ciudad, setCiudad] = React.useState(userProfile?.ciudad || '');
  const [linkedin, setLinkedin] = React.useState(userProfile?.linkedin || '');
  const [paginaWeb, setPaginaWeb] = React.useState(userProfile?.paginaWeb || '');
  const [autoUpdateHour, setAutoUpdateHour] = React.useState(userProfile?.autoUpdateHour !== undefined ? String(userProfile.autoUpdateHour) : '5');
  const [saving, setSaving] = React.useState(false);
  const [showAllPlans, setShowAllPlans] = React.useState(false);

  // Estados de activación de códigos
  const [activationCode, setActivationCode] = React.useState('');
  const [redeemingCode, setRedeemingCode] = React.useState(false);
  const [localNotification, setLocalNotification] = React.useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Estados para el Modal de Seguridad
  const [showSecurityModal, setShowSecurityModal] = React.useState(false);
  const [securityTab, setSecurityTab] = React.useState<'password' | 'delete'>('password');
  
  // Estados de formularios de seguridad
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [understandDelete, setUnderstandDelete] = React.useState(false);
  
  // Estados de carga y feedback de seguridad
  const [secLoading, setSecLoading] = React.useState(false);
  const [secSuccess, setSecSuccess] = React.useState(false);
  const [secError, setSecError] = React.useState<string | null>(null);

  // Visibilidad de contraseñas
  const [showCurrentPass, setShowCurrentPass] = React.useState(false);
  const [showNewPass, setShowNewPass] = React.useState(false);
  const [showConfirmPass, setShowConfirmPass] = React.useState(false);

  // Limpiar campos al cambiar de pestaña en el modal
  React.useEffect(() => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setUnderstandDelete(false);
    setSecError(null);
    setSecSuccess(false);
  }, [securityTab, showSecurityModal]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecSuccess(false);

    if (newPassword !== confirmPassword) {
      setSecError('La nueva contraseña y la confirmación no coinciden.');
      return;
    }

    if (newPassword.length < 6) {
      setSecError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSecLoading(true);
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('No hay una sesión activa de usuario.');
      }

      // Reautenticar primero para asegurar que la sesión es fresca
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Actualizar contraseña
      await updatePassword(user, newPassword);

      setSecSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/wrong-password') {
        setSecError('La contraseña actual es incorrecta.');
      } else if (err.code === 'auth/requires-recent-login') {
        setSecError('Por favor, cierra sesión e ingresa nuevamente para realizar este cambio de seguridad.');
      } else {
        setSecError(err.message || 'Error al cambiar la contraseña. Inténtelo de nuevo.');
      }
    } finally {
      setSecLoading(false);
    }
  };

  const handleRedeemCode = async () => {
    if (!activationCode.trim()) return;
    setRedeemingCode(true);
    setLocalNotification(null);
    try {
      const q = query(
        collection(db, 'activation_codes'),
        where('code', '==', activationCode.trim())
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        setLocalNotification({
          message: 'Código de activación inválido o inexistente. Verifica e inténtalo de nuevo.',
          type: 'error'
        });
        setRedeemingCode(false);
        return;
      }

      const codeDoc = snap.docs[0];
      const data = codeDoc.data();

      if (data.used) {
        setLocalNotification({
          message: 'Este código ya ha sido utilizado anteriormente.',
          type: 'error'
        });
        setRedeemingCode(false);
        return;
      }

      const currentUser = auth.currentUser;
      if (!currentUser) {
        setLocalNotification({
          message: 'Inicia sesión para canjear tu código.',
          type: 'error'
        });
        setRedeemingCode(false);
        return;
      }

      // Mark the code as used in activation_codes
      await updateDoc(doc(db, 'activation_codes', codeDoc.id), {
        used: true,
        usedBy: currentUser.uid,
        usedByEmail: currentUser.email || 'desconocido',
        usedAt: new Date().toISOString()
      });

      // Update the user's membership plan
      await onUpdateProfile({
        membership: data.plan
      });

      setLocalNotification({
        message: `¡Felicidades! Has activado con éxito tu Plan ${data.plan.toUpperCase()}.`,
        type: 'success'
      });
      setActivationCode('');
    } catch (err: any) {
      console.error(err);
      setLocalNotification({
        message: `Error al canjear código: ${err.message}`,
        type: 'error'
      });
    } finally {
      setRedeemingCode(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    setSecSuccess(false);

    if (!understandDelete) {
      setSecError('Debe confirmar que comprende las consecuencias antes de continuar.');
      return;
    }

    if (!currentPassword) {
      setSecError('Por favor ingrese su contraseña actual para confirmar la eliminación.');
      return;
    }

    setSecLoading(true);
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('No hay una sesión activa de usuario.');
      }

      // Reautenticar primero
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      const userId = user.uid;
      if (userProfile?.role === 'DEPENDIENTE') {
        // Para colaboradores, en lugar de eliminar el registro (lo cual causaría inconsistencia con Auth),
        // desactivamos su perfil para que solo el dueño de la firma pueda reactivarlo.
        await updateDoc(doc(db, 'users', userId), {
          role: 'D_ELIMINADO',
          firmId: null,
          empresa: null
        });
      } else {
        // Eliminar de Firestore para dueños
        await deleteDoc(doc(db, 'users', userId));

        // Eliminar de Auth
        await deleteUser(user);
      }

      // Cerrar sesión y redireccionar
      onLogout();
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/wrong-password') {
        setSecError('La contraseña actual es incorrecta.');
      } else {
        setSecError(err.message || 'Error al eliminar la cuenta. Inténtelo de nuevo.');
      }
      setSecLoading(false);
    }
  };

  React.useEffect(() => {
    if (userProfile) {
      setCargo(userProfile.cargo || '');
      setCelular(userProfile.celular || '');
      setCiudad(userProfile.ciudad || '');
      setLinkedin(userProfile.linkedin || '');
      setPaginaWeb(userProfile.paginaWeb || '');
      setAutoUpdateHour(userProfile.autoUpdateHour !== undefined ? String(userProfile.autoUpdateHour) : '5');
    }
  }, [userProfile]);

  const handleUpdateSelfProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        cargo: cargo.trim(),
        celular: celular.trim(),
        ciudad: ciudad.trim(),
        linkedin: linkedin.trim(),
        paginaWeb: paginaWeb.trim(),
        autoUpdateHour: Number(autoUpdateHour)
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`flex-1 p-8 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-4xl mx-auto">
        <div className="mb-10 flex items-center justify-between">
          <div className="space-y-1">
            <h1 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Configuración de Perfil</h1>
            <p className="text-slate-500">Administra tu información y los miembros de tu firma</p>
          </div>
          <button 
            onClick={onLogout}
            className={`flex items-center gap-2 px-4 py-2 font-bold text-sm rounded-xl transition-all border ${isDark ? 'text-red-400 bg-red-400/10 border-red-900/30 hover:bg-red-400/20' : 'text-red-500 bg-red-50 border-red-100 hover:bg-red-100'}`}
          >
            <LogOut className="w-4 h-4" /> Cerrar Sesión
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-6">
            <div className={`border rounded-[32px] p-8 text-center shadow-sm relative overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="relative z-10">
                <div className={`w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6 text-white shadow-xl ${userProfile?.role === 'DUENO' ? 'bg-blue-600 shadow-blue-900/40' : 'bg-amber-600 shadow-amber-900/40'}`}>
                  <User className="w-12 h-12" />
                </div>
                <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>{userProfile?.nombre || 'Mi Perfil'}</h3>
                <p className="text-sm text-slate-500 mb-1">{userProfile?.cargo || 'Cargando información...'}</p>
                <p className="text-xs text-slate-400 mb-3 flex items-center justify-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {userProfile?.email || 'email@ejemplo.com'}
                </p>
                
                <div className="mb-6 flex flex-col items-center">
                  <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl border ${
                    (userProfile?.membership || 'free') === 'premium'
                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                      : (userProfile?.membership || 'free') === 'business'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                        : (userProfile?.membership || 'free') === 'total'
                          ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20 ring-1 ring-purple-500/30 font-black'
                          : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20'
                  }`}>
                    {(userProfile?.membership || 'free') === 'free' ? 'PLAN FREE' : `PLAN ${(userProfile?.membership || '').toUpperCase()}`}
                  </span>
                </div>
                
                {userProfile ? (
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${userProfile.role === 'DUENO' ? isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-700' : isDark ? 'bg-amber-900/30 text-amber-400' : 'bg-amber-50 text-amber-700'}`}>
                    {userProfile.role === 'DUENO' ? <ShieldCheck className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {userProfile.role === 'DUENO' ? 'Dueño de Firma' : 'Dependiente'}
                  </div>
                ) : (
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
                    <Loader2 className="w-3 h-3 animate-spin" /> Verificando Rol
                  </div>
                )}
              </div>
            </div>

            <div className={`border rounded-3xl p-6 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} space-y-4`}>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Empresa / Firma</p>
                    <p className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{userProfile?.empresa}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">ID de Firma</p>
                    <p className="text-[10px] font-mono text-slate-500 truncate w-32">{userProfile?.firmId}</p>
                  </div>
                </div>

                {userProfile?.celular && (
                  <div className="flex items-center gap-3 border-t pt-3 border-slate-100 dark:border-slate-800">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Celular</p>
                      <p className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{userProfile.celular}</p>
                    </div>
                  </div>
                )}

                {userProfile?.ciudad && (
                  <div className="flex items-center gap-3 border-t pt-3 border-slate-100 dark:border-slate-800">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Ciudad</p>
                      <p className={`text-xs font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{userProfile.ciudad}</p>
                    </div>
                  </div>
                )}

                {userProfile?.linkedin && (
                  <div className="flex items-center gap-3 border-t pt-3 border-slate-100 dark:border-slate-800">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                      <Linkedin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">LinkedIn</p>
                      <a 
                        href={userProfile.linkedin.startsWith('http') ? userProfile.linkedin : `https://${userProfile.linkedin}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-xs font-bold text-blue-500 hover:underline truncate block"
                      >
                        {userProfile.linkedin}
                      </a>
                    </div>
                  </div>
                )}

                {userProfile?.paginaWeb && (
                  <div className="flex items-center gap-3 border-t pt-3 border-slate-100 dark:border-slate-800">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Página Web de la Firma</p>
                      <a 
                        href={userProfile.paginaWeb.startsWith('http') ? userProfile.paginaWeb : `https://${userProfile.paginaWeb}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-xs font-bold text-blue-500 hover:underline truncate block"
                      >
                        {userProfile.paginaWeb}
                      </a>
                    </div>
                  </div>
                )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {/* PANEL DE MEMBRESÍAS Y PLANES */}
            <div className={`border rounded-[32px] p-8 shadow-md relative overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              {(() => {
                const activeMembership = userProfile?.membership || 'free';
                const planRanks: Record<string, number> = {
                  free: 1,
                  premium: 2,
                  business: 3,
                  total: 4
                };
                const activeRank = planRanks[activeMembership] || 1;

                return (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Zap className="w-5 h-5 text-amber-500 animate-pulse" />
                          <h3 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Membresía y Planes</h3>
                        </div>
                        <p className="text-xs text-slate-500">Administra o simula el cambio de plan de tu despacho</p>
                      </div>
                      <div className={`px-4 py-1.5 rounded-2xl border text-xs font-black uppercase tracking-widest ${
                        activeMembership === 'free' 
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700' 
                          : activeMembership === 'premium'
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                            : activeMembership === 'business'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                              : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
                      }`}>
                        Plan Activo: {activeMembership.toUpperCase()}
                      </div>
                    </div>

                    {/* CANJEAR CÓDIGO DE ACTIVACIÓN */}
                    <div className={`mb-6 p-6 rounded-[24px] border ${isDark ? 'bg-slate-900 bg-linear-to-b from-slate-900 to-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} flex flex-col gap-4`}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="text-xs font-black uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                            <Gift className="w-4 h-4 text-blue-500 animate-bounce" />
                            ¿Tienes un código de activación?
                          </h4>
                          <p className="text-[11px] text-slate-500">Ingresa tu código único de un solo uso para activar tu plan de forma inmediata.</p>
                        </div>
                        <div className="flex gap-2 shrink-0 w-full md:w-auto">
                          <input
                            type="text"
                            value={activationCode}
                            onChange={(e) => setActivationCode(e.target.value.toUpperCase().trim())}
                            placeholder="JUSTI-XXXX-XXXX"
                            className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider rounded-xl border outline-hidden transition-all focus:ring-2 focus:ring-blue-500 md:w-56 flex-1 ${
                              isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-950 placeholder-slate-400'
                            }`}
                          />
                          <button
                            onClick={handleRedeemCode}
                            disabled={redeemingCode || !activationCode}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 shrink-0 hover:scale-[1.02]"
                          >
                            {redeemingCode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Gift className="w-4 h-4" />}
                            <span>Canjear</span>
                          </button>
                        </div>
                      </div>

                      {localNotification && (
                        <div className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                          localNotification.type === 'error'
                            ? 'bg-red-500/10 border-red-500/20 text-red-500'
                            : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                        }`}>
                          <div className={`w-2 h-2 rounded-full ${localNotification.type === 'error' ? 'bg-red-500 animate-ping' : 'bg-emerald-500 animate-pulse'}`} />
                          <span>{localNotification.message}</span>
                        </div>
                      )}
                    </div>

                    <div className={`grid gap-4 ${showAllPlans ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-3'}`}>
                      {/* PLAN FREE */}
                      <div className={`p-5 rounded-[24px] border flex flex-col justify-between transition-all ${
                        activeMembership === 'free'
                          ? 'ring-2 ring-blue-600 bg-blue-50/10 border-blue-200 dark:border-blue-900/40'
                          : 'bg-transparent border-slate-100 dark:border-slate-800'
                      }`}>
                        <div className="space-y-3">
                          <h4 className="text-sm font-black uppercase text-slate-400 tracking-wider">Plan Free</h4>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black">$0</span>
                            <span className="text-[10px] text-slate-400 font-bold">COP / mes</span>
                          </div>
                          <ul className="space-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Máx. 5 procesos.
                            </li>
                            <li className="flex items-center gap-1.5">
                              <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" /> 1 actualización manual diaria por proc.
                            </li>
                            <li className="flex items-center gap-1.5 text-slate-400/90 line-through">
                              <X className="w-3.5 h-3.5 shrink-0" /> No reloads automáticos.
                            </li>
                            <li className="flex items-center gap-1.5 text-slate-400/90 line-through">
                              <X className="w-3.5 h-3.5 shrink-0" /> Sin Calendario de vencimientos.
                            </li>
                          </ul>
                        </div>
                        {activeMembership === 'free' ? (
                          <div className="w-full flex flex-col gap-2 mt-4">
                            <button
                              disabled
                              className="w-full py-2.5 rounded-xl text-xs font-bold transition-all bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default"
                            >
                              Plan Activo
                            </button>
                            <a
                              href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar la cancelación de mi cuenta de *Plan Free* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-center text-[11px] font-semibold text-rose-500 hover:text-rose-600 hover:underline block cursor-pointer"
                            >
                              Cancelar Servicio
                            </a>
                          </div>
                        ) : (
                          <a
                            href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar el cambio de mi cuenta (bajar de categoría) del *Plan ${activeMembership.toUpperCase()}* al *Plan Free* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-bold transition-all mt-4 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-755 active:scale-[0.98]"
                          >
                            Bajar a Free
                          </a>
                        )}
                      </div>

                      {/* PLAN PREMIUM */}
                      <div className={`p-5 rounded-[24px] border flex flex-col justify-between transition-all ${
                        activeMembership === 'premium'
                          ? 'ring-2 ring-blue-600 bg-blue-50/10 border-blue-200 dark:border-blue-900/40'
                          : 'bg-transparent border-slate-100 dark:border-slate-800'
                      }`}>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-black uppercase text-blue-500 tracking-wider">Premium</h4>
                            <span className="text-[8px] bg-blue-500 text-white font-black px-1.5 py-0.5 rounded uppercase">Popular</span>
                          </div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black">$49K</span>
                            <span className="text-[10px] text-slate-400 font-bold">COP / mes</span>
                          </div>
                          <ul className="space-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Máx. 50 procesos.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Sincronización diaria automática.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> 25 actualizaciones manuales diarias.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Acceso Completo a Calendario.
                            </li>
                            <li className="flex items-center gap-1.5 text-slate-400/90 line-through">
                              <X className="w-3.5 h-3.5 shrink-0" /> No panel de administración.
                            </li>
                          </ul>
                        </div>
                        {activeMembership === 'premium' ? (
                          <div className="w-full flex flex-col gap-1.5 mt-4">
                            <button
                              disabled
                              className="w-full py-2.5 rounded-xl text-xs font-black uppercase transition-all bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default"
                            >
                              Plan Activo
                            </button>
                            <a
                              href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar la cancelación de mi *Plan Premium* actual en Justi Alert para pasar al Plan Free. Mi correo de cuenta es: ${userProfile?.email || ''}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-block text-center py-1.5 rounded-xl text-[11px] font-bold text-red-500 hover:text-red-650 border border-dashed border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                            >
                              Cancelar Plan
                            </a>
                          </div>
                        ) : activeRank > 2 ? (
                          <a
                            href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar el cambio de mi cuenta (bajar de categoría) del *Plan ${activeMembership.toUpperCase()}* al *Plan Premium* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-bold transition-all mt-4 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-755 active:scale-[0.98]"
                          >
                            Bajar a Premium
                          </a>
                        ) : (
                          <a
                            href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría adquirir o mejorar mi cuenta al *Plan Premium* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-black uppercase transition-all mt-4 bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/10 active:scale-[0.98]"
                          >
                            Mejorar a Premium
                          </a>
                        )}
                      </div>

                      {/* PLAN BUSINESS */}
                      <div className={`p-5 rounded-[24px] border flex flex-col justify-between transition-all ${
                        activeMembership === 'business'
                          ? 'ring-2 ring-blue-600 bg-blue-50/10 border-blue-200 dark:border-blue-900/40'
                          : 'bg-transparent border-slate-100 dark:border-slate-800'
                      }`}>
                        <div className="space-y-3">
                          <h4 className="text-sm font-black uppercase text-emerald-500 tracking-wider">Business</h4>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black">$120K</span>
                            <span className="text-[10px] text-slate-400 font-bold">COP / mes</span>
                          </div>
                          <ul className="space-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Máx. 150 procesos.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Sincronizaciones ilimitadas.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Actualizaciones manuales ilimitadas.
                            </li>
                            <li className="flex items-center gap-1.5 text-blue-500 font-bold">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Máx. 2 colaboradores.
                            </li>
                            <li className="flex items-center gap-1.5 text-purple-500 font-black">
                              <Check className="w-3.5 h-3.5 shrink-0" /> Panel corporativo completo.
                            </li>
                          </ul>
                        </div>
                        {activeMembership === 'business' ? (
                          <div className="w-full flex flex-col gap-1.5 mt-4">
                            <button
                              disabled
                              className="w-full py-2.5 rounded-xl text-xs font-black uppercase transition-all bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default"
                            >
                              Plan Activo
                            </button>
                            <a
                              href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar la cancelación de mi *Plan Business* actual en Justi Alert para pasar al Plan Free. Mi correo de cuenta es: ${userProfile?.email || ''}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-block text-center py-1.5 rounded-xl text-[11px] font-bold text-red-500 hover:text-red-650 border border-dashed border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                            >
                              Cancelar Plan
                            </a>
                          </div>
                        ) : activeRank > 3 ? (
                          <a
                            href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar el cambio de mi cuenta (bajar de categoría) del *Plan ${activeMembership.toUpperCase()}* al *Plan Business* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-bold transition-all mt-4 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-755 active:scale-[0.98]"
                          >
                            Bajar a Business
                          </a>
                        ) : (
                          <a
                            href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría adquirir o mejorar mi cuenta al *Plan Business* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-black uppercase transition-all mt-4 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/15 active:scale-[0.98]"
                          >
                            Mejorar a Business
                          </a>
                        )}
                      </div>

                      {/* PLAN TOTAL */}
                      {showAllPlans && (
                        <div className={`p-5 rounded-[24px] border flex flex-col justify-between transition-all relative overflow-hidden ${
                          activeMembership === 'total'
                            ? 'ring-2 ring-purple-600 bg-purple-50/10 border-purple-200 dark:border-purple-900/40 shadow-lg shadow-purple-500/5'
                            : 'bg-transparent border-slate-150 dark:border-slate-800'
                        }`}>
                          <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-600 to-indigo-600 text-white text-[7px] font-black px-2 py-0.5 rounded-bl uppercase tracking-widest">
                            Full IA
                          </div>
                          <div className="space-y-3 pt-1">
                            <div className="flex items-center justify-between">
                              <h4 className="text-sm font-black uppercase text-purple-500 tracking-wider">Plan Total</h4>
                              <span className="text-[8px] bg-purple-550 text-white font-black px-1.5 py-0.5 rounded uppercase">Elite Justi</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black">$429K</span>
                              <span className="text-[10px] text-slate-400 font-bold">COP / mes</span>
                            </div>
                            <ul className="space-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              <li className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-extrabold">
                                <Check className="w-3.5 h-3.5 shrink-0" /> Expedientes Ilimitados.
                              </li>
                              <li className="flex items-center gap-1.5 text-blue-500">
                                <Check className="w-3.5 h-3.5 shrink-0" /> Consultas Ilimitadas.
                              </li>
                              <li className="flex items-center gap-1.5 text-blue-500">
                                <Check className="w-3.5 h-3.5 shrink-0" /> Reloads Ilimitados.
                              </li>
                              <li className="flex items-center gap-1.5 text-purple-500 font-bold">
                                <Check className="w-3.5 h-3.5 shrink-0" /> Colaboradores infinitos.
                              </li>
                              <li className="flex items-center gap-1.5 text-indigo-550 dark:text-indigo-400">
                                <Check className="w-3.5 h-3.5 shrink-0" /> Funciones de IA 🤖
                              </li>
                            </ul>
                          </div>
                          {activeMembership === 'total' ? (
                            <div className="w-full flex flex-col gap-1.5 mt-4">
                              <button
                                disabled
                                className="w-full py-2.5 rounded-xl text-xs font-black uppercase transition-all bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-default"
                              >
                                Plan Activo
                              </button>
                              <a
                                href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría solicitar la cancelación de mi *Plan Total* actual en Justi Alert para pasar al Plan Free. Mi correo de cuenta es: ${userProfile?.email || ''}`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-block text-center py-1.5 rounded-xl text-[11px] font-bold text-red-500 hover:text-red-650 border border-dashed border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer"
                              >
                                Cancelar Plan
                              </a>
                            </div>
                          ) : (
                            <a
                              href={`https://wa.me/573212921924?text=${encodeURIComponent(`Hola! Me gustaría adquirir o mejorar mi cuenta al *Plan Total* en Justi Alert. Mi correo es: ${userProfile?.email || ''}`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full inline-block text-center py-2.5 rounded-xl text-xs font-black uppercase transition-all mt-4 bg-purple-650 hover:bg-purple-750 text-white shadow-md shadow-purple-500/15 active:scale-[0.98]"
                            >
                              Mejorar a Total
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}

              {/* TOGGLE EXPAND BUTTON */}
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllPlans(!showAllPlans)}
                  className="px-6 py-2.5 border border-dashed border-blue-500 text-blue-500 hover:bg-blue-500/5 rounded-2xl text-xs font-extrabold uppercase tracking-widest transition-all hover:border-solid hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  {showAllPlans ? 'Colapsar planes' : 'Desplegar todos los planes'}
                </button>
              </div>
            </div>

            <div className={`border rounded-[32px] p-8 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Editar Mis Datos de Contacto</h3>
                    <p className="text-xs text-slate-500">Actualiza tus campos profesionales y de contacto directo</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleUpdateSelfProfile} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" /> Cargo / Función o Título
                    </label>
                    <input 
                      required
                      className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                      placeholder="Ej: Abogado Socio, Dependiente Judicial"
                      value={cargo}
                      onChange={e => setCargo(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" /> Celular de Contacto
                    </label>
                    <input 
                      type="tel"
                      className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                      placeholder="Ej: +57 300 123 4567"
                      value={celular}
                      onChange={e => setCelular(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Ciudad
                    </label>
                    <input 
                      className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                      placeholder="Ej: Bogotá, Medellín, Cali"
                      value={ciudad}
                      onChange={e => setCiudad(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Linkedin className="w-3.5 h-3.5" /> Enlace de LinkedIn
                    </label>
                    <input 
                      type="url"
                      className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                      placeholder="linkedin.com/in/usuario"
                      value={linkedin}
                      onChange={e => setLinkedin(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5" /> Página Web de la Firma
                  </label>
                  <input 
                    type="url"
                    className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                    placeholder="www.tu-firma.com"
                    value={paginaWeb}
                    onChange={e => setPaginaWeb(e.target.value)}
                  />
                </div>

                <div className="space-y-2 border-t pt-4 border-slate-150 dark:border-slate-800">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1">
                    <Clock className="w-3.5 h-3.5 text-blue-500" /> Hora de Sincronización Automática Diaria
                  </label>
                  <div className="grid sm:grid-cols-3 gap-4 items-center">
                    <div className="sm:col-span-1">
                      <select
                        value={autoUpdateHour}
                        onChange={e => setAutoUpdateHour(e.target.value)}
                        className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors font-semibold ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'}`}
                      >
                        {Array.from({ length: 24 }).map((_, h) => {
                          const hourStr = String(h).padStart(2, '0') + ':00';
                          return (
                            <option key={h} value={String(h)}>
                              {hourStr} {h >= 12 ? 'PM' : 'AM'}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-slate-400 leading-relaxed font-bold uppercase tracking-tight">
                        ⚡ El sistema actualizará automáticamente todos los expedientes de la firma ordenados del más reciente al más antiguo a la hora programada.
                      </p>
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={saving}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-emerald-900/20"
                >
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  Guardar Cambios Profesional
                </button>
              </form>
            </div>

            {canManage ? (
              ((userProfile?.membership || 'free') === 'business' || (userProfile?.membership || 'free') === 'total') ? (
                <div className={`border rounded-[32px] p-8 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-8">
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Añadir Miembro a la Firma</h3>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${
                      userProfile?.membership === 'total' 
                        ? (isDark ? 'text-purple-400 bg-purple-900/40' : 'text-purple-600 bg-purple-50')
                        : (isDark ? 'text-emerald-400 bg-emerald-900/30' : 'text-emerald-600 bg-emerald-50')
                    }`}>
                      {userProfile?.membership === 'total' ? 'Plan Total (Colaboradores Infinitos)' : 'Plan Business (Máx 2 Colaboradores)'}
                    </span>
                  </div>

                  <form onSubmit={registerEmployee} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nombre Completo</label>
                        <input 
                          required
                          className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                          placeholder="Juan Valdez"
                          value={employeeData.nombre}
                          onChange={e => setEmployeeData({...employeeData, nombre: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cargo / Función</label>
                        <input 
                          required
                          className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                          placeholder="Dependiente Judicial"
                          value={employeeData.cargo}
                          onChange={e => setEmployeeData({...employeeData, cargo: e.target.value})}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Correo de Acceso</label>
                        <input 
                          required
                          type="email"
                          className={`w-full border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                          placeholder="empleado@tu-firma.com"
                          value={employeeData.email}
                          onChange={e => setEmployeeData({...employeeData, email: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contraseña Temporal</label>
                        <div className="relative">
                          <input 
                            required
                            type={showPassword ? "text" : "password"}
                            className={`w-full border rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none font-mono transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
                            placeholder="••••••••"
                            value={employeeData.password}
                            onChange={e => setEmployeeData({...employeeData, password: e.target.value})}
                          />
                          <button 
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-blue-600 transition-colors"
                          >
                            {showPassword ? <Clock className="w-4 h-4 rotate-180" /> : <Clock className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <button 
                      type="submit"
                      disabled={creatingEmployee}
                      className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-blue-900/20"
                    >
                      {creatingEmployee ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                      Vincular a Firma
                    </button>
                  </form>
                </div>
              ) : (
                <div className={`border rounded-[32px] p-8 text-center space-y-4 shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="w-16 h-16 bg-purple-500/10 rounded-2xl flex items-center justify-center mx-auto text-purple-600">
                    <UserPlus className="w-8 h-8" />
                  </div>
                  <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Gestión y Colaboradores de Firma</h3>
                  <p className="text-sm text-slate-550 max-w-sm mx-auto leading-relaxed">
                    Para vincular dependientes judiciales, delegar expedientes y coordinar su despacho colectivo, por favor actualice al plan <span className="font-extrabold text-blue-650">Business o Plan Total</span> más arriba.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('main-profile-scroll') || window;
                        target.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                    >
                      Ver Planes de Suscripción ⚡
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className={`border rounded-[32px] p-8 text-center space-y-4 ${isDark ? 'bg-amber-900/20 border-amber-900/30' : 'bg-amber-50 border-amber-100'}`}>
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm text-amber-500">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Modo de Consulta</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Estás registrado como <span className="font-bold text-amber-600">Dependiente Judicial</span>. Solo puedes consultar los procesos asignados por el dueño de la firma.
                </p>
              </div>
            )}
            
            <div className={`rounded-[32px] p-8 flex items-center justify-between border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
               <div className="space-y-1">
                 <h4 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Seguridad de la Cuenta</h4>
                 <p className="text-xs text-slate-500">Actualiza tu contraseña periódicamente para mayor protección</p>
               </div>
               <button 
                 onClick={() => setShowSecurityModal(true)}
                 className={`px-5 py-2.5 border rounded-xl text-xs font-bold transition-colors ${isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-white' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-900'}`}
               >
                 Gestionar
               </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL DE SEGURIDAD DE LA CUENTA */}
      {showSecurityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`w-full max-w-lg border rounded-[32px] overflow-hidden shadow-2xl relative ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-blue-500/5' : 'bg-white border-slate-200 text-slate-800 shadow-slate-200'
            }`}
          >
            {/* Header */}
            <div className={`p-6 border-b flex items-center justify-between ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`font-black text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>Seguridad de la Cuenta</h3>
                  <p className="text-[10px] text-slate-400">Verifica tu identidad para realizar cambios</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSecurityModal(false)}
                className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className={`flex border-b text-xs font-bold ${isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/50'}`}>
              <button
                type="button"
                onClick={() => setSecurityTab('password')}
                className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-2 transition-all ${
                  securityTab === 'password'
                    ? 'border-blue-600 text-blue-500'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Key className="w-4 h-4" /> Cambiar Contraseña
              </button>
              <button
                type="button"
                onClick={() => setSecurityTab('delete')}
                className={`flex-1 py-4 flex items-center justify-center gap-2 border-b-2 transition-all ${
                  securityTab === 'delete'
                    ? 'border-red-600 text-red-500'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <Trash2 className="w-4 h-4" /> Eliminar Cuenta
              </button>
            </div>

            {/* Content / forms */}
            <div className="p-6">
              {secError && (
                <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold rounded-2xl flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{secError}</span>
                </div>
              )}

              {secSuccess && (
                <div className="mb-4 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold rounded-2xl flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>¡Contraseña actualizada con éxito! Se ha configurado tu nueva clave de acceso de forma segura.</span>
                </div>
              )}

              {securityTab === 'password' ? (
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  {/* Current Password */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contraseña Actual</label>
                    <div className="relative">
                      <input
                        required
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full border rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${
                          isDark ? 'bg-slate-800/50 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3.5 top-3.5 text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nueva Contraseña</label>
                    <div className="relative">
                      <input
                        required
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className={`w-full border rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${
                          isDark ? 'bg-slate-800/50 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3.5 top-3.5 text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Confirmar Nueva Contraseña</label>
                    <div className="relative">
                      <input
                        required
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repita la nueva contraseña"
                        className={`w-full border rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${
                          isDark ? 'bg-slate-800/50 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-3.5 top-3.5 text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSecurityModal(false)}
                      className={`w-1/3 py-3 border rounded-xl text-xs font-bold transition-all ${
                        isDark ? 'border-slate-800 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={secLoading}
                      className="w-2/3 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/15 disabled:opacity-50"
                    >
                      {secLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Actualizando...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" /> Guardar Nueva Contraseña
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleDeleteAccount} className="space-y-4">
                  {/* Warning Block */}
                  <div className="p-4 rounded-2xl border text-xs leading-relaxed space-y-2 bg-red-500/5 border-red-500/10 text-red-500 font-medium">
                    <div className="flex items-center gap-1.5 font-bold text-red-600">
                      <ShieldAlert className="w-4 h-4" />
                      ADVERTENCIA IRREVERSIBLE
                    </div>
                    <p>
                      Al eliminar tu cuenta perderás de forma definitiva el acceso a la plataforma, tus consultas registradas, historial de procesos y la asociación con la firma <span className="font-bold underline">{userProfile?.empresa}</span>.
                    </p>
                    <p className="text-[10px] opacity-80">
                      No es posible deshacer esta acción una vez confirmada.
                    </p>
                  </div>

                  {/* Clarification Checkbox */}
                  <label className="flex items-start gap-2.5 p-3 rounded-xl cursor-pointer select-none transition-colors hover:bg-red-500/5">
                    <input
                      type="checkbox"
                      checked={understandDelete}
                      onChange={(e) => setUnderstandDelete(e.target.checked)}
                      className="mt-0.5 rounded text-red-600 focus:ring-red-500 h-4 w-4 border-slate-300"
                    />
                    <span className={`text-[11px] font-semibold leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Entiendo las consecuencias y confirmo que deseo eliminar mi perfil de usuario permanentemente.
                    </span>
                  </label>

                  {/* Confirmation Password */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ingrese su contraseña para autorizar</label>
                    <div className="relative">
                      <input
                        required
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className={`w-full border rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-red-600 outline-none transition-colors ${
                          isDark ? 'bg-slate-800/50 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3.5 top-3.5 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSecurityModal(false)}
                      className={`w-1/3 py-3 border rounded-xl text-xs font-bold transition-all ${
                        isDark ? 'border-slate-800 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={secLoading || !understandDelete}
                      className="w-2/3 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-900/20 disabled:text-red-500/50 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-500/10 disabled:opacity-50"
                    >
                      {secLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Procesando Baja...
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-4 h-4" /> Sí, Eliminar Cuenta Definitivamente
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
