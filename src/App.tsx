import axios from 'axios';
import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Search as SearchIcon, 
  Loader2, 
  Plus, 
  ShieldCheck, 
  Building,
  UserPlus,
  FileText,
  Settings,
  Clock,
  Sparkles,
  Check,
  LogOut,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WatchlistItem, Actuacion, UserProfile, UserRole, CalendarEvent, NotificationItem } from './types';

// Firebase Imports
import { auth, db } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendPasswordResetEmail,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  getDocs,
  setDoc, 
  collection, 
  onSnapshot, 
  query, 
  deleteDoc,
  serverTimestamp,
  addDoc,
  where
} from 'firebase/firestore';

// Components
import { Landing } from './components/Landing';
import { Auth } from './components/Auth';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Search } from './components/Search';
import { ProcessDetail } from './components/ProcessDetail';
import { Profile } from './components/Profile';
import { Support } from './components/Support';
import { CalendarView } from './components/CalendarView';
import { AdminManagement } from './components/AdminManagement';
import { OnboardingModal } from './components/OnboardingModal';
import { CookieBanner } from './components/CookieBanner';
import { SuperAdminPanel } from './components/SuperAdminPanel';

type ViewMode = 'landing' | 'dashboard' | 'search' | 'details' | 'profile' | 'auth' | 'support' | 'processes' | 'calendar' | 'admin_management' | 'super_admin';

/**
 * App Main Component
 * Manages global state and routing logic
 */
