import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Cookie, X, Check, Eye } from 'lucide-react';

export const CookieBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cookie_consent_accepted');
    if (!consent) {
      // Show with a brief delay for elegant emergence
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookie_consent_accepted', 'true');
    setIsVisible(false);
  };

  const handleDecline = () => {
    // Standard option and reminder
    localStorage.setItem('cookie_consent_accepted', 'declined');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-8 md:max-w-md z-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 50 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 30 }}
          className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-6 rounded-[28px] border border-slate-100 dark:border-slate-800 shadow-2xl shadow-blue-500/10 flex flex-col gap-4 text-slate-800 dark:text-slate-100"
        >
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
              <Cookie className="w-5 h-5 animate-pulse" />
            </div>
            
            <div className="space-y-1">
              <h4 className="text-xs font-black uppercase tracking-[0.15em] text-slate-900 dark:text-white flex items-center gap-1.5">
                Procesamiento de Cookies
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                Utilizamos cookies de rendimiento y de sesión técnica para garantizar la correcto extracción pasiva, velocidad del scraper judicial y seguridad del cifrado en su suite.
              </p>
            </div>

            <button 
              onClick={handleDecline}
              className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors shrink-0"
              title="Cerrar y rechazar no esenciales"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {showDetails && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="text-[10px] space-y-2 border-t border-slate-150/45 dark:border-slate-800/60 pt-3 text-slate-500 dark:text-slate-450 font-medium"
            >
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                <strong>Técnicas:</strong> Autenticación Firebase Auth y tokens activos.
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <strong>Firma:</strong> Guarda tema (oscuro/claro) y la persistencia de sesión.
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <strong>Scraper:</strong> Caché temporal para optimizar solicitudes a los juzgados.
              </p>
            </motion.div>
          )}

          <div className="flex items-center justify-between gap-4 pt-1.5">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-[10px] font-bold text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors uppercase tracking-wider flex items-center gap-1"
            >
              <Eye className="w-3 h-3" />
              {showDetails ? 'Ocultar det.' : 'Ver Detalles'}
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDecline}
                className="px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                Rechazar
              </button>
              <button
                onClick={handleAccept}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white font-black text-[10px] uppercase tracking-wider hover:bg-blue-700 transition-all shadow-md shadow-blue-500/10 flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                Aceptar Todas
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
