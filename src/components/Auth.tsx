import React from 'react';
import { motion } from 'motion/react';
import { Shield, AlertCircle, User, Building, Briefcase, Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { UserRole } from '../types';

interface AuthProps {
  authMode: 'login' | 'register';
  setAuthMode: (mode: 'login' | 'register') => void;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  error: string | null;
  loading: boolean;
  handleSubmit: (e: React.FormEvent) => void;
  newUser: any;
  setNewUser: (user: any) => void;
  onGoBack: () => void;
  onResetPassword?: (email: string) => void;
}

export const Auth: React.FC<AuthProps> = ({
  authMode,
  setAuthMode,
  showPassword,
  setShowPassword,
  error,
  loading,
  handleSubmit,
  newUser,
  setNewUser,
  onGoBack,
  onResetPassword
}) => {
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [privacyAccepted, setPrivacyAccepted] = React.useState(false);
  const [showTermsModal, setShowTermsModal] = React.useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = React.useState(false);

  // Captcha anti-bots states
  const [captchaNum1, setCaptchaNum1] = React.useState(0);
  const [captchaNum2, setCaptchaNum2] = React.useState(0);
  const [captchaAnswer, setCaptchaAnswer] = React.useState('');
  const [captchaError, setCaptchaError] = React.useState<string | null>(null);

  const generateCaptcha = React.useCallback(() => {
    setCaptchaNum1(Math.floor(Math.random() * 9) + 1);
    setCaptchaNum2(Math.floor(Math.random() * 9) + 1);
    setCaptchaAnswer('');
    setCaptchaError(null);
  }, []);

  React.useEffect(() => {
    generateCaptcha();
  }, [authMode, generateCaptcha]);

  const handleLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sum = captchaNum1 + captchaNum2;
    if (parseInt(captchaAnswer, 10) !== sum) {
      setCaptchaError('Filtro anti-bots: Respuesta incorrecta. Vuelve a intentarlo.');
      generateCaptcha();
      return;
    }
    setCaptchaError(null);
    handleSubmit(e);
  };

  return (
    <div className="h-screen w-full flex bg-slate-900 overflow-hidden">
      <div className="hidden lg:flex lg:w-1/2 bg-blue-600 items-center justify-center p-12 text-white relative">
        <div className="relative z-10 space-y-6 max-w-lg">
          <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-3xl flex items-center justify-center mb-10">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight">Justi Alert</h1>
          <p className="text-xl text-blue-100 leading-relaxed">
            La plataforma de vigilancia judicial más avanzada para firmas de abogados y profesionales independientes.
          </p>
          <div className="grid grid-cols-2 gap-6 pt-10">
            <div className="space-y-2">
              <p className="text-3xl font-bold">24/7</p>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-200">Monitoreo</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-bold">100%</p>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-200">Automatizado</p>
            </div>
          </div>
        </div>
        <div className="absolute right-[-10%] bottom-[-10%] w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[100px]"></div>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-12 bg-white relative">
        <button 
          onClick={onGoBack}
          className="absolute top-8 left-8 flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-xs uppercase tracking-widest transition-colors"
        >
          <ArrowRight className="w-4 h-4 rotate-180" /> Volver al Inicio
        </button>
        
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-slate-900">
              {authMode === 'login' ? 'Bienvenido de nuevo' : 'Registra tu Firma'}
            </h2>
            <p className="text-slate-500 mt-2">
              {authMode === 'login' ? 'Ingresa tus credenciales para continuar' : 'Comienza a automatizar tu vigilancia judicial'}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}

          <form onSubmit={handleLocalSubmit} className="space-y-4">
            <div className="space-y-4">
              {authMode === 'register' && (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nombre del Dueño</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        placeholder="Oscar Pérez"
                        value={newUser.nombre}
                        onChange={e => setNewUser({...newUser, nombre: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Firma / Empresa</label>
                    <div className="relative">
                      <Building className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        placeholder="Pérez & Asociados"
                        value={newUser.empresa}
                        onChange={e => setNewUser({...newUser, empresa: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cargo</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        placeholder="Abogado Principal"
                        value={newUser.cargo}
                        onChange={e => setNewUser({...newUser, cargo: e.target.value})}
                      />
                    </div>
                  </div>
                </>
              )}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    required
                    type="email"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                    placeholder="ejemplo@firma.com"
                    value={newUser.email}
                    onChange={e => setNewUser({...newUser, email: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Contraseña</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    required
                    type={showPassword ? "text" : "password"}
                    className="w-full pl-10 pr-12 py-3 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                    placeholder="••••••••"
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {authMode === 'login' && (
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => onResetPassword && onResetPassword(newUser.email)}
                      className="text-xs font-bold text-slate-500 hover:text-blue-600 hover:underline transition-colors focus:outline-none"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                )}
              </div>

              {authMode === 'register' && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-start gap-3">
                    <input
                      id="checkbox-terms"
                      type="checkbox"
                      required
                      checked={termsAccepted}
                      onChange={e => setTermsAccepted(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <label htmlFor="checkbox-terms" className="text-xs text-slate-500 font-medium leading-tight select-none cursor-pointer">
                      Acepto los{" "}
                      <a 
                        href="#terms" 
                        onClick={e => { e.preventDefault(); setShowTermsModal(true); }}
                        className="text-blue-600 hover:underline font-bold"
                      >
                        términos y condiciones
                      </a>{" "}
                      de servicio.
                    </label>
                  </div>

                  <div className="flex items-start gap-3">
                    <input
                      id="checkbox-privacy"
                      type="checkbox"
                      required
                      checked={privacyAccepted}
                      onChange={e => setPrivacyAccepted(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <label htmlFor="checkbox-privacy" className="text-xs text-slate-500 font-medium leading-tight select-none cursor-pointer">
                      Acepto la{" "}
                      <a 
                        href="#privacy" 
                        onClick={e => { e.preventDefault(); setShowPrivacyModal(true); }}
                        className="text-blue-600 hover:underline font-bold"
                      >
                        política de datos
                      </a>{" "}
                      y privacidad.
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* CAPTCHA ANTI-BOTS */}
            <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Verificación de Seguridad</span>
                <button 
                  type="button" 
                  onClick={generateCaptcha} 
                  className="text-[9px] font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 transition-all"
                >
                  Cambiar suma 🔄
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white border border-slate-200/60 px-3 py-2 rounded-xl font-mono text-sm font-black text-slate-700 select-none shadow-sm flex items-center justify-center min-w-[120px]">
                  {captchaNum1} + {captchaNum2} =
                </div>
                <input
                  required
                  type="number"
                  placeholder="?"
                  value={captchaAnswer}
                  onChange={(e) => {
                    setCaptchaAnswer(e.target.value);
                    setCaptchaError(null);
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-center text-sm font-black text-slate-800 outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all placeholder:text-slate-300 shadow-sm"
                />
              </div>
              {captchaError && (
                <p className="text-[10px] text-red-500 font-bold leading-tight">{captchaError}</p>
              )}
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : (authMode === 'login' ? 'Entrar' : 'Crear Cuenta')}
            </button>
          </form>

          <div className="text-center pt-4">
            <button 
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
              className="text-sm font-bold text-blue-600 hover:underline"
            >
              {authMode === 'login' ? '¿No tienes una cuenta? Regístrate' : '¿Ya tienes una cuenta? Inicia sesión'}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Modal de Términos y Condiciones */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-100 flex flex-col">
            <div className="flex items-center gap-3 border-b pb-4 mb-4">
              <Shield className="w-6 h-6 text-blue-600 shrink-0" />
              <div>
                <h3 className="text-lg font-black text-slate-900 leading-tight">Términos y Condiciones del Servicio</h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Justi Alert • Control de Calidad</p>
              </div>
            </div>
            
            <div className="flex-1 space-y-4 text-xs text-slate-500 leading-relaxed overflow-y-auto max-h-[50vh] pr-2">
              <p className="font-semibold text-slate-800">1. Aceptación de los Términos</p>
              <p>
                Al registrarse y crear una cuenta en Justi Alert, usted y la firma de abogados que representa aceptan someterse íntegramente a los presentes Términos y Condiciones del Servicio. Si no está de acuerdo con alguna de estas condiciones, absténgase de hacer uso de la plataforma.
              </p>

              <p className="font-semibold text-slate-800">2. Naturaleza del Servicio y Extracción de Datos</p>
              <p>
                Justi Alert es un sistema automatizado de vigilancia judicial y alertas. La recolección de los datos de procesos se realiza de manera automatizada a través de herramientas pasivas de consulta pública basadas en los radicados provistos por el usuario. El usuario es responsable de la exactitud de los números de radicación ingresados.
              </p>

              <p className="font-semibold text-slate-800">3. Límites de Responsabilidad</p>
              <p>
                Dado que la información se sustrae de portales judiciales gubernamentales de carácter público, Justi Alert no se hace responsable por caídas temporales de los portales de origen, errores de transcripción en los juzgados, información incompleta en las páginas gubernamentales ni retrasos en la actualización proveniente de las fuentes primarias. La vigilancia prestada es un soporte tecnológico y no reemplaza el deber profesional del abogado del caso de consultar diariamente el portal judicial y los canales tradicionales.
              </p>

              <p className="font-semibold text-slate-800">4. Registro y Seguridad de la Cuenta</p>
              <p>
                Usted acepta mantener bajo estricta confidencialidad sus credenciales de acceso y es el único responsable de todas las actividades operadas dentro de su firma inscrita. Queda terminantemente prohibida cualquier actividad de reventa o hacking inverso de los flujos de extracción judicial.
              </p>

              <p className="font-semibold text-slate-800">5. Modificaciones del Servicio</p>
              <p>
                Justi Alert se reserva el derecho de modificar o discontinuar secciones de la plataforma para adaptar el scraper tecnológico a los recurrentes rediseños estructurales que sufra el portal de la Rama Judicial.
              </p>
            </div>

            <div className="flex gap-3 mt-6 border-t pt-4 shrink-0">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs uppercase tracking-widest transition-colors"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(true);
                  setShowTermsModal(false);
                }}
                className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-colors shadow-md shadow-blue-100 text-center"
              >
                Aceptar Términos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Política de Datos */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-100 flex flex-col">
            <div className="flex items-center gap-3 border-b pb-4 mb-4">
              <Shield className="w-6 h-6 text-green-600 shrink-0" />
              <div>
                <h3 className="text-lg font-black text-slate-900 leading-tight">Política de Tratamiento de Datos</h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Privacidad • Confidencialidad</p>
              </div>
            </div>
            
            <div className="flex-1 space-y-4 text-xs text-slate-500 leading-relaxed overflow-y-auto max-h-[50vh] pr-2">
              <p className="font-semibold text-slate-800">1. Compromiso de Justi Alert con su Privacidad</p>
              <p>
                Justi Alert garantiza la absoluta reserva de la información correspondiente a su firma, abogados colaboradores y la base de datos de los números de radicación que se encuentran bajo vigilancia activa.
              </p>

              <p className="font-semibold text-slate-800">2. Tratamiento de Datos Recolectados</p>
              <p>
                Los datos solicitados al momento del registro (Nombre, Cargo, Firma y Correo Electrónico) son utilizados estrictamente para:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Configuración del entorno empresarial multiusuario.</li>
                <li>Envío controlado de notificaciones en tiempo real sobre actualizaciones o autos emitidos en sus radicados vigilados.</li>
                <li>Generación de reportes periódicos y alertas de calendario.</li>
              </ul>

              <p className="font-semibold text-slate-800">3. Custodia y No Comercialización</p>
              <p>
                Los datos de los expedientes bajo vigilancia de su firma jamás serán comercializados, transferidos, publicados ni expuestos a terceros ajenos a las personas debidamente autorizadas dentro de la plataforma por el Dueño de la Cuenta de su Firma.
              </p>

              <p className="font-semibold text-slate-800">4. Derechos del Titular (Habeas Data)</p>
              <p>
                De acuerdo con las normativas vigentes sobre protección de datos personales, los usuarios pueden en cualquier momento solicitar el acceso, corrección, actualización o la erradicación total de su información personal y del historial de expedientes custodiados escribiendo directamente a nuestro sistema de soporte técnico, o eliminando de forma individual el proceso desde su panel de control del cliente.
              </p>
            </div>

            <div className="flex gap-3 mt-6 border-t pt-4 shrink-0">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs uppercase tracking-widest transition-colors"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrivacyAccepted(true);
                  setShowPrivacyModal(false);
                }}
                className="flex-1 py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs uppercase tracking-widest transition-colors shadow-md shadow-green-100 text-center"
              >
                Aceptar Política
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