export default function App() {
  // Navigation State
  const [view, setViewInternal] = useState<ViewMode>('landing');
  const [calendarInitialDate, setCalendarInitialDate] = useState<Date | null>(null);
  const [activeProcess, setActiveProcess] = useState<WatchlistItem | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  // Auth & Profile State
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  
  // App Data State
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [actuaciones, setActuaciones] = useState<Actuacion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string, type: 'error' | 'success' } | null>(null);
  const [autoSyncStatus, setAutoSyncStatus] = useState<{
    inProgress: boolean;
    total: number;
    current: number;
    currentItemName: string;
  } | null>(null);
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  // Guarded routing and view manager based on membership
  const setView = (newView: ViewMode | ((prev: ViewMode) => ViewMode)) => {
    setViewInternal((prev) => {
      const resolvedView = typeof newView === 'function' ? newView(prev) : newView;
      if (resolvedView === 'super_admin' && userProfile?.email !== 'otorresmacias0609@gmail.com' && userProfile?.email !== 'terecomiendaoscar@gmail.com') {
        return 'dashboard';
      }
      if (resolvedView === 'calendar' && (userProfile?.membership || 'free') === 'free') {
        const msg = 'Función de Plan Premium: El Calendario de vencimientos está disponible únicamente a partir del Plan Premium o Business. Por favor actualice su plan en Perfil.';
        setNotification({ message: msg, type: 'error' });
        return 'profile';
      }
      if (resolvedView === 'admin_management' && (userProfile?.membership || 'free') !== 'business' && (userProfile?.membership || 'free') !== 'total') {
        const msg = 'Función de Plan Business: El panel de administración corporativo está exclusivamente disponible en el Plan Business. Por favor actualice su plan en Perfil.';
        setNotification({ message: msg, type: 'error' });
        return 'profile';
      }
      return resolvedView;
    });
  };

  // Safe redirect hook for super_admin access
  useEffect(() => {
    if (userProfile && view === 'super_admin' && userProfile.email !== 'otorresmacias0609@gmail.com' && userProfile.email !== 'terecomiendaoscar@gmail.com') {
      setViewInternal('dashboard');
    }
  }, [userProfile, view]);

  // Auto-clear notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Form States
  const [radicacion, setRadicacion] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [procesoCategoria, setProcesoCategoria] = useState<string>('Civil');
  const [manualData, setManualData] = useState({ claseProceso: '', despacho: '', sujetosProcesales: '', demandante: '', demandado: '' });
  const [newUser, setNewUser] = useState({ email: '', password: '', nombre: '', empresa: '', cargo: '', role: 'DUENO' as UserRole });
  const [employeeData, setEmployeeData] = useState({ email: '', password: '', nombre: '', cargo: '' });
  const [creatingEmployee, setCreatingEmployee] = useState(false);

  // --- Auth & Profile State Listener ---
  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      
      // Clear previous profile listener if any
      if (profileUnsubscribe) {
        profileUnsubscribe();
        profileUnsubscribe = null;
      }

      if (user) {
        // Enregistrement d'accès unique (one-off security/history login tracker)
        const userRef = doc(db, 'users', user.uid);
        getDoc(userRef).then((snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const now = new Date();
            const nowStr = now.toLocaleDateString('es-CO') + ' ' + now.toLocaleTimeString('es-CO');
            const history = data.loginHistory || [];
            
            // Éviter les entrées multiples en cas de reloads rapides
            const lastEntry = history[0];
            let shouldAddLog = true;
            if (lastEntry) {
              try {
                if (lastEntry.substring(0, 14) === nowStr.substring(0, 14)) {
                  shouldAddLog = false;
                }
              } catch (e) {
                // default to add
              }
            }
            
            if (shouldAddLog) {
              const updatedHistory = [nowStr, ...history].slice(0, 6);
              const isFirstLogin = history.length === 0;

              setDoc(userRef, {
                lastLogin: nowStr,
                loginHistory: updatedHistory
              }, { merge: true }).catch(ev => console.error("Error registering ingress:", ev));

              if (isFirstLogin && data.role === 'DEPENDIENTE' && data.firmId) {
                addDoc(collection(db, 'firms', data.firmId, 'notifications'), {
                  message: `El colaborador con cargo de dependiente, ${data.nombre}, ha ingresado a la plataforma por primera vez.`,
                  type: 'collaborator_first_login',
                  createdAt: serverTimestamp(),
                  readBy: [],
                  refId: user.uid
                }).catch(err => console.error("Error logging first login event:", err));
              }
            }
          }
        }).catch(err => console.error("Error getting user doc for log:", err));

        // Use onSnapshot for real-time profile updates and better resilience
        profileUnsubscribe = onSnapshot(doc(db, 'users', user.uid), 
          async (docSnap) => {
            if (docSnap.exists()) {
              const profileData = docSnap.data() as UserProfile;
              if (profileData.role === 'D_ELIMINADO' as any) {
                await signOut(auth);
                setUserProfile(null);
                setError('Tu usuario ha sido retirado de la firma por el administrador. Contacta con el dueño de tu firma para restablecer tu acceso.');
                setView('auth');
              } else {
                setUserProfile(profileData);
                setView(prev => (prev === 'auth' || prev === 'landing') ? 'dashboard' : prev);
              }
            } else {
              // No tiene perfil en 'users', verifiquemos si tiene una pre-activación autorizada por el dueño de la firma
              if (user.email) {
                try {
                  const pendingRef = doc(db, 'pending_activations', user.email.toLowerCase());
                  const pendingSnap = await getDoc(pendingRef);
                  if (pendingSnap.exists()) {
                    const pendingData = pendingSnap.data();
                    const newProfile: UserProfile = {
                      nombre: pendingData.nombre,
                      cargo: pendingData.cargo,
                      email: user.email.toLowerCase(),
                      role: 'DEPENDIENTE',
                      firmId: pendingData.firmId,
                      empresa: pendingData.empresa,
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
                    // Crear el perfil real en firestore
                    await setDoc(doc(db, 'users', user.uid), newProfile);
                    // Eliminar la pre-activación temporal
                    await deleteDoc(pendingRef);
                    
                    setUserProfile(newProfile);
                    setView('dashboard');
                    setAuthLoading(false);
                    return; // Terminado con éxito
                  }
                } catch (err) {
                  console.error("Error processing pending activation:", err);
                }
              }

              await signOut(auth);
              setUserProfile(null);
              setError('No posees un perfil activo en la base de datos de ninguna firma. Solicita al administrador de la firma que te registre desde su panel o autorice tu pre-activación.');
              setView('auth');
            }
            setAuthLoading(false);
          },
          (err) => {
            console.error("Profile Fetch Error:", err);
            // Even on error (like offline), keep auth loading false so UI can show something
            setAuthLoading(false);
          }
        );
      } else {
        setUserProfile(null);
        if (view !== 'landing') setView('auth');
        setAuthLoading(false);
      }
    });

    return () => {
      authUnsubscribe();
      if (profileUnsubscribe) profileUnsubscribe();
    };
  }, []);

  // --- Watchlist Listener ---
  useEffect(() => {
    if (!userProfile?.firmId) return;
    
    const watchlistRef = collection(db, 'firms', userProfile.firmId, 'watchlist');
    const q = query(watchlistRef);
    
    return onSnapshot(q, (snapshot) => {
      console.log("[FIREBASE SNAPSHOT UPDATE]", snapshot.docs.length, "procesos activos");
      let items = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          idProceso: doc.id,
          addedAt: data.addedAt?.toDate?.()?.toISOString() || data.addedAt
        };
      }) as WatchlistItem[];
      
      // Filtrado dinámico para dependientes judiciales
      if (userProfile.role !== 'DUENO') {
        const myUid = auth.currentUser?.uid;
        items = items.filter(item => {
          if (item.isVisibleToMembers === true) return true;
          if (Array.isArray(item.allowedUsers) && myUid && item.allowedUsers.includes(myUid)) return true;
          if (item.addedBy === myUid) return true;
          return false;
        });
      }
      
      // Sort by addedAt descending
      items.sort((a, b) => {
        const dateA = new Date(a.addedAt || 0).getTime();
        const dateB = new Date(b.addedAt || 0).getTime();
        return dateB - dateA;
      });

      console.log("[SYNCED LIST IDs]", items.map(i => i.idProceso));
      setWatchlist(items);
    });
  }, [userProfile]);

  // --- Calendar Events Listener ---
  useEffect(() => {
    if (!userProfile?.firmId) return;
    const q = query(collection(db, 'firms', userProfile.firmId, 'events'));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as CalendarEvent[];
      setCalendarEvents(items);
    });
  }, [userProfile]);

  // --- Central Notifications Listener ---
  useEffect(() => {
    if (!userProfile?.firmId) return;
    const q = collection(db, 'firms', userProfile.firmId, 'notifications');
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => {
        const d = doc.data();
        let parsedDate: Date;
        if (d.createdAt && d.createdAt.seconds) {
          parsedDate = new Date(d.createdAt.seconds * 1000);
        } else if (d.createdAt) {
          parsedDate = new Date(d.createdAt);
        } else {
          parsedDate = new Date();
        }
        return {
          ...d,
          id: doc.id,
          createdAt: parsedDate
        };
      }) as NotificationItem[];
      
      items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      setNotifications(items);
    }, (error) => {
      console.error("Notifications fetch failed:", error);
    });
  }, [userProfile]);

  // --- Handlers ---
  // --- Helpers ---
  const sanitizeFirestore = (obj: any): any => {
    if (obj === undefined) return null;
    if (Array.isArray(obj)) {
      return obj.map(v => Array.isArray(v) ? v.join(' | ') : sanitizeFirestore(v));
    }
    if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
      // Preserve Firestore FieldValue and other special objects (heuristic: if they have a custom constructor)
      if (obj.constructor && obj.constructor.name !== 'Object' && obj.constructor.name !== 'Array') {
        return obj;
      }
      const res: any = {};
      for (const k in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, k)) {
          res[k] = sanitizeFirestore(obj[k]);
        }
      }
      return res;
    }
    return obj;
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, newUser.email, newUser.password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, newUser.email, newUser.password);
        const firmRef = await addDoc(collection(db, 'firms'), {
          name: newUser.empresa,
          ownerUid: cred.user.uid,
          createdAt: serverTimestamp()
        });
        
        const profile: UserProfile = {
          nombre: newUser.nombre,
          empresa: newUser.empresa,
          cargo: newUser.cargo,
          role: 'DUENO',
          firmId: firmRef.id,
          email: newUser.email,
          theme: 'light',
          membership: 'free'
        };
        await setDoc(doc(db, 'users', cred.user.uid), profile);
        setUserProfile(profile);
        setView('dashboard');
      }
    } catch (err: any) {
      setError(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (email: string) => {
    if (!email) {
      setError('Por favor, ingresa tu correo electrónico en el campo superior antes de hacer clic en restaurar.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setNotification({
        message: '¡Excelente! Se ha enviado un correo electrónico para restablecer tu contraseña a ' + email + '. Revisa tu bandeja de entrada o spam.',
        type: 'success'
      });
    } catch (err: any) {
      setError(`Error al enviar correo de recuperación: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setFbUser(null);
    setUserProfile(null);
    setWatchlist([]);
    setView('landing');
  };

  const registerEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile?.firmId) return;

    const currentMembership = userProfile?.membership || 'free';
    if (currentMembership !== 'business' && currentMembership !== 'total') {
      setNotification({ message: 'El registro de colaboradores requiere el Plan Business o Plan Total.', type: 'error' });
      return;
    }

    if (currentMembership === 'business') {
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('firmId', '==', userProfile.firmId), where('role', '==', 'DEPENDIENTE'));
        const snap = await getDocs(q);
        if (snap.size >= 2) {
          setNotification({ 
            message: 'Límite de Colaboradores de Plan Business: En el Plan Business solo puedes tener hasta 2 colaboradores. Actualiza al Plan Total para tener colaboradores infinitos.', 
            type: 'error' 
          });
          return;
        }
      } catch (err: any) {
        console.error("Error verifying employee limit:", err);
      }
    }

    setCreatingEmployee(true);
    try {
      const { initializeApp, deleteApp } = await import('firebase/app');
      const firebaseConfig = (await import('../firebase-applet-config.json')).default;
      const tempApp = initializeApp(firebaseConfig, 'tempApp');
      const tempAuth = (await import('firebase/auth')).getAuth(tempApp);
      
      const cred = await createUserWithEmailAndPassword(tempAuth, employeeData.email, employeeData.password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        nombre: employeeData.nombre,
        cargo: employeeData.cargo,
        email: employeeData.email,
        role: 'DEPENDIENTE',
        firmId: userProfile.firmId,
        empresa: userProfile.empresa,
        theme: 'light',
        needsOnboarding: true,
        membership: 'free'
      });

      await addDoc(collection(db, 'firms', userProfile.firmId, 'notifications'), {
        message: `Se creó un nuevo colaborador: ${employeeData.nombre} (${employeeData.cargo})`,
        type: 'collaborator_created',
        createdAt: serverTimestamp(),
        readBy: [],
        refId: cred.user.uid
      });
      await signOut(tempAuth);
      await deleteApp(tempApp);
      setEmployeeData({ email: '', password: '', nombre: '', cargo: '' });
      setNotification({ message: '¡Dependiente creado con éxito!', type: 'success' });
    } catch (err: any) {
      const isEmailInUse = err.code === 'auth/email-already-in-use' || 
                           (err.message && err.message.includes('auth/email-already-in-use')) ||
                           (err.message && err.message.includes('email-already-in-use'));
      
      if (isEmailInUse) {
        try {
          const qEmail = query(collection(db, 'users'), where('email', '==', employeeData.email.trim().toLowerCase()));
          const snap = await getDocs(qEmail);
          
          if (!snap.empty) {
            const userDoc = snap.docs[0];
            const userData = userDoc.data();
            
            if (userData.firmId === userProfile.firmId && userData.role !== 'D_ELIMINADO') {
              setNotification({ 
                message: `El correo electrónico ya pertenece a un colaborador activo de tu firma (${userData.nombre || ''}).`, 
                type: 'error' 
              });
            } else {
              // Reactivar o Vincular
              await setDoc(doc(db, 'users', userDoc.id), {
                role: 'DEPENDIENTE',
                firmId: userProfile.firmId,
                empresa: userProfile.empresa,
                needsOnboarding: true,
                permissions: {
                  canCreateManual: true,
                  canDeleteProcesses: false,
                  canEditNotes: true,
                  canToggleVisibility: true,
                  canCreateTags: true
                }
              }, { merge: true });
              
              setNotification({ 
                message: userData.role === 'D_ELIMINADO'
                  ? `¡El colaborador retirado, ${userData.nombre || employeeData.nombre}, ha sido REACTIVADO con éxito en tu firma!`
                  : `¡El dependiente ${userData.nombre || employeeData.nombre} ha sido vinculado con éxito a tu firma!`, 
                type: 'success' 
              });
              setEmployeeData({ email: '', password: '', nombre: '', cargo: '' });
            }
          } else {
            // El usuario existe en Auth pero no tiene profile en firestore.
            // Creamos una pre-activación autorizada de forma segura.
            const emailKey = employeeData.email.trim().toLowerCase();
            await setDoc(doc(db, 'pending_activations', emailKey), {
              nombre: employeeData.nombre.trim() || 'Nuevo Colaborador',
              cargo: employeeData.cargo.trim() || 'Dependiente',
              firmId: userProfile.firmId,
              empresa: userProfile.empresa,
              email: emailKey,
              createdAt: serverTimestamp()
            });
            
            setNotification({ 
              message: `¡Acceso autorizado! Se ha creado una pre-activación para '${employeeData.email}'. El colaborador ya puede iniciar sesión en la plataforma y su perfil se creará de forma automática.`, 
              type: 'success' 
            });
            setEmployeeData({ email: '', password: '', nombre: '', cargo: '' });
          }
        } catch (innerErr: any) {
          console.error("Error internally handling existing account registration:", innerErr);
          setNotification({ message: `Error al crear dependiente: ${err.message}`, type: 'error' });
        }
      } else {
        setNotification({ message: `Error al crear dependiente: ${err.message}`, type: 'error' });
      }
    } finally {
      setCreatingEmployee(false);
    }
  };

  const updateProfile = async (newProfileFields: Partial<UserProfile>) => {
    if (!fbUser) return;
    try {
      // Si el perfil es null, lo inicializamos (útil si fue eliminado de Firestore pero no de Auth)
      const updatedProfile = {
        nombre: newProfileFields.nombre || fbUser.displayName || 'Usuario sin nombre',
        empresa: newProfileFields.empresa || 'Firma sin nombre',
        cargo: newProfileFields.cargo || 'Abogado',
        role: newProfileFields.role || 'DUENO',
        firmId: newProfileFields.firmId || '',
        email: fbUser.email || '',
        theme: 'light',
        membership: 'free',
        ...(userProfile || {}),
        ...newProfileFields
      } as UserProfile;

      // Si no tiene firmId, creamos una firma nueva
      if (!updatedProfile.firmId) {
        const firmRef = await addDoc(collection(db, 'firms'), {
          name: updatedProfile.empresa,
          ownerUid: fbUser.uid,
          createdAt: serverTimestamp()
        });
        updatedProfile.firmId = firmRef.id;
      }

      await setDoc(doc(db, 'users', fbUser.uid), updatedProfile);
      setUserProfile(updatedProfile);
      setNotification({ message: 'Perfil guardado con éxito', type: 'success' });
    } catch (err: any) {
      console.error(err);
      setNotification({ message: `Error al actualizar/crear perfil: ${err.message}`, type: 'error' });
      throw err;
    }
  };

  const searchProcess = async () => {
    if (!userProfile?.firmId) return;

    // Check Plan processes count limit (Free: 5, Premium: 50, Business: 150)
    const currentMembership = userProfile?.membership || 'free';
    let maxProcesses = 5;
    let planName = 'Free';
    if (currentMembership === 'premium') {
      maxProcesses = 50;
      planName = 'Premium';
    } else if (currentMembership === 'business') {
      maxProcesses = 150;
      planName = 'Business';
    }

    if (currentMembership !== 'total') {
      if (watchlist.length >= maxProcesses) {
        const msg = `Límite de Plan ${planName}: Has alcanzado el límite de ${maxProcesses} procesos en tu plan actual. Por favor actualiza tu Plan en Perfil para agregar más procesos.`;
        setError(msg);
        setNotification({ message: msg, type: 'error' });
        return;
      }
    }
    
    // Validaciones específicas solicitadas
    if (/[a-zA-Z]/.test(radicacion)) {
      const msg = 'Radicado inválido: El número de radicación solo debe contener números. Por favor, elimine letras o espacios.';
      setError(msg);
      setNotification({ message: msg, type: 'error' });
      return;
    }

    const cleanRad = radicacion.trim().replace(/\D/g, '');
    
    if (cleanRad.length === 0) {
      const msg = 'Por favor, ingrese el número de radicación.';
      setError(msg);
      setNotification({ message: msg, type: 'error' });
      return;
    }

    if (cleanRad.length !== 23) {
      const msg = `Radicado incompleto: Tiene ${cleanRad.length} dígitos y debe tener exactamente 23 dígitos numéricos.`;
      setError(msg);
      setNotification({ message: msg, type: 'error' });
      return;
    }

    setLoading(true);
    setError(null);
    setNotification(null);
    try {
      const resp = await axios.get(`/api/search?radicacion=${cleanRad}`);
      const data = resp.data;

      if (data.procesos?.length > 0) {
        const proceso = data.procesos[0];
        const detailInfo = data.detalleExpediente || data.informacionScraped;
        const docId = proceso.idProceso.toString();
        const docRef = doc(db, 'firms', userProfile.firmId, 'watchlist', docId);
        const snap = await getDoc(docRef);
        
        if (!snap.exists()) {
          const newItem = {
            radicacion: cleanRad,
            idProceso: proceso.idProceso,
            lastUpdate: proceso.fechaUltimaActuacion,
            addedAt: serverTimestamp(),
            firmId: userProfile.firmId,
            addedBy: fbUser?.uid,
            isVisibleToMembers: true,
            categoria: procesoCategoria || 'Civil',
            data: { 
              ...proceso,
              // Priorizar datos estables de la API inicial
              despacho: proceso.despacho,
              claseProceso: proceso.claseProceso,
              departamento: proceso.departamento,
              detailInfo: detailInfo // Información avanzada
            }
          };

          const sanitizedItem = sanitizeFirestore(newItem);
          console.log("[FIREBASE SAVE] Estructura del proceso a guardar:", JSON.stringify(sanitizedItem, null, 2));
          
          await setDoc(docRef, sanitizedItem);
          setRadicacion('');
          // Re-fetch or wait for snapshot
          loadDetails({ ...sanitizedItem, idProceso: docId, addedAt: new Date().toISOString() } as WatchlistItem);
        } else {
          setError('El proceso ya está en tu lista');
        }
      } else {
        setError('No se encontró el proceso');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addManual = async () => {
    if (!userProfile?.firmId) return;

    // Check Plan processes count limit (Free: 5, Premium: 50, Business: 150)
    const currentMembership = userProfile?.membership || 'free';
    let maxProcesses = 5;
    let planName = 'Free';
    if (currentMembership === 'premium') {
      maxProcesses = 50;
      planName = 'Premium';
    } else if (currentMembership === 'business') {
      maxProcesses = 150;
      planName = 'Business';
    }

    if (currentMembership !== 'total') {
      if (watchlist.length >= maxProcesses) {
        const msg = `Límite de Plan ${planName}: Has alcanzado el límite de ${maxProcesses} procesos en tu plan actual. Por favor actualiza tu Plan en Perfil para agregar más procesos.`;
        setError(msg);
        setNotification({ message: msg, type: 'error' });
        return;
      }
    }
    const cleanRad = radicacion.slice(0, 23);
    const idProceso = Math.floor(Math.random() * 10000000);
    const docId = idProceso.toString();
    
    const sujetosBase = (manualData.demandante || manualData.demandado)
      ? `DEMANDANTE: ${manualData.demandante || 'No Registrado'} | DEMANDADO: ${manualData.demandado || 'No Registrado'}`
      : manualData.sujetosProcesales;

    const newItem = {
      radicacion: cleanRad,
      idProceso: idProceso,
      lastUpdate: new Date().toISOString(),
      addedAt: serverTimestamp(),
      firmId: userProfile.firmId,
      addedBy: fbUser?.uid,
      isVisibleToMembers: true,
      categoria: procesoCategoria || 'Civil',
      data: {
        idProceso: idProceso,
        llaveProceso: cleanRad,
        despacho: manualData.despacho,
        sujetosProcesales: sujetosBase,
        claseProceso: manualData.claseProceso,
        tipoProceso: 'Manual'
      }
    };
    
    const sanitizedItem = sanitizeFirestore(newItem);
    await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', docId), sanitizedItem);
    setRadicacion('');
    setManualData({ claseProceso: '', despacho: '', sujetosProcesales: '', demandante: '', demandado: '' });
    setManualMode(false);
    setView('dashboard');
  };

  const loadDetails = async (item: WatchlistItem) => {
    const proceso = item;
    console.log("Actuaciones cargadas desde Firebase:", proceso.detailInfo?.actuaciones);
    console.log("Actuaciones cargadas desde Firebase (data.detailInfo):", proceso.data?.detailInfo?.actuaciones);

    // Determinar si hay actuaciones ya guardadas en Firestore
    const firebaseActuaciones = proceso.detailInfo?.actuaciones || proceso.data?.detailInfo?.actuaciones;

    // Normalizar activeProcess para que contenga detailInfo en la raíz si solo existe en data
    const normalizedItem = {
      ...item,
      detailInfo: item.detailInfo || item.data?.detailInfo
    };

    setActiveProcess(normalizedItem);
    setView('details');
    setSummary(null);

    // Si existen actuaciones, renderizarlas directamente sin consultar de nuevo a la API ni raspar
    if (firebaseActuaciones && Array.isArray(firebaseActuaciones) && firebaseActuaciones.length > 0) {
      console.log(`[REHIDRATACIÓN] Se renderizaron directamente ${firebaseActuaciones.length} actuaciones de Firebase.`);
      setActuaciones(firebaseActuaciones);
      setLoading(false);
      return;
    }

    // Fallback: Si no existen actuaciones, cargarlas desde la API liviana de detalles
    console.log("[FALLBACK] No se encontraron actuaciones en Firebase. Consultando API de consulta directa...");
    setActuaciones([]);
    setLoading(true);
    try {
      const resp = await axios.get(`/api/details/${item.idProceso}`);
      const apiActuaciones = resp.data.actuaciones || [];
      setActuaciones(apiActuaciones);
      
      // Auto-guardar las actuaciones de la API directa en Firestore para persistencia futura
      if (apiActuaciones.length > 0 && userProfile?.firmId) {
        console.log(`[PERSISTENCIA] Guardando automáticamente ${apiActuaciones.length} actuaciones obtenidas en Firebase.`);
        try {
          const docRef = doc(db, 'firms', userProfile.firmId, 'watchlist', item.idProceso.toString());
          const updatedDetailInfo = resp.data.detalleExpediente || { actuaciones: apiActuaciones };
          const updatedFields = {
            detailInfo: updatedDetailInfo,
            data: {
              ...(item.data || {}),
              detailInfo: updatedDetailInfo
            }
          };
          const sanitized = sanitizeFirestore(updatedFields);
          await setDoc(docRef, sanitized, { merge: true });
        } catch (saveErr) {
          console.error("Error al persistir actuaciones de fallback en Firestore:", saveErr);
        }
      }

      if (resp.data.detalleExpediente) {
        setActiveProcess(prev => prev ? { 
          ...prev, 
          detailInfo: resp.data.detalleExpediente,
          data: prev.data ? { ...prev.data, detailInfo: resp.data.detalleExpediente } : prev.data
        } : null);
      }
    } catch (err) {
      setError('Error al cargar actuaciones');
    } finally {
      setLoading(false);
    }
  };

  const removeFromWatchlist = async (id: string | number) => {
    console.log("[1. DELETE CLICK TRIGGERED]", { id, type: typeof id });
    
    if (!userProfile?.firmId || !canManage) {
      console.error("[ERROR] No hay permisos o falta firmId", { userProfile, canManage });
      return;
    }
    
    const docId = id.toString().trim();
    const firmId = userProfile.firmId.trim();
    console.log("[2. DATA PREPARED]", { docId, firmId });
    
    // Mostramos el estado actual antes de filtrar
    console.log("[3. WATCHLIST BEFORE FILTER]", watchlist.map(i => i.idProceso));

    try {
      setLoading(true);
      const docRef = doc(db, 'firms', firmId, 'watchlist', docId);
      console.log("[4. FIRING FIREBASE DELETE]", docRef.path);
      
      // Intentar borrar en backend
      await deleteDoc(docRef);
      console.log("[5. FIREBASE DELETE SUCCESS]");

      // Aplicar filtro local para feedback inmediato
      const filtered = watchlist.filter(item => item.idProceso.toString() !== docId);
      console.log("[6. WATCHLIST AFTER FILTER]", filtered.map(i => i.idProceso));
      
      console.log("[7. EXECUTING setWatchlist]");
      setWatchlist(filtered);
      
      if (activeProcess?.idProceso?.toString() === docId) {
        console.log("[8. CLEARING ACTIVE PROCESS]");
        setActiveProcess(null);
        setView('dashboard');
      }
      
    } catch (err: any) {
      console.error("[FATAL ERROR] Fallo en borrado Firebase:", err);
    } finally {
      setLoading(false);
      console.log("[9. DELETE FLOW FINISHED]");
    }
  };

  const updateProcessNote = async (id: string | number, note: string) => {
    if (!userProfile?.firmId) return;
    try {
      const sanitized = sanitizeFirestore({ privateNote: note });
      await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString()), sanitized, { merge: true });
      if (activeProcess?.idProceso === id) {
        setActiveProcess({ ...activeProcess, privateNote: note });
      }

      const targetProc = watchlist.find(p => p.idProceso.toString() === id.toString());
      const radicValue = targetProc?.radicacion || id.toString();
      const userName = userProfile.nombre || 'Un colaborador';

      await addDoc(collection(db, 'firms', userProfile.firmId, 'notifications'), {
        message: `${userName} agregó/actualizó una nota en el expediente ${radicValue}`,
        type: 'note_added',
        createdAt: serverTimestamp(),
        readBy: [],
        refId: id.toString(),
        radicacion: radicValue
      });

      // DISPENSAR NOTIFICACIÓN POR CORREO ELECTRÓNICO
      // Obtener todos los miembros de la firma para determinar destinatarios de email
      const usersSnap = await getDocs(query(collection(db, 'users'), where('firmId', '==', userProfile.firmId)));
      const firmMembers = usersSnap.docs.map(docSnap => ({ uid: docSnap.id, ...docSnap.data() })) as any[];

      // Filtrar destinatarios:
      // - Colaboradores asignados específicamente (lista allowedUsers del expediente)
      // - El dueño (rol DUENO) para estar al tanto
      // - Excluyendo al autor de la nota para no duplicar correos
      const allowedUsersSet = new Set(targetProc?.allowedUsers || []);
      const recipients = firmMembers.filter(member => {
        if (member.uid === userProfile.uid) return false;
        const isAssigned = allowedUsersSet.has(member.uid);
        const isOwner = member.role === 'DUENO';
        return isAssigned || isOwner;
      });

      // Enviar correos en paralelo
      recipients.forEach(rec => {
        if (!rec.email) return;
        const emailSubject = `Nueva nota en expediente: ${radicValue}`;
        const mailBodyHtml = `
          <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
            <h2 style="color: #2563eb; font-size: 18px; font-weight: bold; margin-bottom: 16px;">Hola, ${rec.nombre || 'Colaborador'}</h2>
            <p><strong>${userName}</strong> ha agregado/actualizó una nota interna en el expediente <strong>${radicValue}</strong> en la plataforma Legalicorp.</p>
            
            <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; border-radius: 4px; padding: 16px; margin: 20px 0;">
              <p style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #64748b; letter-spacing: 0.1em;"><strong>Nota de la firma:</strong></p>
              <p style="margin: 0; font-style: italic; color: #1e293b;">"${note}"</p>
            </div>

            <div style="margin: 20px 0; font-size: 13px; color: #475569;">
              <p style="margin: 0 0 4px 0;"><strong>Expediente:</strong> ${radicValue}</p>
              ${targetProc?.customSubtitle ? `<p style="margin: 0 0 4px 0;"><strong>Referencia/Subtítulo:</strong> ${targetProc.customSubtitle}</p>` : ''}
              <p style="margin: 0;"><strong>Clase de Proceso:</strong> ${targetProc?.data?.claseProceso || 'Manual'}</p>
            </div>

            <p>Puedes ingresar al sistema para ver más detalles.</p>
            
            <p style="font-size: 12px; color: #64748b; margin-top: 32px; border-t: 1px solid #e2e8f0; padding-top: 16px;">
              © 2026 Legalicorp • Sistema de control e información penal, laboral, civil y administrativa.
            </p>
          </div>
        `;

        fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: rec.email,
            subject: emailSubject,
            htmlText: mailBodyHtml,
            plainText: `Hola ${rec.nombre || 'Colaborador'}, ${userName} ha agregado una nota al expediente ${radicValue}: "${note}"`
          })
        })
          .then(res => res.json())
          .then(data => console.log(`[EMAIL NOTE NOTIFY SUCCESS to ${rec.email}]`, data))
          .catch(err => console.error(`[EMAIL NOTE NOTIFY ERROR to ${rec.email}]`, err));
      });

    } catch (err) {
      console.error("Error updating note:", err);
      setNotification({ message: 'Error al guardar la nota.', type: 'error' });
    }
  };

  const updateProcessVisibility = async (id: string | number, isVisible: boolean) => {
    if (!userProfile?.firmId) return;
    try {
      const sanitized = sanitizeFirestore({ isVisibleToMembers: isVisible });
      await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString()), sanitized, { merge: true });
      if (activeProcess?.idProceso === id) {
        setActiveProcess({ ...activeProcess, isVisibleToMembers: isVisible });
      }
      // Actualizar en el estado local de la lista
      setWatchlist(prev => prev.map(item => item.idProceso === id ? { ...item, isVisibleToMembers: isVisible } : item));
    } catch (err) {
      console.error("Error updating visibility:", err);
      setNotification({ message: 'Error al cambiar la visibilidad.', type: 'error' });
    }
  };

  const updateProcessCategory = async (id: string | number, category: string) => {
    if (!userProfile?.firmId) return;
    try {
      const sanitized = sanitizeFirestore({ categoria: category });
      await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString()), sanitized, { merge: true });
      if (activeProcess?.idProceso === id) {
        setActiveProcess({ ...activeProcess, categoria: category });
      }
      // Actualizar en el estado local de la lista
      setWatchlist(prev => prev.map(item => item.idProceso === id ? { ...item, categoria: category } : item));
      setNotification({ message: `Categoría cambiada a ${category}`, type: 'success' });

      const targetProc = watchlist.find(p => p.idProceso.toString() === id.toString());
      const radicValue = targetProc?.radicacion || id.toString();
      const userName = userProfile.nombre || 'Un colaborador';

      await addDoc(collection(db, 'firms', userProfile.firmId, 'notifications'), {
        message: `${userName} asignó la etiqueta/categoría "${category}" al expediente ${radicValue}`,
        type: 'tag_updated',
        createdAt: serverTimestamp(),
        readBy: [],
        refId: id.toString(),
        radicacion: radicValue
      });
    } catch (err) {
      console.error("Error updating category:", err);
      setNotification({ message: 'Error al actualizar la categoría del proceso', type: 'error' });
    }
  };

  const updateProcessSubtitle = async (id: string | number, subtitle: string) => {
    if (!userProfile?.firmId) return;
    try {
      const sanitized = sanitizeFirestore({ customSubtitle: subtitle });
      await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString()), sanitized, { merge: true });
      if (activeProcess?.idProceso === id) {
        setActiveProcess({ ...activeProcess, customSubtitle: subtitle });
      }
      setWatchlist(prev => prev.map(item => item.idProceso === id ? { ...item, customSubtitle: subtitle } : item));
    } catch (err) {
      console.error("Error updating custom subtitle:", err);
      setNotification({ message: 'Error al actualizar el subtítulo de este expediente', type: 'error' });
    }
  };

  const toggleProcessFavorite = async (id: string | number, currentFav: boolean) => {
    if (!userProfile?.firmId) return;
    try {
      const sanitized = sanitizeFirestore({ favorito: !currentFav });
      await setDoc(doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString()), sanitized, { merge: true });
      if (activeProcess?.idProceso === id) {
        setActiveProcess({ ...activeProcess, favorito: !currentFav });
      }
      setWatchlist(prev => prev.map(item => item.idProceso === id ? { ...item, favorito: !currentFav } : item));
      setNotification({ message: !currentFav ? 'Expediente añadido a favoritos ✨' : 'Expediente removido de favoritos', type: 'success' });
    } catch (err) {
      console.error("Error updating favorite status:", err);
      setNotification({ message: 'Error al actualizar favoritos', type: 'error' });
    }
  };

  const reloadProcessDataInternalSync = async (item: WatchlistItem) => {
    if (!userProfile?.firmId) return;

    if (item.data?.tipoProceso === 'Manual') {
      const updatedDate = new Date().toISOString();
      const docRef = doc(db, 'firms', userProfile.firmId, 'watchlist', item.idProceso.toString());
      await setDoc(docRef, {
        lastUpdate: updatedDate,
        updatedAt: serverTimestamp()
      }, { merge: true });
      return;
    }

    const cleanRad = item.radicacion.trim().replace(/\D/g, "");
    try {
      const resp = await axios.get(`/api/search?radicacion=${cleanRad}`);
      const data = resp.data;

      if (data.procesos?.length > 0) {
        const proceso = data.procesos[0];
        const detailInfo = data.detalleExpediente || data.informacionScraped;
        const newLastUpdate = proceso.fechaUltimaActuacion || item.lastUpdate;
        
        let hasNew = false;
        if (item.lastUpdate && item.lastUpdate !== newLastUpdate) {
          hasNew = true;
        }

        const docRef = doc(db, 'firms', userProfile.firmId, 'watchlist', item.idProceso.toString());
        const updatedFields: any = {
          lastUpdate: newLastUpdate,
          hasNewActions: hasNew,
          updatedAt: serverTimestamp()
        };

        if (detailInfo) {
          updatedFields.data = {
            ...item.data,
            ...proceso,
            detailInfo: detailInfo
          };
        }

        const sanitized = sanitizeFirestore(updatedFields);
        await setDoc(docRef, sanitized, { merge: true });

        if (hasNew) {
          await addDoc(collection(db, 'firms', userProfile.firmId, 'notifications'), {
            message: `¡Nueva actuación judicial detectada en el expediente ${item.radicacion}!`,
            type: 'court_act',
            createdAt: serverTimestamp(),
            readBy: [],
            refId: item.idProceso.toString(),
            radicacion: item.radicacion
          });
        }
      }
    } catch (err) {
      console.error(`Error in reloadProcessDataInternalSync for rad: ${item.radicacion}:`, err);
    }
  };

  const reloadProcessData = async (id: string | number) => {
    if (!userProfile?.firmId) return;
    const target = watchlist.find(p => p.idProceso.toString() === id.toString());
    if (!target) return;

    const todayStr = new Date().toDateString();

    // Check Free Plan manual reload limit (max once a day per process)
    const isFreePlan = (userProfile?.membership || 'free') === 'free';
    if (isFreePlan) {
      if (target.lastReloadedDate === todayStr) {
        const msg = 'Límite del Plan Free: Este expediente ya fue actualizado hoy. Solo se permite 1 actualización manual diaria por expediente en el Plan Free. Actualice su plan para tener consultas ilimitadas.';
        setError(msg);
        setNotification({ message: msg, type: 'error' });
        return;
      }
    }

    // Check Premium Plan manual reload limit (max 25 updates daily overall)
    const isPremium = userProfile?.membership === 'premium';
    if (isPremium) {
      const currentResetDate = userProfile.manualReloadsResetDate || '';
      let currentCount = userProfile.manualReloadsToday || 0;
      
      if (currentResetDate === todayStr && currentCount >= 25) {
        const msg = 'Límite de Actualizaciones: Has alcanzado tu límite diario de 25 actualizaciones manuales en tu Plan Premium. Actualiza tu Plan a Business para tener actualizaciones ilimitadas.';
        setError(msg);
        setNotification({ message: msg, type: 'error' });
        return;
      }
    }

    setLoading(true);
    setNotification(null);
    try {
      await reloadProcessDataInternalSync(target);
      
      const docRef = doc(db, 'firms', userProfile.firmId, 'watchlist', id.toString());
      // Save last reloaded date to enforce the free single daily update limit
      await setDoc(docRef, { lastReloadedDate: todayStr }, { merge: true });
      
      if (isPremium && fbUser) {
        const currentResetDate = userProfile.manualReloadsResetDate || '';
        let currentCount = userProfile.manualReloadsToday || 0;
        if (currentResetDate !== todayStr) {
          currentCount = 0;
        }
        const updatedCount = currentCount + 1;
        const updatedFields = {
          manualReloadsResetDate: todayStr,
          manualReloadsToday: updatedCount
        };
        await setDoc(doc(db, 'users', fbUser.uid), updatedFields, { merge: true });
        setUserProfile({
          ...userProfile,
          ...updatedFields
        });
      }

      const freshSnap = await getDoc(docRef);
      if (freshSnap.exists()) {
        const freshData = freshSnap.data();
        const mergedActive = {
          ...target,
          ...freshData,
          idProceso: id.toString(),
          addedAt: freshData.addedAt?.toDate?.()?.toISOString() || freshData.addedAt
        } as WatchlistItem;
        
        setActiveProcess(mergedActive);
        
        const detailInfo = freshData.data?.detailInfo;
        if (detailInfo?.actuaciones) {
          setActuaciones(detailInfo.actuaciones);
        } else {
          try {
            const actResp = await axios.get(`/api/details/${id}`);
            setActuaciones(actResp.data.actuaciones || []);
          } catch (e) {
            console.error("Error direct loading actuaciones:", e);
          }
        }
      }

      setNotification({ message: `Proceso actualizado en tiempo real con éxito.`, type: 'success' });
    } catch (err: any) {
      console.error("Error during reload:", err);
      setNotification({ message: `Error al actualizar expediente: ${err.message}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const runAutoChronologicalUpdate = async () => {
    if (watchlist.length === 0 || !userProfile?.firmId) return;

    // Block automatic reloads on Free tier
    const isFreePlan = (userProfile?.membership || 'free') === 'free';
    if (isFreePlan) {
      const msg = 'Sincronización Automática desactivada: El Plan Free no incluye actualizaciones automáticas periódicas. Actualice su plan para activar esta funcionalidad.';
      setNotification({ message: msg, type: 'error' });
      return;
    }
    
    // Sort from most recent to oldest
    const sorted = [...watchlist].sort((a, b) => {
      const dateA = a.addedAt ? new Date(a.addedAt).getTime() : 0;
      const dateB = b.addedAt ? new Date(b.addedAt).getTime() : 0;
      return dateB - dateA; // Most recent to oldest
    });

    setAutoSyncStatus({
      inProgress: true,
      total: sorted.length,
      current: 0,
      currentItemName: ''
    });

    console.log("[AUTO CHRONO SYNC STARTED] items sorted recently to oldest:", sorted.map(i => i.radicacion));

    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      setAutoSyncStatus({
        inProgress: true,
        total: sorted.length,
        current: i + 1,
        currentItemName: item.radicacion
      });

      try {
        await reloadProcessDataInternalSync(item);
      } catch (err) {
        console.error(`Error updating item ${item.radicacion} during auto sync:`, err);
      }
      
      await new Promise(r => setTimeout(r, 2000));
    }

    setAutoSyncStatus(null);
    setNotification({
      message: `¡Actualización automática completada! Se procesaron ${sorted.length} expedientes del más reciente al más antiguo.`,
      type: 'success'
    });
  };

  // --- Daily Automatic Sync Chronological Orchestrator ---
  useEffect(() => {
    if (!userProfile?.firmId || watchlist.length === 0 || (userProfile?.membership || 'free') === 'free') return;

    const checkAutoSync = async () => {
      const configuredHour = Number(userProfile.autoUpdateHour !== undefined ? userProfile.autoUpdateHour : 5);
      const currentHour = new Date().getHours();
      
      if (currentHour >= configuredHour) {
        const todayStr = new Date().toLocaleDateString('es-CO');
        const syncStorageKey = `last_daily_sync_date_${userProfile.firmId}`;
        const lastSyncDate = localStorage.getItem(syncStorageKey);
        
        if (lastSyncDate !== todayStr) {
          console.log(`[AUTO SYNC TRIGGER] Today: ${todayStr}, Hour: ${currentHour}, Target: ${configuredHour}. Initiating!`);
          localStorage.setItem(syncStorageKey, todayStr);
          await runAutoChronologicalUpdate();
        }
      }
    };

    checkAutoSync();

    const interval = setInterval(checkAutoSync, 60000);
    return () => clearInterval(interval);
  }, [userProfile?.firmId, watchlist.length, userProfile?.autoUpdateHour]);

  const markAsRead = async (notifId: string) => {
    if (!fbUser?.uid || !userProfile?.firmId) return;
    try {
      const notifRef = doc(db, 'firms', userProfile.firmId, 'notifications', notifId);
      const notifDoc = notifications.find(n => n.id === notifId);
      if (notifDoc) {
        const readBy = notifDoc.readBy || [];
        if (!readBy.includes(fbUser.uid)) {
          await setDoc(notifRef, { readBy: [...readBy, fbUser.uid] }, { merge: true });
        }
      }
    } catch (e) {
      console.error("Error marking notification as read:", e);
    }
  };

  const markAllAsRead = async () => {
    if (!fbUser?.uid || !userProfile?.firmId) return;
    try {
      const unread = notifications.filter(n => !n.readBy?.includes(fbUser.uid));
      const promises = unread.map(async (n) => {
        const notifRef = doc(db, 'firms', userProfile.firmId, 'notifications', n.id);
        const readBy = n.readBy || [];
        return setDoc(notifRef, { readBy: [...readBy, fbUser.uid] }, { merge: true });
      });
      await Promise.all(promises);
    } catch (e) {
      console.error("Error marking all read:", e);
    }
  };

  const toggleTheme = async () => {
    if (!fbUser || !userProfile) return;
    const newTheme = userProfile.theme === 'dark' ? 'light' : 'dark';
    try {
      await setDoc(doc(db, 'users', fbUser.uid), { theme: newTheme }, { merge: true });
      setUserProfile({ ...userProfile, theme: newTheme });
    } catch (err) {
      console.error("Error toggling theme:", err);
    }
  };

  const summarizeLastAction = async () => {
    if (actuaciones.length === 0) return;
    setSummarizing(true);
    try {
      const last = actuaciones[0];
      const resp = await axios.post('/api/summarize', { text: `Actuación: ${last.actuacion}. Anotación: ${last.anotacion}` });
      setSummary(resp.data.summary);
    } catch {
      setSummary("Error al generar resumen.");
    } finally {
      setSummarizing(false);
    }
  };

  const addCalendarEvent = async (event: Omit<CalendarEvent, 'id'>) => {
    if (!userProfile?.firmId) return;
    try {
      const eventData = sanitizeFirestore({
        ...event,
        createdBy: fbUser?.uid,
        createdAt: serverTimestamp()
      });
      await addDoc(collection(db, 'firms', userProfile.firmId, 'events'), eventData);
      setNotification({ message: 'Evento añadido al calendario', type: 'success' });
    } catch (err: any) {
      setNotification({ message: `Error al añadir evento: ${err.message}`, type: 'error' });
    }
  };

  const removeCalendarEvent = async (id: string) => {
    if (!userProfile?.firmId) return;
    try {
      await deleteDoc(doc(db, 'firms', userProfile.firmId, 'events', id));
      setNotification({ message: 'Evento eliminado', type: 'success' });
    } catch (err: any) {
      setNotification({ message: `Error al eliminar: ${err.message}`, type: 'error' });
    }
  };

  const canManage = userProfile?.role === 'DUENO';

  // --- Render Logic ---
  if (authLoading) return <div className="h-screen flex items-center justify-center bg-slate-900"><Loader2 className="animate-spin text-blue-600" /></div>;
  if (view === 'landing') return (
    <>
      <Landing onEnter={() => setView('auth')} />
      <CookieBanner />
    </>
  );
  if (view === 'auth') return (
    <>
      <Auth 
        authMode={authMode} setAuthMode={setAuthMode}
        showPassword={showPassword} setShowPassword={setShowPassword}
        error={error} loading={loading} handleSubmit={handleAuth}
        newUser={newUser} setNewUser={setNewUser} onGoBack={() => setView('landing')}
        onResetPassword={handleResetPassword}
      />
      <CookieBanner />
    </>
  );

  const isDark = userProfile?.theme === 'dark';

  const combinedNotifications = [
    ...watchlist.filter(i => i.hasNewActions).map(item => {
      let parsedDate = new Date();
      if (item.lastUpdate) {
        try {
          parsedDate = new Date(item.lastUpdate);
          if (isNaN(parsedDate.getTime())) {
            parsedDate = new Date();
          }
        } catch (e) {
          parsedDate = new Date();
        }
      }
      return {
        id: `court-${item.idProceso}`,
        message: `¡Nueva actuación detectada en el expediente ${item.radicacion}!`,
        type: 'court_act' as const,
        createdAt: parsedDate,
        itemRef: item,
        isSystem: false,
        isUnread: true
      };
    }),
    ...notifications.map(n => ({
      id: n.id,
      message: n.message,
      type: n.type,
      createdAt: n.createdAt,
      notifRef: n,
      isSystem: true,
      isUnread: fbUser?.uid ? !n.readBy?.includes(fbUser.uid) : true
    }))
  ];

  combinedNotifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const totalUnreadCount = combinedNotifications.filter(x => x.isUnread).length;

  return (
    <div className={`flex h-screen w-full overflow-hidden transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Sistema de Notificaciones Flotantes */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -100, x: '-50%' }}
            animate={{ opacity: 1, y: 20, x: '-50%' }}
            exit={{ opacity: 0, y: -100, x: '-50%' }}
            className={`fixed top-0 left-1/2 -translate-x-1/2 z-[9999] min-w-[320px] max-w-[90vw] p-4 rounded-2xl shadow-2xl border flex items-center gap-4 transition-all ${
              notification.type === 'error' 
                ? (isDark ? 'bg-red-950/90 border-red-500/50 text-red-200' : 'bg-red-600 border-red-700 text-white')
                : (isDark ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200' : 'bg-emerald-600 border-emerald-700 text-white')
            }`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${notification.type === 'error' ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>
              {notification.type === 'error' ? <Bell className="w-6 h-6" /> : <ShieldCheck className="w-6 h-6" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold leading-tight uppercase tracking-wide">{notification.type === 'error' ? 'Error de Validación' : 'Operación Exitosa'}</p>
              <p className="text-xs opacity-90 mt-0.5">{notification.message}</p>
            </div>
            <button 
              onClick={() => setNotification(null)}
              className="p-1 hover:bg-white/10 rounded-lg transition-colors"
            >
              <Loader2 className="w-4 h-4 rotate-45" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Sidebar 
        view={view} setView={(v) => { setView(v); setActiveProcess(null); if (v === 'search') setManualMode(false); if (v !== 'calendar') setCalendarInitialDate(null); }}
        watchlist={watchlist} activeProcess={activeProcess} loadDetails={loadDetails}
        removeFromWatchlist={removeFromWatchlist} canManage={canManage} userProfile={userProfile}
        onToggleTheme={toggleTheme}
      />

      <main className={`flex-1 flex flex-col overflow-hidden ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <header className={`h-16 border-b flex items-center justify-between px-8 shrink-0 relative z-50 print:hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-4 w-1/2">
            {canManage ? (
              <div className="relative w-full max-w-md">
                <input 
                  placeholder="Consultar radicado..." 
                  value={radicacion} onChange={(e) => setRadicacion(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && searchProcess()}
                  className={`w-full rounded-lg py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500 font-mono ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-100 border-transparent text-slate-900'}`}
                />
                <SearchIcon className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400">
                <Building className="w-5 h-5" />
                <span className="text-sm font-bold uppercase tracking-widest">{userProfile?.empresa}</span>
              </div>
            )}
            {error && <span className="text-[10px] text-red-500 font-bold leading-tight max-w-[200px] break-words">{error}</span>}
          </div>
          <div className="flex items-center gap-6">
            {canManage && (
              <button 
                onClick={searchProcess} disabled={loading || radicacion.length < 23}
                className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-800 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>Consultar</span>
              </button>
            )}
            {!canManage && <div className={`text-[10px] font-bold px-3 py-2 rounded-lg uppercase tracking-widest border ${isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>Modo Consulta</div>}
            
            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 rounded-xl transition-all hover:bg-blue-600/10 group"
              >
                <Bell className={`w-6 h-6 transition-colors ${isNotificationsOpen ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-500'}`} />
                {totalUnreadCount > 0 && (
                  <>
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-600 text-white rounded-full text-[9px] font-black border-2 border-white dark:border-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(239,68,68,0.7)] z-10 select-none">
                      {totalUnreadCount}
                    </span>
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full animate-ping opacity-75" />
                  </>
                )}
              </button>

              <AnimatePresence>
                {isNotificationsOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className={`absolute right-0 mt-2 w-80 rounded-3xl shadow-2xl z-50 overflow-hidden border ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-100 text-slate-900'}`}
                    >
                      <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-sans">Notificaciones</span>
                          <span className="text-[9px] text-slate-400 font-bold">{totalUnreadCount} nuevas / sin leer</span>
                        </div>
                        {totalUnreadCount > 0 && (
                          <button 
                            onClick={() => markAllAsRead()}
                            className="text-[9px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Check className="w-3 h-3 text-blue-600" />
                            <span>Marcar Leídas</span>
                          </button>
                        )}
                      </div>
                      <div className="max-h-96 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/50">
                        {combinedNotifications.length === 0 ? (
                          <div className="p-8 text-center space-y-3">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                               <Bell className="w-6 h-6" />
                            </div>
                            <p className="text-[11px] font-medium text-slate-400">No hay notificaciones por el momento.</p>
                          </div>
                        ) : (
                          combinedNotifications.map((item) => {
                            let iconEl = <Plus className="w-4 h-4 text-blue-500" />;
                            if (item.type === 'collaborator_created') {
                              iconEl = <UserPlus className="w-4 h-4 text-indigo-500" />;
                            } else if (item.type === 'collaborator_first_login') {
                              iconEl = <ShieldCheck className="w-4 h-4 text-emerald-500" />;
                            } else if (item.type === 'note_added') {
                              iconEl = <FileText className="w-4 h-4 text-amber-500" />;
                            } else if (item.type === 'tag_updated') {
                              iconEl = <Settings className="w-4 h-4 text-purple-500" />;
                            } else if (item.type === 'court_act') {
                              iconEl = <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />;
                            }

                            return (
                              <div 
                                key={`notif-${item.id}`}
                                onClick={async () => {
                                  if (item.isSystem) {
                                    await markAsRead(item.id);
                                    if (item.type === 'note_added' || item.type === 'tag_updated') {
                                      const targetProc = watchlist.find(p => p.idProceso.toString() === item.notifRef.refId?.toString());
                                      if (targetProc) {
                                        loadDetails(targetProc);
                                      }
                                    } else if (item.type === 'collaborator_created' || item.type === 'collaborator_first_login') {
                                      if (canManage) {
                                        setView('admin_management');
                                      }
                                    }
                                  } else {
                                    loadDetails(item.itemRef);
                                  }
                                  setIsNotificationsOpen(false);
                                }}
                                className={`p-4 cursor-pointer transition-all flex gap-3 ${
                                  item.isUnread 
                                    ? 'bg-blue-500/5 dark:bg-blue-500/10 hover:bg-blue-500/10 border-l-[3px] border-blue-600' 
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/10'
                                }`}
                              >
                                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                  {iconEl}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className={`text-[11px] font-bold ${item.isUnread ? 'text-blue-600 font-black' : (isDark ? 'text-slate-350 font-medium' : 'text-slate-700 font-medium')}`}>{item.message}</p>
                                  <div className="flex items-center gap-1.5 mt-1 text-slate-400">
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    <span className="text-[9px] font-bold uppercase tracking-wider">
                                      {item.createdAt.toLocaleDateString('es-CO')} {item.createdAt.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/30">
                         <button 
                          onClick={() => { setView('processes'); setIsNotificationsOpen(false); }}
                          className="w-full py-2 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-blue-600 transition-colors"
                         >
                           Ver todos los procesos
                         </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button 
              onClick={handleLogout}
              className={`p-2 rounded-xl transition-all flex items-center gap-1.5 border hover:scale-[1.02] cursor-pointer ${
                isDark 
                  ? 'border-slate-800 hover:bg-red-500/10 text-slate-400 hover:text-red-400 bg-slate-900/40' 
                  : 'border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-650 bg-slate-50/50'
              }`}
              title="Cerrar Sesión Rápidamente"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-widest">Cerrar Sesión</span>
            </button>
          </div>
        </header>

        <div className={`flex-1 overflow-hidden flex flex-col ${isDark ? 'bg-slate-950' : 'bg-white'}`}>
          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <Dashboard 
                watchlist={watchlist} 
                userProfile={userProfile} 
                loadDetails={loadDetails} 
                onSearch={() => setView('search')} 
                onViewAll={() => setView('processes')}
                canManage={canManage}
                onRemove={removeFromWatchlist}
                onToggleFavorite={toggleProcessFavorite}
                mode="home"
                calendarEvents={calendarEvents}
                onSelectFutureEvent={(date) => {
                  setCalendarInitialDate(date);
                  setView('calendar');
                }}
                onTriggerAutoSync={runAutoChronologicalUpdate}
                autoSyncStatus={autoSyncStatus}
              />
            )}
            {view === 'processes' && (
              <Dashboard 
                watchlist={watchlist} 
                userProfile={userProfile} 
                loadDetails={loadDetails} 
                onSearch={() => setView('search')} 
                canManage={canManage}
                onRemove={removeFromWatchlist}
                onToggleFavorite={toggleProcessFavorite}
                mode="all"
                calendarEvents={calendarEvents}
                onSelectFutureEvent={(date) => {
                  setCalendarInitialDate(date);
                  setView('calendar');
                }}
                radicacion={radicacion}
                setRadicacion={setRadicacion}
                procesoCategoria={procesoCategoria}
                setProcesoCategoria={setProcesoCategoria}
                onDirectSearch={searchProcess}
                manualMode={manualMode}
                setManualMode={setManualMode}
                manualData={manualData}
                setManualData={setManualData}
                addManual={addManual}
                loading={loading}
                error={error}
                onTriggerAutoSync={runAutoChronologicalUpdate}
                autoSyncStatus={autoSyncStatus}
              />
            )}
            {view === 'search' && (
              <Search 
                radicacion={radicacion} setRadicacion={setRadicacion} onSearch={searchProcess}
                manualMode={manualMode} setManualMode={setManualMode} manualData={manualData} setManualData={setManualData}
                addManual={addManual} loading={loading} error={error} onBack={() => setView('dashboard')}
                theme={userProfile?.theme}
              />
            )}
            {(view === 'details' && activeProcess) && (
              <ProcessDetail 
                activeProcess={activeProcess} 
                actuaciones={actuaciones} 
                loading={loading} 
                summarizing={summarizing} 
                summary={summary} 
                onBack={() => { setView('dashboard'); setActiveProcess(null); }} 
                onSummarize={summarizeLastAction}
                onUpdateNote={updateProcessNote}
                onToggleVisibility={updateProcessVisibility}
                onUpdateCategory={updateProcessCategory}
                onRemove={removeFromWatchlist}
                onToggleFavorite={toggleProcessFavorite}
                canManage={canManage}
                theme={userProfile?.theme}
                userProfile={userProfile}
                onReloadProcess={reloadProcessData}
                onUpdateSubtitle={updateProcessSubtitle}
              />
            )}
            {view === 'profile' && userProfile && (
              <Profile 
                userProfile={userProfile} onLogout={handleLogout} 
                registerEmployee={registerEmployee} employeeData={employeeData} 
                setEmployeeData={setEmployeeData} creatingEmployee={creatingEmployee} 
                canManage={canManage} showPassword={showPassword} setShowPassword={setShowPassword} 
                onUpdateProfile={updateProfile}
              />
            )}
            {view === 'support' && <Support fbUser={fbUser} userProfile={userProfile} onSuccess={() => setView('dashboard')} />}
            {view === 'calendar' && (
              <CalendarView 
                watchlist={watchlist} 
                userProfile={userProfile} 
                events={calendarEvents}
                onAddEvent={addCalendarEvent}
                onRemoveEvent={removeCalendarEvent}
                onSelectProcess={loadDetails}
                initialSelectedDate={calendarInitialDate}
              />
            )}
            {view === 'admin_management' && (
              <AdminManagement 
                userProfile={userProfile} 
                watchlist={watchlist} 
                isDark={isDark} 
              />
            )}
            {view === 'super_admin' && (
              <SuperAdminPanel 
                userProfile={userProfile} 
                isDark={isDark} 
              />
            )}
          </AnimatePresence>

          <footer className={`mt-auto py-3 px-8 border-t flex items-center justify-between shrink-0 print:hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">© 2026 Legalicorp by Oscar Torres</p>
            <div className={`px-3 py-1 rounded-full border ${isDark ? 'bg-blue-900/20 border-blue-900/30' : 'bg-blue-50 border-blue-100'}`}>
              <span className="text-[10px] text-blue-600 font-black tracking-tighter uppercase">Vers. Beta 1.1</span>
            </div>
          </footer>
        </div>
      </main>

      {(userProfile && userProfile.needsOnboarding) && (
        <OnboardingModal 
          userProfile={userProfile}
          onSave={updateProfile}
          onLogout={handleLogout}
        />
      )}

      {autoSyncStatus && (
        <div className="fixed bottom-24 right-8 z-[9990] max-w-sm w-full bg-slate-900 border border-blue-500/30 text-white rounded-3xl p-5 shadow-2xl flex items-center gap-4 animate-pulse">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-blue-400">Actualización en Curso</p>
            <p className="text-xs font-bold truncate mt-1">Sincronizando {autoSyncStatus.currentItemName}</p>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div 
                className="bg-blue-500 h-full rounded-full transition-all duration-300" 
                style={{ width: `${(autoSyncStatus.current / autoSyncStatus.total) * 100}%` }}
              />
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono font-bold text-slate-400">{autoSyncStatus.current}/{autoSyncStatus.total}</span>
          </div>
        </div>
      )}

      <CookieBanner />
    </div>
  );
}
