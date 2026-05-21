import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Briefcase, Phone, MapPin, Loader2, LogOut, CheckCircle2 } from 'lucide-react';
import { UserProfile } from '../types';

interface OnboardingModalProps {
  userProfile: UserProfile;
  onSave: (fields: Partial<UserProfile>) => Promise<void>;
  onLogout: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  userProfile,
  onSave,
  onLogout
}) => {
  const [nombre, setNombre] = useState(userProfile.nombre || '');
  const [cargo, setCargo] = useState(userProfile.cargo || '');
  const [celular, setCelular] = useState(userProfile.celular || '');
  const [ciudad, setCiudad] = useState(userProfile.ciudad || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !cargo.trim() || !celular.trim() || !ciudad.trim()) {
      setError('Por favor complete todos los campos obligatorios.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSave({
        nombre: nombre.trim(),
        cargo: cargo.trim(),
        celular: celular.trim(),
        ciudad: ciudad.trim(),
        needsOnboarding: false
      });
    } catch (err: any) {
      setError(`Error al guardar los datos: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl shadow-blue-500/10 text-slate-100"
      >
        <div className="p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-blue-600/15 text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white">¡Bienvenido a la Plataforma!</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Estás ingresando de parte de <span className="font-bold text-slate-200">{userProfile.empresa}</span>. 
              Por favor completa e ingresa tus datos de contacto por primera vez.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold rounded-xl text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-blue-500" />
                Nombre Completo
              </label>
              <input
                required
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Juan Andrés Pérez"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 text-white outline-none placeholder-slate-500 transition-all font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Briefcase className="w-3.5 h-3.5 text-blue-500" />
                Cargo u Ocupación
              </label>
              <input
                required
                type="text"
                value={cargo}
                onChange={(e) => setCargo(e.target.value)}
                placeholder="Ej. Dependiente Judicial, Paralegal, Abogado Auxiliar"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 text-white outline-none placeholder-slate-500 transition-all font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-blue-500" />
                  Número Celular
                </label>
                <input
                  required
                  type="tel"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  placeholder="Ej. +57 320 123 4567"
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 text-white outline-none placeholder-slate-500 transition-all font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-500" />
                  Ciudad
                </label>
                <input
                  required
                  type="text"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Bogotá D.C."
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500 text-white outline-none placeholder-slate-500 transition-all font-medium"
                />
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onLogout}
                className="w-full sm:w-1/3 py-3 border border-slate-800 bg-slate-900 text-slate-300 font-bold rounded-xl text-xs hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Cancelar y Salir
              </button>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-2/3 py-3 bg-blue-600 hover:bg-blue-700 transition-colors text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Guardando tu Perfil...
                  </>
                ) : (
                  "Guardar y Acceder"
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};
