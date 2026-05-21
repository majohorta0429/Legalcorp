import React from 'react';
import { motion } from 'motion/react';
import { LifeBuoy, Send } from 'lucide-react';
import { serverTimestamp, addDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface SupportProps {
  fbUser: any;
  userProfile: any;
  onSuccess: () => void;
}

export const Support: React.FC<SupportProps> = ({
  fbUser,
  userProfile,
  onSuccess
}) => {
  const isDark = userProfile?.theme === 'dark';

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={`flex-1 p-8 overflow-y-auto transition-colors duration-300 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}
    >
      <div className="max-w-2xl mx-auto">
        <div className="mb-10 text-center">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <LifeBuoy className="w-8 h-8" />
          </div>
          <h1 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Soporte Técnico</h1>
          <p className="text-slate-500 max-w-md mx-auto">
            ¿Tienes algún problema o sugerencia? Envíanos un mensaje y nuestro equipo de desarrollo te contactará pronto.
          </p>
        </div>

        <form 
          onSubmit={async (e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const msg = {
              asunto: formData.get('asunto'),
              mensaje: formData.get('mensaje'),
              prioridad: formData.get('prioridad'),
              uid: fbUser?.uid,
              userEmail: userProfile?.email,
              firmId: userProfile?.firmId,
              createdAt: serverTimestamp()
            };
            
            try {
              await addDoc(collection(db, 'support_tickets'), msg);
              alert('¡Mensaje enviado con éxito! Nos pondremos en contacto contigo.');
              onSuccess();
            } catch (err: any) {
              alert(`Error al enviar: ${err.message}`);
            }
          }}
          className={`border rounded-[32px] p-8 shadow-xl space-y-6 ${isDark ? 'bg-slate-900 border-slate-800 shadow-slate-950' : 'bg-white border-slate-200 shadow-slate-100'}`}
        >
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Asunto del Problema</label>
            <input 
              name="asunto"
              required
              className={`w-full border rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
              placeholder="Ej: Error al buscar radicado"
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Prioridad</label>
            <select 
              name="prioridad"
              className={`w-full border rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100'}`}
            >
              <option value="baja">Baja - Sugerencia o Mejora</option>
              <option value="media">Media - Algo no funciona bien</option>
              <option value="alta">Alta - Error crítico / Bloqueante</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Descripción Detallada</label>
            <textarea 
              name="mensaje"
              required
              rows={5}
              className={`w-full border rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-600 outline-none resize-none transition-colors ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-100'}`}
              placeholder="Describe lo que ocurrió y los pasos para reproducir el error..."
            />
          </div>

          <button 
            type="submit"
            className="w-full py-5 bg-blue-600 text-white rounded-2xl font-bold text-lg shadow-2xl shadow-blue-900/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 active:scale-95"
          >
            <Send className="w-5 h-5" />
            Enviar Mensaje a Desarrollo
          </button>
        </form>
      </div>
    </motion.div>
  );
};
