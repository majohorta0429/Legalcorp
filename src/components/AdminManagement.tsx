import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  UserPlus, 
  Mail, 
  Trash2, 
  Search, 
  Clock, 
  ShieldAlert, 
  ShieldCheck, 
  Briefcase, 
  Save, 
  Lock, 
  Eye, 
  EyeOff, 
  Loader2, 
  CheckCircle2, 
  XOctagon, 
  FileText, 
  ChevronRight, 
  User, 
  Settings, 
  Activity 
} from 'lucide-react';
import { UserProfile, WatchlistItem } from '../types';
import { db } from '../lib/firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc,
  getDocs,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { createUserWithEmailAndPassword, getAuth, signOut } from 'firebase/auth';

interface AdminManagementProps {
  userProfile: UserProfile | null;
  watchlist: WatchlistItem[];
  isDark?: boolean;
}

export const AdminManagement: React.FC<AdminManagementProps> = ({
  userProfile,
  watchlist,
  isDark = false
}) => {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  
  // Tab states
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Selection / Editing state
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  
  // Details form state (for editing)
  const [editNombre, setEditNombre] = useState('');
  const [editCargo, setEditCargo] = useState('');
  const [editPermissions, setEditPermissions] = useState({
    canCreateManual: true,
    canDeleteProcesses: false,
    canEditNotes: true,
    canToggleVisibility: true,
    canCreateTags: true
  });
  const [savingDetails, setSavingDetails] = useState(false);
  const [processAccessFilter, setProcessAccessFilter] = useState('');

  // Creation form state
  const [newNombre, setNewNombre] = useState('');
  const [newCargo, setNewCargo] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [creatingEmployee, setCreatingEmployee] = useState(false);
  
  // State for linking teammate who already created an account
  const [existingUserToLink, setExistingUserToLink] = useState<any | null>(null);
  
  // Custom delete confirmation modal state
  const [employeeToDelete, setEmployeeToDelete] = useState<{ uid: string, name: string } | null>(null);
  
  // Feedback states
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Clear messages after delay
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  useEffect(() => {
    if (errorMsg) {
      const timer = setTimeout(() => setErrorMsg(null), 5050);
      return () => clearTimeout(timer);
    }
  }, [errorMsg]);

  // Fetch employees of the same firm
  useEffect(() => {
    if (!userProfile?.firmId) return;
    
    setLoadingEmployees(true);
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('firmId', '==', userProfile.firmId));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(docSnap => ({
        uid: docSnap.id,
        ...docSnap.data()
      })) as any[];
      
      // Sort: DUENO first, then by name
      list.sort((a, b) => {
        if (a.role === 'DUENO' && b.role !== 'DUENO') return -1;
        if (a.role !== 'DUENO' && b.role === 'DUENO') return 1;
        return a.nombre.localeCompare(b.nombre);
      });
      
      setEmployees(list);
      setLoadingEmployees(false);
    }, (err) => {
      console.error("Error fetching employees:", err);
      setLoadingEmployees(false);
    });
    
    return unsubscribe;
  }, [userProfile?.firmId]);

  // Fill editing inputs when employee selected
  useEffect(() => {
    if (selectedEmployee) {
      setEditNombre(selectedEmployee.nombre || '');
      setEditCargo(selectedEmployee.cargo || '');
      setEditPermissions({
        canCreateManual: selectedEmployee.permissions?.canCreateManual !== false,
        canDeleteProcesses: selectedEmployee.permissions?.canDeleteProcesses === true,
        canEditNotes: selectedEmployee.permissions?.canEditNotes !== false,
        canToggleVisibility: selectedEmployee.permissions?.canToggleVisibility !== false,
        canCreateTags: selectedEmployee.permissions?.canCreateTags !== false
      });
    } else {
      setEditNombre('');
      setEditCargo('');
      setEditPermissions({
        canCreateManual: true,
        canDeleteProcesses: false,
        canEditNotes: true,
        canToggleVisibility: true,
        canCreateTags: true
      });
    }
  }, [selectedEmployee]);

  // Handle employee registration using temp Firebase App
  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.firmId) return;
    
    // Check Plan Business collaborator limit (max 2)
    const currentMembership = userProfile?.membership || 'free';
    if (currentMembership === 'business') {
      const dependentsCount = employees.filter(emp => emp.role === 'DEPENDIENTE').length;
      if (dependentsCount >= 2) {
        setErrorMsg('Límite de Colaboradores de Plan Business: En el Plan Business solo puedes tener hasta 2 colaboradores. Actualiza al Plan Total para colaboradores infinitos.');
        return;
      }
    }
    
    // Validations
    if (!newNombre.trim() || !newCargo.trim() || !newEmail.trim() || !newPassword.trim()) {
      setErrorMsg('Por favor completa todos los campos.');
      return;
    }
    
    if (newPassword.length < 6) {
      setErrorMsg('La contraseña temporal debe tener al menos 6 caracteres.');
      return;
    }

    setCreatingEmployee(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setExistingUserToLink(null);

    try {
      const { initializeApp, deleteApp } = await import('firebase/app');
      const firebaseConfig = (await import('../../firebase-applet-config.json')).default;
      
      // Secondary/temp Auth instance to register without logging out the administrator
      const tempApp = initializeApp(firebaseConfig, 'tempAppAdmin');
      const tempAuth = getAuth(tempApp);
      
      const cred = await createUserWithEmailAndPassword(tempAuth, newEmail.trim(), newPassword.trim());
      
      const newProfile: UserProfile = {
        nombre: newNombre.trim(),
        cargo: newCargo.trim(),
        email: newEmail.trim().toLowerCase(),
        role: 'DEPENDIENTE',
        firmId: userProfile.firmId,
        empresa: userProfile.empresa,
        theme: 'light',
        loginHistory: [],
        needsOnboarding: true,
        permissions: {
          canCreateManual: true,
          canDeleteProcesses: false,
          canEditNotes: true,
          canToggleVisibility: true,
          canCreateTags: true
        }
      };
      
      await setDoc(doc(db, 'users', cred.user.uid), newProfile);
      
      if (userProfile?.firmId) {
        await addDoc(collection(db, 'firms', userProfile.firmId, 'notifications'), {
          message: `Se creó un nuevo colaborador: ${newProfile.nombre} (${newProfile.cargo})`,
          type: 'collaborator_created',
          createdAt: serverTimestamp(),
          readBy: [],
          refId: cred.user.uid
        });
      }
      
      await signOut(tempAuth);
      await deleteApp(tempApp);
      
      // Clear values
      setNewNombre('');
      setNewCargo('');
      setNewEmail('');
      setNewPassword('');
      
      setSuccessMsg(`¡El dependiente judicial ${newProfile.nombre} ha sido creado con éxito!`);
      setActiveTab('list');
    } catch (err: any) {
      console.error(err);
      const isEmailInUse = err.code === 'auth/email-already-in-use' || 
                           (err.message && err.message.includes('auth/email-already-in-use')) ||
                           (err.message && err.message.includes('email-already-in-use'));
      
      if (isEmailInUse) {
        setErrorMsg('El correo ya está registrado en el sistema. Buscando su perfil...');
        try {
          const qEmail = query(collection(db, 'users'), where('email', '==', newEmail.trim().toLowerCase()));
          const snap = await getDocs(qEmail);
          if (!snap.empty) {
            const foundDoc = snap.docs[0];
            const foundUser = {
              uid: foundDoc.id,
              ...foundDoc.data()
            } as any;
            
            setExistingUserToLink(foundUser);
            if (foundUser.role === 'D_ELIMINADO') {
              setErrorMsg(`El correo '${newEmail.trim()}' pertenece a un colaborador retirado o desactivado (${foundUser.nombre}). ¿Deseas REACTIVARLO para volver a habilitarle el acceso a tu firma como Dependiente Judicial?`);
            } else if (foundUser.firmId === userProfile.firmId) {
              setErrorMsg(`El correo '${newEmail.trim()}' ya pertenece a un colaborador activo de tu firma (${foundUser.nombre}) con cargo ${foundUser.cargo}.`);
              setExistingUserToLink(null);
            } else {
              setErrorMsg(`El correo '${newEmail.trim()}' ya pertenece a un usuario registrado (${foundUser.nombre}). ¿Deseas vincularlo a tu firma como Dependiente Judicial?`);
            }
          } else {
            // El usuario existe en Auth pero no tiene profile en firestore.
            // Permitimos al dueño autorizarlo de forma segura creando un registro en pending_activations.
            const synthUser = {
              uid: 'PENDING_ACTIVATION',
              email: newEmail.trim().toLowerCase(),
              nombre: newNombre.trim() || 'Nuevo Colaborador',
              cargo: newCargo.trim() || 'Dependiente',
            };
            setExistingUserToLink(synthUser);
            setErrorMsg(`El correo '${newEmail.trim()}' ya está registrado en el sistema de autenticación pero no tiene un perfil activo. ¿Deseas autorizar la creación automática de su perfil al iniciar sesión en tu firma?`);
          }
        } catch (searchErr: any) {
          setErrorMsg(`Error al validar perfil de usuario existente: ${searchErr.message}`);
        }
      } else {
        setErrorMsg(`Error al registrar el dependiente: ${err.message}`);
      }
    } finally {
      setCreatingEmployee(false);
    }
  };

  // Link an existing user profile directly to this firm in Firestore
  const handleLinkExistingUser = async () => {
    if (!existingUserToLink || !userProfile?.firmId) return;
    
    // Check Plan Business collaborator limit (max 2)
    const currentMembership = userProfile?.membership || 'free';
    if (currentMembership === 'business') {
      const dependentsCount = employees.filter(emp => emp.role === 'DEPENDIENTE').length;
      if (dependentsCount >= 2) {
        setErrorMsg('Límite de Colaboradores de Plan Business: En el Plan Business solo puedes tener hasta 2 colaboradores. Actualiza al Plan Total para colaboradores infinitos.');
        return;
      }
    }

    setCreatingEmployee(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (existingUserToLink.uid === 'PENDING_ACTIVATION') {
        const emailKey = existingUserToLink.email.toLowerCase();
        await setDoc(doc(db, 'pending_activations', emailKey), {
          nombre: existingUserToLink.nombre,
          cargo: existingUserToLink.cargo,
          firmId: userProfile.firmId,
          empresa: userProfile.empresa,
          email: emailKey,
          createdAt: serverTimestamp()
        });
        
        setSuccessMsg(`¡Acceso autorizado! Se ha creado una pre-activación para '${existingUserToLink.email}'. El colaborador ya puede iniciar sesión en la plataforma y su perfil se creará de forma automática.`);
      } else {
        const docRef = doc(db, 'users', existingUserToLink.uid);
        const updatedProfile = {
          ...existingUserToLink,
          role: 'DEPENDIENTE',
          firmId: userProfile.firmId,
          empresa: userProfile.empresa,
          needsOnboarding: true, // Let them update details too
          permissions: {
            canCreateManual: true,
            canDeleteProcesses: false,
            canEditNotes: true,
            canToggleVisibility: true,
            canCreateTags: true
          }
        };
        
        // Remove local 'uid' key so it isn't stored inside document fields
        delete updatedProfile.uid;

        await setDoc(docRef, updatedProfile);
        setSuccessMsg(`¡El dependiente ${existingUserToLink.nombre} ha sido reactivado y vinculado con éxito a tu firma!`);
      }
      setExistingUserToLink(null);
      setNewNombre('');
      setNewCargo('');
      setNewEmail('');
      setNewPassword('');
      setActiveTab('list');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Error al vincular el colaborador existente: ${err.message}`);
    } finally {
      setCreatingEmployee(false);
    }
  };

  // Delete/un-link collaborator from the firm database (opens custom modal)
  const handleDeleteEmployee = (uidToDelete: string, name: string) => {
    if (uidToDelete === userProfile?.uid) {
      setErrorMsg("No puedes eliminarte a ti mismo de la firma.");
      return;
    }
    setEmployeeToDelete({ uid: uidToDelete, name });
  };

  // Confirm and execute delete action on DB
  const confirmDeleteEmployee = async () => {
    if (!employeeToDelete) return;
    const { uid, name } = employeeToDelete;
    
    setErrorMsg(null);
    setSuccessMsg(null);
    setEmployeeToDelete(null);

    try {
      await setDoc(doc(db, 'users', uid), {
        role: 'D_ELIMINADO',
        firmId: null,
        empresa: null
      }, { merge: true });
      setSuccessMsg(`El colaborador ${name} ha sido retirado de la firma.`);
      if (selectedEmployee?.uid === uid) {
        setSelectedEmployee(null);
      }
    } catch (err: any) {
      setErrorMsg(`Error al eliminar colaborador: ${err.message}`);
    }
  };

  // Modify employee profile (name, cargo) & permissions
  const handleSaveEmployeeDetails = async () => {
    if (!selectedEmployee?.uid) return;
    
    setSavingDetails(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    
    try {
      const docRef = doc(db, 'users', selectedEmployee.uid);
      const updateData = {
        nombre: editNombre.trim(),
        cargo: editCargo.trim(),
        permissions: editPermissions
      };
      
      await setDoc(docRef, updateData, { merge: true });
      
      setSuccessMsg(`Perfil de ${editNombre} actualizado correctamente.`);
      
      // Update local detailed view
      setSelectedEmployee((prev: any) => ({
        ...prev,
        ...updateData
      }));
    } catch (err: any) {
      setErrorMsg(`Error al guardar cambios del colaborador: ${err.message}`);
    } finally {
      setSavingDetails(false);
    }
  };

  // Toggle specific access on watchlist items
  const handleToggleWatchlistAccess = async (itemId: string | number, hasAccessNow: boolean) => {
    if (!selectedEmployee?.uid) return;
    
    try {
      const docRef = doc(db, 'firms', userProfile!.firmId, 'watchlist', itemId.toString());
      const selectedItem = watchlist.find(w => w.idProceso.toString() === itemId.toString());
      if (!selectedItem) return;
      
      const currentAllowed = selectedItem.allowedUsers || [];
      const updatedAllowed = hasAccessNow
        ? currentAllowed.filter((uid: string) => uid !== selectedEmployee.uid) // Revoke
        : [...currentAllowed.filter((uid: string) => uid !== selectedEmployee.uid), selectedEmployee.uid]; // Grant
        
      await setDoc(docRef, { allowedUsers: updatedAllowed }, { merge: true });
      
      // Si se le está otorgando acceso (antes no tenía) y el colaborador tiene email, enviar notificación
      if (!hasAccessNow && selectedEmployee.email) {
        const emailSubject = `Nuevo expediente asignado: ${selectedItem.radicacion}`;
        const mailBodyHtml = `
          <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
            <h2 style="color: #2563eb; font-size: 18px; font-weight: bold; margin-bottom: 16px;">Hola, ${selectedEmployee.nombre || 'Colaborador'}</h2>
            <p>El administrador de la firma te ha asignado y compartido un nuevo expediente en <strong>Legalicorp</strong>.</p>
            
            <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 20px 0;">
              <p style="margin: 0 0 8px 0;"><strong>Número de Radicación:</strong> <span style="font-family: monospace; font-weight: bold;">${selectedItem.radicacion}</span></p>
              ${selectedItem.customSubtitle ? `<p style="margin: 0 0 8px 0;"><strong>Referencia/Subtítulo:</strong> ${selectedItem.customSubtitle}</p>` : ''}
              <p style="margin: 0 0 8px 0;"><strong>Clase de Proceso:</strong> ${selectedItem.data?.claseProceso || 'Manual'}</p>
              <p style="margin: 0;"><strong>Despacho:</strong> ${selectedItem.data?.despacho || 'No especificado'}</p>
            </div>

            <p>Ya puedes acceder y monitorear las actualizaciones de este expediente ingresando a tu cuenta en Legalicorp.</p>
            
            <p style="font-size: 12px; color: #64748b; margin-top: 32px; border-t: 1px solid #e2e8f0; padding-top: 16px;">
              © 2026 Legalicorp • Sistema de control e información penal, laboral, civil y administrativa.
            </p>
          </div>
        `;

        fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: selectedEmployee.email,
            subject: emailSubject,
            htmlText: mailBodyHtml,
            plainText: `Hola ${selectedEmployee.nombre || 'Colaborador'}, el administrador de la firma te ha asignado el expediente ${selectedItem.radicacion} en Legalicorp.`
          })
        })
          .then(res => res.json())
          .then(data => console.log("[EMAIL SHARE NOTIFY SUCCESS]", data))
          .catch(err => console.error("[EMAIL SHARE NOTIFY ERROR]", err));
      }
      
    } catch (err: any) {
      setErrorMsg(`Error al actualizar el acceso al expediente: ${err.message}`);
    }
  };

  // Toggle general visibility of the process/expediente
  const handleToggleWatchlistVisibility = async (itemId: string | number, currentVisible: boolean) => {
    try {
      const docRef = doc(db, 'firms', userProfile!.firmId, 'watchlist', itemId.toString());
      await setDoc(docRef, { isVisibleToMembers: !currentVisible }, { merge: true });
    } catch (err: any) {
      setErrorMsg(`Error al actualizar la visibilidad del expediente: ${err.message}`);
    }
  };

  // Filtering list of employees
  const filteredEmployees = employees.filter(emp => 
    emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) || 
    emp.cargo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filtering watchlist for individual access controls
  const filteredWatchlist = watchlist.filter(item => 
    item.radicacion.includes(processAccessFilter) ||
    item.data.claseProceso.toLowerCase().includes(processAccessFilter.toLowerCase()) ||
    (item.data.despacho && item.data.despacho.toLowerCase().includes(processAccessFilter.toLowerCase()))
  );

  return (
    <div className={`flex-1 overflow-y-auto p-8 transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Cabecera */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6 border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-3">
              <Users className="w-8 h-8 text-blue-600" />
              Gestión de Administración
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Administra colaboradores directos, monitoriza accesos históricos y configura permisos exclusivos de expedientes.
            </p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => { setActiveTab('list'); setSelectedEmployee(null); }}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all border ${
                activeTab === 'list' && !selectedEmployee
                  ? 'bg-blue-600 text-white border-transparent' 
                  : (isDark ? 'bg-slate-900 text-slate-300 border-slate-850 hover:bg-slate-800' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100')
              }`}
            >
              Lista de Colaboradores
            </button>
            <button
              onClick={() => { setActiveTab('create'); setSelectedEmployee(null); }}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all border ${
                activeTab === 'create'
                  ? 'bg-blue-600 text-white' 
                  : (isDark ? 'bg-slate-900 text-slate-300 border-slate-850 hover:bg-slate-800' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100')
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Nuevo Colaborador
            </button>
          </div>
        </div>

        {/* Notificaciones */}
        <AnimatePresence>
          {successMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-4 rounded-xl text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>{successMsg}</span>
            </motion.div>
          )}

          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-4 rounded-xl text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-500 flex items-center gap-2"
            >
              <XOctagon className="w-4 h-4 text-red-550" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CONTENEDOR PRINCIPAL */}
        <div className="grid lg:grid-cols-12 gap-8">
          
          {/* SECCIÓN IZQUIERDA: LISTA O CREACIÓN */}
          <div className={`${selectedEmployee ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-6 transition-all duration-300`}>
            
            {activeTab === 'list' && (
              <div className={`p-6 border rounded-[32px] ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                
                {/* Herramientas de Lista */}
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
                  <div>
                    <h3 className="font-bold text-sm tracking-tight">Personal Vinculado</h3>
                    <p className="text-[10px] text-slate-400">Total de {filteredEmployees.length} colaboradores activos</p>
                  </div>
                  
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar por nombre, correo..."
                      className={`w-full text-xs pl-9 pr-3 py-2 rounded-xl border outline-none duration-150 ${
                        isDark 
                          ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-600' 
                          : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500'
                      }`}
                    />
                  </div>
                </div>

                {loadingEmployees ? (
                  <div className="h-44 flex flex-col items-center justify-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                    <p className="text-xs text-slate-400">Sincronizando equipo judicial...</p>
                  </div>
                ) : filteredEmployees.length === 0 ? (
                  <div className="h-44 text-center flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <Users className="w-10 h-10 text-slate-350" />
                    <p className="text-xs text-slate-400">No se encontraron colaboradores registrados o coincidentes.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredEmployees.map((emp) => {
                      const isSelf = emp.email === userProfile?.email;
                      const isSelected = selectedEmployee?.uid === emp.uid;
                      
                      return (
                        <div 
                          key={emp.uid || emp.email}
                          onClick={() => setSelectedEmployee(emp)}
                          className={`p-4 flex items-center justify-between cursor-pointer transition-all rounded-2xl ${
                            isSelected 
                              ? (isDark ? 'bg-blue-600/10 border-l-4 border-blue-600 pl-3' : 'bg-blue-50/70 border-l-4 border-blue-600 pl-3')
                              : (isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50')
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                              emp.role === 'DUENO' 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-slate-700 text-slate-100'
                            }`}>
                              {emp.nombre.charAt(0).toUpperCase()}
                            </div>
                            
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <p className={`text-xs font-bold truncate ${isSelected ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                                  {emp.nombre} {isSelf && <span className="text-[10px] text-slate-450 italic">(Tú)</span>}
                                </p>
                                <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  emp.role === 'DUENO' 
                                    ? 'bg-blue-500/10 text-blue-500' 
                                    : 'bg-amber-500/10 text-amber-500'
                                }`}>
                                  {emp.role === 'DUENO' ? 'Dueño' : 'Auxiliar'}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 truncate">{emp.cargo}</p>
                              <p className="text-[9px] text-slate-500 font-mono flex items-center gap-1">
                                <Mail className="w-2.5 h-2.5 shrink-0" />
                                {emp.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <div className="text-right">
                              <p className="text-[9px] font-bold text-slate-500 uppercase">Último Acceso</p>
                              <p className="text-[10px] font-medium text-slate-400">
                                {emp.lastLogin || 'No registrado'}
                              </p>
                            </div>
                            <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${isSelected ? 'translate-x-1' : ''}`} />
                            
                            {!isSelf && emp.role !== 'DUENO' && (
                              <button 
                                onClick={() => handleDeleteEmployee(emp.uid || '', emp.nombre)}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                title="Eliminar Colaborador"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SECCIÓN CREAR COLABORADOR */}
            {activeTab === 'create' && (
              <div className={`p-6 border rounded-[32px] ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                <div className="mb-6 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-blue-605" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">Registrar Nuevo Colaborador</h3>
                    <p className="text-[10px] text-slate-400">Se le otorgará una cuenta auxiliar vinculada a tu firma</p>
                  </div>
                </div>

                <form onSubmit={handleCreateEmployee} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest block">Nombre Completo</label>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={newNombre}
                          onChange={(e) => setNewNombre(e.target.value)}
                          placeholder="Ej: Laura Castro"
                          className={`w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border outline-none duration-150 ${
                            isDark 
                              ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-550 focus:ring-2 focus:ring-blue-600' 
                              : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest block">Cargo / Función</label>
                      <div className="relative">
                        <Briefcase className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={newCargo}
                          onChange={(e) => setNewCargo(e.target.value)}
                          placeholder="Ej: Dependiente Judicial I"
                          className={`w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border outline-none duration-150 ${
                            isDark 
                              ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-550 focus:ring-2 focus:ring-blue-600' 
                              : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest block">Correo Electrónico</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="ejemplo@asociados.com"
                        className={`w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border outline-none lg:text-slate-900 duration-150 ${
                          isDark 
                            ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-550 focus:ring-2 focus:ring-blue-600' 
                            : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-455 uppercase tracking-widest block">Contraseña Temporal de Acceso</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className={`w-full text-xs pl-9 pr-12 py-2.5 rounded-xl border outline-none font-mono duration-150 ${
                          isDark 
                            ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-550 focus:ring-2 focus:ring-blue-600' 
                            : 'bg-slate-50 border-slate-100 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-blue-500'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {existingUserToLink ? (
                    <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl space-y-3 mt-4">
                      <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {existingUserToLink.uid === 'PENDING_ACTIVATION' ? (
                          <span>
                            Hemos detectado que <strong className={isDark ? 'text-white' : 'text-slate-900'}>{existingUserToLink.nombre}</strong> ({existingUserToLink.email}) tiene una cuenta activa pero sin perfil. ¿Confirmas autorizar y habilitar la creación automática de su perfil al iniciar sesión en tu firma?
                          </span>
                        ) : existingUserToLink.role === 'D_ELIMINADO' ? (
                          <span>
                            Este colaborador (<strong className={isDark ? 'text-white' : 'text-slate-900'}>{existingUserToLink.nombre}</strong>) se encuentra retirado de la firma de manera inactiva. ¿Confirmas que deseas <strong>REACTIVAR</strong> su cuenta y devolverle el acceso a tu despacho?
                          </span>
                        ) : (
                          <span>
                            Hemos localizado un perfil de usuario para <strong className={isDark ? 'text-white' : 'text-slate-900'}>{existingUserToLink.nombre}</strong> ({existingUserToLink.email}). ¿Confirmas que deseas asociar esta cuenta existente como dependiente de tu firma?
                          </span>
                        )}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setExistingUserToLink(null)}
                          className={`w-1/3 py-2 text-xs font-bold rounded-xl border transition-all ${
                            isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleLinkExistingUser}
                          disabled={creatingEmployee}
                          className="w-2/3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
                        >
                          {creatingEmployee ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {existingUserToLink.uid === 'PENDING_ACTIVATION' 
                              ? 'Sí, Autorizar Acceso' 
                              : existingUserToLink.role === 'D_ELIMINADO' 
                                ? 'Sí, Reactivar Acceso' 
                                : 'Sí, Vincular Cuenta'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={creatingEmployee}
                      className="w-full mt-4 py-3 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 shadow-lg shadow-blue-900/10 active:scale-[0.99]"
                    >
                      {creatingEmployee ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Espere, vinculando colaborador...</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          <span>Vincular y Compartir Acceso</span>
                        </>
                      )}
                    </button>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* SECCIÓN DERECHA: CONFIGURACIÓN DETALLADA (SOLO SI SELECCIONADO) */}
          {selectedEmployee && (
            <div className="lg:col-span-7 space-y-6">
              
              {/* FICHA DETALLADA */}
              <div className={`p-6 border rounded-[32px] ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} relative`}>
                
                {/* Botón para cerrar panel derecho */}
                <button 
                  onClick={() => setSelectedEmployee(null)}
                  className="absolute top-4 right-4 text-xs font-semibold px-2.5 py-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border rounded-lg border-slate-200 dark:border-slate-800"
                >
                  Cerrar
                </button>

                {/* Perfil del colaborador */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center pb-6 border-b border-slate-100 dark:border-slate-800">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-lg text-white ${
                    selectedEmployee.role === 'DUENO' ? 'bg-blue-600' : 'bg-slate-800'
                  }`}>
                    {selectedEmployee.nombre.charAt(0).toUpperCase()}
                  </div>
                  
                  <div className="space-y-0.5">
                    <h3 className="font-extrabold text-sm tracking-tight">{selectedEmployee.nombre}</h3>
                    <p className="text-[10px] uppercase font-bold text-slate-450 tracking-wider flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" />
                      {editCargo || selectedEmployee.cargo}
                    </p>
                    <p className="text-[10px] font-mono text-slate-500">{selectedEmployee.email}</p>
                  </div>
                </div>

                {/* Modificar datos generales */}
                <div className="py-6 space-y-4 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-450 flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5" /> Datos del Colaborador
                  </h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-0.5">Nombre en Lista</label>
                      <input
                        type="text"
                        value={editNombre}
                        onChange={(e) => setEditNombre(e.target.value)}
                        className={`w-full text-xs px-3 py-2 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase tracking-widest pl-0.5">Cargo o Función</label>
                      <input
                        type="text"
                        value={editCargo}
                        onChange={(e) => setEditCargo(e.target.value)}
                        className={`w-full text-xs px-3 py-2 rounded-xl border outline-none ${
                          isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Modificar Permisos (Solo si no es dueño) */}
                {selectedEmployee.role !== 'DUENO' ? (
                  <div className="py-6 space-y-4 border-b border-slate-100 dark:border-slate-800">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-450 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" /> Políticas de Permisos
                    </h4>

                    <div className="space-y-3">
                      {/* Permiso 1: Crear expediente manual */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold">Crear Procesos Manuales</p>
                          <p className="text-[9px] text-slate-400">Permite ingresar radicados de forma manual sin consulta automática.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditPermissions({ ...editPermissions, canCreateManual: !editPermissions.canCreateManual })}
                          className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 flex items-center ${editPermissions.canCreateManual ? 'bg-blue-600' : 'bg-slate-350 dark:bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editPermissions.canCreateManual ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      {/* Permiso 2: Modificar notas */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold">Escribir y Editar Notas</p>
                          <p className="text-[9px] text-slate-400">Permite crear o actualizar notas internas del despacho.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditPermissions({ ...editPermissions, canEditNotes: !editPermissions.canEditNotes })}
                          className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 flex items-center ${editPermissions.canEditNotes ? 'bg-blue-600' : 'bg-slate-350 dark:bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editPermissions.canEditNotes ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      {/* Permiso 3: Eliminar expedientes */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold">Eliminar Procesos del Watchlist</p>
                          <p className="text-[9px] text-slate-400">Permite retirar expedientes de la lista general del despacho.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditPermissions({ ...editPermissions, canDeleteProcesses: !editPermissions.canDeleteProcesses })}
                          className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 flex items-center ${editPermissions.canDeleteProcesses ? 'bg-blue-600' : 'bg-slate-350 dark:bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editPermissions.canDeleteProcesses ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      {/* Permiso 4: Ocultar o Mostrar Expedientes */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold">Ocultar o Mostrar Expedientes (Visibilidad)</p>
                          <p className="text-[9px] text-slate-400">Permite configurar si un expediente está visible a toda la firma u oculto.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditPermissions({ ...editPermissions, canToggleVisibility: !editPermissions.canToggleVisibility })}
                          className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 flex items-center ${editPermissions.canToggleVisibility ? 'bg-blue-600' : 'bg-slate-350 dark:bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editPermissions.canToggleVisibility ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>

                      {/* Permiso 5: Crear y Administrar Etiquetas */}
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                        <div>
                          <p className="text-xs font-bold">Crear y Administrar Etiquetas</p>
                          <p className="text-[9px] text-slate-400">Permite añadir etiquetas personalizadas a los procesos de la firma.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditPermissions({ ...editPermissions, canCreateTags: !editPermissions.canCreateTags })}
                          className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 flex items-center ${editPermissions.canCreateTags ? 'bg-blue-600' : 'bg-slate-350 dark:bg-slate-700'}`}
                        >
                          <div className={`w-4 h-4 bg-white rounded-full transition-transform ${editPermissions.canCreateTags ? 'translate-x-4' : 'translate-x-0'}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 border-b border-slate-100 dark:border-slate-800">
                    <div className="p-4 rounded-2xl text-xs font-medium bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5" />
                      <span>Como administrador/dueño, este colaborador tiene acceso absoluto de lectura, escritura y borrado en toda la plataforma.</span>
                    </div>
                  </div>
                )}

                {/* Guardar cambios de datos y permisos */}
                <div className="py-4 flex justify-end">
                  <button
                    onClick={handleSaveEmployeeDetails}
                    disabled={savingDetails}
                    className="px-6 py-2.5 text-xs font-bold bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 active:scale-95 transition-all shadow-md"
                  >
                    {savingDetails ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Guardar Cambios de Perfil</span>
                  </button>
                </div>

                {/* HISTORIAL DE INGRESOS */}
                <div className="py-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" /> Registro Histórico de Ingresos
                  </h4>
                  
                  {selectedEmployee.loginHistory && selectedEmployee.loginHistory.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-32 overflow-y-auto pr-2">
                      {selectedEmployee.loginHistory.slice(0, 6).map((timestamp: string, idx: number) => (
                        <div 
                          key={`hist-${idx}`} 
                          className={`p-2.5 rounded-xl text-[10px] font-mono flex items-center gap-2 border ${
                            isDark ? 'bg-slate-850 border-slate-800' : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{timestamp}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-6 border-2 border-dashed border-slate-150 dark:border-slate-805 rounded-2xl">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-400 mb-2" />
                      <p className="text-[10px] text-slate-400 font-medium">Aún no hay registros de actividades para este colaborador.</p>
                    </div>
                  )}
                </div>

                {/* ACCESO A EXPEDIENTES EXCLUSIVOS */}
                <div className="py-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" /> Acceso a Expedientes Watchlist
                      </h4>
                      <p className="text-[9px] text-slate-400">Administra a qué expedientes de la firma tiene acceso este colaborador</p>
                    </div>

                    <input
                      type="text"
                      placeholder="Filtrar por radicado..."
                      value={processAccessFilter}
                      onChange={(e) => setProcessAccessFilter(e.target.value)}
                      className={`text-[10px] font-mono px-3 py-1.5 w-full sm:w-44 rounded-lg border outline-none ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-250 text-slate-900'
                      }`}
                    />
                  </div>

                  {selectedEmployee.role === 'DUENO' ? (
                    <div className="p-4 rounded-2xl text-[11px] font-medium text-blue-500 bg-blue-500/5 col-span-full">
                      Los administradores de la firma tienen acceso completo a todos los expedientes de manera obligatoria y automática.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {filteredWatchlist.length === 0 ? (
                        <div className="text-center py-6 text-[10px] text-slate-400">
                          No hay expedientes activos que coincidan con la búsqueda.
                        </div>
                      ) : (
                        filteredWatchlist.map((item) => {
                          const isGeneral = item.isVisibleToMembers === true;
                          const hasIndividual = item.allowedUsers?.includes(selectedEmployee.uid) || false;
                          const finalAccess = isGeneral || hasIndividual;
                          
                          return (
                            <div 
                              key={item.idProceso}
                              className={`p-3 rounded-2xl border flex items-center justify-between text-xs transition-colors ${
                                finalAccess 
                                  ? (isDark ? 'bg-slate-850/50 border-blue-900/30' : 'bg-slate-50 border-blue-105') 
                                  : (isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100')
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-mono text-[11px] text-slate-450 font-bold tracking-tight">
                                  {item.radicacion}
                                </p>
                                <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                    item.categoria === 'Civil' ? 'bg-blue-500/10 text-blue-400' :
                                    item.categoria === 'Penal' ? 'bg-red-500/10 text-red-400' :
                                    item.categoria === 'Laboral' ? 'bg-amber-500/10 text-amber-400' :
                                    'bg-purple-500/10 text-purple-400'
                                  }`}>
                                    {item.categoria || 'Civil'}
                                  </span>
                                  <p className="text-[10px] text-slate-400 truncate max-w-sm">{item.data.claseProceso}</p>
                                </div>
                              </div>

                              <div onClick={(e) => { e.stopPropagation(); }} className="shrink-0 flex items-center gap-4">
                                {/* Toggle central para ocultar o no el expediente */}
                                <button
                                  onClick={() => handleToggleWatchlistVisibility(item.idProceso, isGeneral)}
                                  title={isGeneral ? "Hacer Oculto (ocultar expediente para dependientes)" : "Hacer General (mostrar expediente para todos)"}
                                  className={`p-2 rounded-xl border flex items-center gap-1.5 transition-all text-[10px] font-bold ${
                                    isGeneral 
                                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500 hover:bg-emerald-500/20 dark:text-emerald-400' 
                                      : 'bg-amber-500/10 border-amber-500/25 text-amber-550 hover:bg-amber-500/20 dark:text-amber-400'
                                  }`}
                                >
                                  {isGeneral ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                  <span>{isGeneral ? 'Mostrar' : 'Ocultar'}</span>
                                </button>

                                <div className="w-px h-6 bg-slate-100 dark:bg-slate-800" />

                                {isGeneral ? (
                                  <span className={`text-[10px] font-semibold italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                    Acceso Libre (Público)
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleToggleWatchlistAccess(item.idProceso, hasIndividual)}
                                    className={`px-3 py-1.5 rounded-xl text-[10px] font-bold tracking-wide border transition-all ${
                                      hasIndividual 
                                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                                        : (isDark ? 'border-slate-700 bg-slate-800 text-slate-350 hover:bg-slate-700' : 'border-slate-205 bg-white text-slate-600 hover:bg-slate-50')
                                    }`}
                                  >
                                    {hasIndividual ? 'Acceso Autorizado' : 'Restringido'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

        </div>
      </div>

      {/* Alerta de confirmación de eliminación con modal custom state-based */}
      <AnimatePresence>
        {employeeToDelete && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className={`max-w-md w-full rounded-[32px] p-6 border shadow-2xl text-center space-y-5 ${
                isDark ? 'bg-slate-900 border-slate-805 text-slate-100' : 'bg-white border-slate-100 text-slate-900'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h3 className="font-sans font-black text-base text-red-550 dark:text-red-400">¿Eliminar Colaborador de la Firma?</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                  ¿Estás seguro de que deseas eliminar a <strong className="text-slate-200 font-bold">{employeeToDelete.name}</strong>? 
                  Esta acción revocará inmediatamente todos sus accesos, permisos y no podrá ingresar a la plataforma de nuevo.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => setEmployeeToDelete(null)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all border ${
                    isDark 
                      ? 'border-slate-800 bg-slate-850 text-slate-350 hover:bg-slate-800' 
                      : 'border-slate-205 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDeleteEmployee}
                  className="py-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-all shadow-md active:scale-95"
                >
                  Confirmar Eliminación
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
