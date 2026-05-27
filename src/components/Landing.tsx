import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, Zap, ArrowRight, Activity, Globe, Feather, Award, ChevronRight, Check,
  X, Instagram, Linkedin, MessageSquare, HelpCircle, KeyRound, DollarSign,
  FileText, ShieldAlert, PhoneCall, Heart, Mail, Compass
} from 'lucide-react';

interface LandingProps {
  onEnter: () => void;
}

export const Landing: React.FC<LandingProps> = ({ onEnter }) => {
  const [activeTab, setActiveTab] = React.useState<string | null>(null);
  
  // Simulated form states for the "Contacta a Ventas" dynamic option
  const [salesName, setSalesName] = React.useState('');
  const [salesEmail, setSalesEmail] = React.useState('');
  const [salesMessage, setSalesMessage] = React.useState('');
  const [salesSuccess, setSalesSuccess] = React.useState(false);

  const handleSalesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSalesSuccess(true);
    setTimeout(() => {
      setSalesSuccess(false);
      setSalesName('');
      setSalesEmail('');
      setSalesMessage('');
      setActiveTab(null);
    }, 3000);
  };

  const getSubPageContent = () => {
    switch (activeTab) {
      case 'descripcion':
        return {
          title: 'Descripción del Sistema',
          subtitle: 'Vigilancia Judicial de Última Generación',
          icon: <Compass className="w-8 h-8 text-blue-500" />,
          body: (
            <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
              <p>
                <strong>Justi Alert</strong> representa el estado del arte en Legaltech. Nuestra plataforma ha sido diseñada exclusivamente para automatizar la extracción pasiva de datos procesales públicos de la Rama Judicial colombiana.
              </p>
              <p>
                A través de un motor optimizado de scraping y conexión directa en tiempo real, mapeamos las actuaciones y la información de los expedientes para mantener el control absoluto de los términos legales sin requerir el desgaste humano de las visitas físicas u hojas de cálculo obsoletas.
              </p>
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 flex gap-3">
                <Shield className="w-6 h-6 text-blue-600 shrink-0" />
                <p className="text-xs text-blue-800">
                  Ideal para abogados independientes, bufetes de mediana escala y asesores corporativos enfocados en la alta precisión y un portafolio de clientes blindado contra la caducidad y preclusión del término judicial.
                </p>
              </div>
            </div>
          )
        };
      case 'precios':
        return {
          title: 'Nuestros Planes y Precios',
          subtitle: 'Inversión Inteligente para Profesionales Exigentes',
          icon: <DollarSign className="w-8 h-8 text-emerald-500" />,
          body: (
            <div className="space-y-4 text-sm text-slate-600 leading-relaxed overflow-y-auto max-h-[60vh] pr-1">
              <div className="grid gap-3">
                {/* Free Plan */}
                <div className="p-3 border rounded-xl bg-white shadow-xs">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-slate-900 text-xs">Plan Free</h4>
                    <p className="text-xs font-black text-slate-500">Gratuito</p>
                  </div>
                  <p className="text-[10px] text-slate-400">Hasta 5 Procesos vigilados • 1 actualización manual diaria máx. • Soporte básico.</p>
                </div>
                
                {/* Premium Plan */}
                <div className="p-3 border rounded-xl bg-white shadow-xs border-blue-200">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-blue-605 text-xs">Plan Premium</h4>
                    <p className="text-xs font-black text-blue-600">$49.000<span className="text-[10px] font-normal text-slate-400"> /mes</span></p>
                  </div>
                  <p className="text-[10px] text-slate-400">Hasta 50 Procesos • Consulta automática cada hora • Reenvío automático directo • Alertas de Calendario de vencimientos • Max 25 reloads manuales diarios.</p>
                </div>

                {/* Business Plan */}
                <div className="p-3 border rounded-xl bg-white shadow-xs border-emerald-200">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-emerald-650 text-xs">Plan Business</h4>
                    <p className="text-xs font-black text-emerald-600">$189.000<span className="text-[10px] font-normal text-slate-400"> /mes</span></p>
                  </div>
                  <p className="text-[10px] text-slate-400">Hasta 150 Procesos • Consultas y reloads manuales ilimitadas • Panel corporativo avanzado • Máx 2 colaboradores judiciales.</p>
                </div>

                {/* Total Plan */}
                <div className="p-3 border-2 rounded-xl bg-purple-50/10 shadow-sm border-purple-500 relative overflow-hidden">
                  <div className="absolute top-0 right-0 bg-purple-600 text-white text-[6px] font-black uppercase px-1.5 py-0.5 tracking-widest rounded-bl-lg">Full IA</div>
                  <div className="flex justify-between items-center mb-1 pt-1">
                    <h4 className="font-bold text-purple-650 text-xs flex items-center gap-1">Plan Total 🤖</h4>
                    <p className="text-xs font-black text-purple-600">$429.000<span className="text-[10px] font-normal text-slate-400"> /mes</span></p>
                  </div>
                  <p className="text-[10px] text-slate-405 font-medium">Expedientes Ilimitados • Consultas e Historial Ilimitado • Reloads Instantáneos Ilimitados • Colaboradores Infinitos 🤝 • Acceso VIP prioritario completo a las futuras herramientas de Inteligencia Artificial (IA).</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 text-center mt-2">Todos los planes pagos incluyen soporte premium multicanal.</p>
            </div>
          )
        };
      case 'seguridad':
        return {
          title: 'Blindaje y Seguridad Informática',
          subtitle: 'Tus Procesos bajo Estricta Custodia Tecnológica',
          icon: <KeyRound className="w-8 h-8 text-indigo-500" />,
          body: (
            <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
              <p>
                La privacidad de sus casos es nuestra máxima prioridad. Por ello, Justi Alert se ha construido sobre la robusta infraestructura en la nube de Google Cloud y Firebase Firestore, asegurando la encriptación total de los expedientes.
              </p>
              <p>
                Toda comunicación entre el cliente y el servidor se realiza mediante conexiones HTTPS cifradas (SSL/TLS), previniendo cualquier intercepción de la información de tu portafolio.
              </p>
              <p>
                <strong>Control Multiusuario Autorizado:</strong> Solo el socio dueño de la firma puede conceder credenciales de dependiente judicial y restringir la visibilidad de los procesos agregados según el rol, garantizando que la información sensible permanezca privada.
              </p>
            </div>
          )
        };
      case 'faq':
        return {
          title: 'Preguntas Frecuentes',
          subtitle: 'Respuestas Directas a tus Dudas',
          icon: <HelpCircle className="w-8 h-8 text-amber-500" />,
          body: (
            <div className="space-y-5 text-sm text-slate-600 leading-relaxed overflow-y-auto max-h-[50vh] pr-1">
              <div>
                <h4 className="font-bold text-slate-900 mb-1.5">¿Con qué frecuencia se actualizan los expedientes?</h4>
                <p className="text-xs">El sistema realiza un barrido de búsqueda directo ante la pasarela judicial diariamente, reportando inmediatamente cualquier movimiento.</p>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1.5">¿Qué ocurre si la Rama Judicial está caída?</h4>
                <p className="text-xs">Justi Alert cuenta con reintentos programados automáticos cada hora. Al normalizarse el servidor gubernamental, se actualizan tus alertas.</p>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 mb-1.5">¿Qué es el número de radicación de 23 dígitos?</h4>
                <p className="text-xs">Es la identificación uniforme de procesos judiciales en Colombia. Contiene el código de departamento, municipio, despacho, año y número del cuaderno consecutivo.</p>
              </div>
            </div>
          )
        };
      case 'organizacion':
        return {
          title: 'Nuestra Organización',
          subtitle: 'Innovación Tecnológica Legal al Servicio de la Justicia',
          icon: <Shield className="w-8 h-8 text-purple-500" />,
          body: (
            <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
              <p>
                Somos una iniciativa nacida en Colombia con la firme misión de liderar la transformación digital del sector legal en América Latina (Legaltech).
              </p>
              <p>
                Creemos que el acceso a un software de monitoreo de expedientes de clase mundial no debe ser exclusivo para los megaprogresos corporativos. Por eso democratizamos la tecnología, dándole a los litigantes independientes herramientas de alta velocidad.
              </p>
              <p className="italic text-xs font-bold text-slate-500 border-l-4 border-slate-300 pl-3">
                "Buscamos la tranquilidad absoluta del litigante en un entorno de justicia virtual compleja."
              </p>
            </div>
          )
        };
      case 'blog':
        return {
          title: 'Blog LegalTech',
          subtitle: 'Tendencias, Leyes y Tecnología',
          icon: <FileText className="w-8 h-8 text-blue-500" />,
          body: (
            <div className="space-y-5 text-sm text-slate-600 leading-relaxed overflow-y-auto max-h-[50vh] pr-1">
              <div className="p-4 bg-slate-50 rounded-2xl hover:bg-slate-100/50 transition-colors cursor-pointer">
                <div className="text-[9px] font-black uppercase tracking-widest text-[#0066cc] mb-1">Tecnología Judicial</div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">El Futuro del Expediente Digital en Colombia</h4>
                <p className="text-xs text-slate-500">Cómo los sistemas híbridos están redefiniendo el papel administrativo de los auxiliares judiciales...</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl hover:bg-slate-100/50 transition-colors cursor-pointer">
                <div className="text-[9px] font-black uppercase tracking-widest text-purple-600 mb-1">Gestión Interna</div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">Evita la Caducidad con Métodos Inteligentes</h4>
                <p className="text-xs text-slate-500">Un análisis práctico acerca de la importancia de mantener alertas activas autónomas de soporte...</p>
              </div>
            </div>
          )
        };
      case 'ventas':
        return {
          title: 'Contacto con Ventas',
          subtitle: 'Escríbenos para un Plan a la Medida',
          icon: <PhoneCall className="w-8 h-8 text-sky-500" />,
          body: (
            <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
              {salesSuccess ? (
                <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 text-center space-y-2 animate-fade-in">
                  <Heart className="w-8 h-8 text-emerald-500 mx-auto animate-pulse" />
                  <h4 className="font-extrabold text-slate-900">¡Mensaje Recibido!</h4>
                  <p className="text-xs text-emerald-800">Un asesor de Justi Alert se contactará contigo en menos de 2 horas hábiles.</p>
                </div>
              ) : (
                <form onSubmit={handleSalesSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nombre Completo</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Ej: Oscar Torres"
                      value={salesName}
                      onChange={e => setSalesName(e.target.value)}
                      className="w-full border rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Correo de Contacto</label>
                    <input 
                      required
                      type="email" 
                      placeholder="correo@ejemplo.com"
                      value={salesEmail}
                      onChange={e => setSalesEmail(e.target.value)}
                      className="w-full border rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tu consulta sobre Justi Alert</label>
                    <textarea 
                      required
                      placeholder="Cuéntanos cuántos procesos deseas vigilar..."
                      rows={3}
                      value={salesMessage}
                      onChange={e => setSalesMessage(e.target.value)}
                      className="w-full border rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100 resize-none"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-4 bg-sky-600 hover:bg-sky-700 text-white rounded-2xl font-bold uppercase tracking-widest text-xs transition-colors"
                  >
                    Enviar Mensaje
                  </button>
                </form>
              )}
            </div>
          )
        };
      case 'servicio_cliente':
        return {
          title: 'Servicio al Cliente',
          subtitle: 'Asistencia Eficaz Disponibilidad 24/7',
          icon: <Heart className="w-8 h-8 text-rose-500" />,
          body: (
            <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
              <p>
                ¿Dificultades técnicas? Nuestro equipo de ingenieros de soporte y consultores legales están preparados para ayudarte en todo momento.
              </p>
              <div className="p-4 border rounded-2xl space-y-3 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Correo Prioritario</p>
                    <p className="text-xs font-bold text-slate-900">soporte@justialert.com</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Tiempo Estimado de Respuesta</p>
                    <p className="text-xs font-bold text-slate-900">Menos de 2 Horas Hábiles</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <a 
                  href="https://wa.me/573212921924?text=Hola%21%20Necesito%20asistencia%20con%20Justi%2520Alert."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2.5 w-full py-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold rounded-2xl shadow-md transition-colors text-xs uppercase tracking-widest cursor-pointer"
                >
                  <svg 
                    className="w-5 h-5 fill-current shrink-0" 
                    viewBox="0 0 24 24" 
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.248 8.477 3.514 2.266 2.264 3.51 5.276 3.51 8.483 0 6.657-5.338 11.997-11.95 11.997-2.005 0-3.973-.502-5.724-1.46L0 24zm6.59-4.846c1.6.95 3.1 1.45 4.8 1.45 5.516 0 10.017-4.5 10.021-10.02.002-2.67-1.037-5.18-2.92-7.067C16.666 1.63 14.156.59 11.49.59c-5.525 0-10.02 4.495-10.024 10.02-.001 1.83.483 3.62 1.4 5.215L1.87 21.09l5.053-1.326zm10.916-4.665c-.3-.15-1.77-.875-2.043-.975-.275-.1-.475-.15-.675.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-.3-.15-1.265-.467-2.41-1.485-.89-.795-1.49-1.78-1.665-2.08-.175-.3-.02-.46.13-.61.135-.133.3-.35.45-.525.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.525-.075-.15-.675-1.625-.925-2.225-.244-.588-.49-.508-.675-.518-.175-.008-.375-.01-.575-.01-.2 0-.525.075-.8 1.05-.275.975-1.05 1.05-1.15 1.15-.9 1.15-.9.4 0 .7.125.6 1.48.572 2.19 1.21 1.15 1.15 1.43 1.15 1.65 1.35.435 2.15.53-.1.175-.3-.05-.4-.3-.15z" />
                  </svg>
                  Chatear por Whatsapp
                </a>
              </div>
            </div>
          )
        };
      case 'ayuda':
        return {
          title: 'Centro de Ayuda',
          subtitle: 'Guías Rápidas y Manuales Digitales',
          icon: <HelpCircle className="w-8 h-8 text-blue-500" />,
          body: (
            <div className="space-y-5 text-sm text-slate-600 leading-relaxed overflow-y-auto max-h-[50vh] pr-1">
              <p>Sigue estas breves pautas de inicio rápido para maximizar los resultados de tu firma:</p>
              <div className="space-y-4">
                <div className="p-4 border rounded-2xl bg-white">
                  <h4 className="font-bold text-slate-800 text-xs mb-1">1. Registro de Procesos con 23 Dígitos</h4>
                  <p className="text-xs text-slate-500">Introduce el código numérico sin espacios ni guiones para permitir al scraper indexar la Rama Judicial.</p>
                </div>
                <div className="p-4 border rounded-2xl bg-white">
                  <h4 className="font-bold text-slate-800 text-xs mb-1">2. Delegar Trabajos (Dependientes)</h4>
                  <p className="text-xs text-slate-500">Como Dueño de la firma, utiliza el módulo "Ajustes de la Firma" en tu perfil para registrar dependientes que verán tus procesos.</p>
                </div>
              </div>
            </div>
          )
        };
      case 'terminos':
        return {
          title: 'Términos y Condiciones del Servicio',
          subtitle: 'Contrato de Adhesión Digital Justi Alert',
          icon: <ShieldAlert className="w-8 h-8 text-blue-600" />,
          body: (
            <div className="space-y-5 text-xs text-slate-500 leading-relaxed overflow-y-auto max-h-[50vh] pr-2">
              <p className="font-bold text-slate-950">1. Aceptación de los Términos</p>
              <p>
                Al registrarse y crear una cuenta en Justi Alert, usted y la firma de abogados que representa aceptan someterse íntegramente a los presentes Términos y Condiciones del Servicio. Si no está de acuerdo con alguna de estas condiciones, absténgase de hacer uso de la plataforma.
              </p>

              <p className="font-bold text-slate-950">2. Naturaleza del Servicio y Extracción de Datos</p>
              <p>
                Justi Alert es un sistema automatizado de vigilancia judicial y alertas. La recolección de los datos de procesos se realiza de manera automatizada a través de herramientas pasivas de consulta pública basadas en los radicados provistos por el usuario. El usuario es responsable de la exactitud de los números de radicación ingresados.
              </p>

              <p className="font-bold text-slate-950">3. Límites de Responsabilidad</p>
              <p>
                Dado que la información se sustrae de portales judiciales gubernamentales de carácter público, Justi Alert no se hace responsable por caídas temporales de los portales de origen, errores de transcripción en los juzgados, información incompleta en las páginas gubernamentales ni retrasos en la actualización proveniente de las fuentes primarias. La vigilancia prestada es un soporte tecnológico y no reemplaza el deber profesional del abogado del caso de consultar diariamente el portal judicial y los canales tradicionales.
              </p>

              <p className="font-bold text-slate-950">4. Registro y Seguridad de la Cuenta</p>
              <p>
                Usted acepta mantener bajo estricta confidencialidad sus credenciales de acceso y es el único responsable de todas las actividades operadas dentro de su firma inscrita. Queda terminantemente prohibida cualquier actividad de reventa o hacking inverso de los flujos de extracción judicial.
              </p>
            </div>
          )
        };
      case 'privacidad':
        return {
          title: 'Política de Tratamiento de Datos',
          subtitle: 'Tratamiento de Datos y Habeas Data',
          icon: <Shield className="w-8 h-8 text-green-600" />,
          body: (
            <div className="space-y-5 text-xs text-slate-500 leading-relaxed overflow-y-auto max-h-[50vh] pr-2">
              <p className="font-bold text-slate-950">1. Compromiso de Justi Alert con su Privacidad</p>
              <p>
                Justi Alert garantiza la absoluta reserva de la información correspondiente a su firma, abogados colaboradores y la base de datos de los números de radicación que se encuentran bajo vigilancia activa.
              </p>

              <p className="font-bold text-slate-950">2. Tratamiento de Datos Recolectados</p>
              <p>
                Los datos solicitados al momento del registro (Nombre, Cargo, Firma y Correo Electrónico) son utilizados estrictamente para:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Configuración del entorno empresarial multiusuario.</li>
                <li>Envío controlado de notificaciones en tiempo real sobre actualizaciones o autos emitidos en sus radicados vigilados.</li>
                <li>Generación de reportes periódicos y alertas de calendario.</li>
              </ul>

              <p className="font-bold text-slate-950">3. Custodia y No Comercialización</p>
              <p>
                Los datos de los expedientes bajo vigilancia de su firma jamás serán comercializados, transferidos, publicados ni expuestos a terceros ajenos a las personas debidamente autorizadas dentro de la plataforma por el Dueño de la Cuenta de su Firma.
              </p>
            </div>
          )
        };
      default:
        return null;
    }
  };

  const selectedContent = getSubPageContent();

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-slate-900 font-sans selection:bg-blue-100 flex flex-col justify-between">
      {/* Simple Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">Justi Alert</span>
          </div>

          <div className="flex items-center gap-4 md:gap-8">
            <button 
              onClick={() => {
                const el = document.getElementById('precios-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-xs md:text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            >
              Precios
            </button>
            <button 
              onClick={() => {
                const el = document.getElementById('clientes-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-xs md:text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            >
              Clientes
            </button>
            <button 
              onClick={() => {
                const el = document.getElementById('contacto-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-xs md:text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            >
              Contacto
            </button>
          </div>

          <button 
            onClick={onEnter}
            className="text-xs md:text-sm font-bold text-slate-600 hover:text-blue-600 transition-colors bg-slate-50 px-4 md:px-5 py-2 md:py-2.5 rounded-full border border-slate-100 shrink-0"
          >
            Iniciar Sesión
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-20 flex-1">
        <section className="relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 py-24 lg:py-32 grid lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-8"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-widest border border-blue-100">
                <Zap className="w-3 h-3" /> Vanguardia en Vigilancia Judicial
              </div>
              <h1 className="text-6xl lg:text-7xl font-extrabold text-slate-900 leading-[0.95] tracking-tight">
                Tus procesos, <br />
                <span className="text-blue-600">siempre vigilados.</span>
              </h1>
              <p className="text-xl text-slate-500 leading-relaxed max-w-lg">
                La plataforma definitiva para firmas de abogados que buscan automatizar el seguimiento de sus expedientes con precisión milimétrica e inteligencia artificial.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <button 
                  onClick={onEnter}
                  className="group px-8 py-5 bg-blue-600 text-white rounded-2xl font-bold text-lg shadow-2xl shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                  Entrar al Aplicativo
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button 
                  onClick={() => setActiveTab('ayuda')}
                  className="px-8 py-5 bg-white text-slate-700 border border-slate-200 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all"
                >
                  Saber Más
                </button>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative lg:h-[600px] bg-slate-900 rounded-[40px] shadow-3xl overflow-hidden border-[8px] border-white ring-1 ring-slate-200"
            >
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-6">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
                  </div>
                  <div className="w-32 h-2 bg-slate-800 rounded-full"></div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-24 bg-slate-800/50 rounded-2xl"></div>
                  <div className="h-24 bg-slate-800/50 rounded-2xl"></div>
                  <div className="h-24 bg-blue-600/30 border border-blue-500/30 rounded-2xl"></div>
                </div>
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-16 bg-slate-800/30 rounded-2xl flex items-center px-4 gap-4">
                      <div className="w-8 h-8 rounded-lg bg-slate-700"></div>
                      <div className="space-y-2 flex-1">
                        <div className="w-1/2 h-2 bg-slate-700 rounded-full"></div>
                        <div className="w-1/3 h-2 bg-slate-800 rounded-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute bottom-10 right-10 bg-white p-6 rounded-3xl shadow-2xl space-y-2 border border-slate-100 max-w-[200px]">
                <Activity className="w-6 h-6 text-green-500" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Estado Actual</p>
                <p className="text-lg font-bold text-slate-900 leading-tight">100% Monitoreado</p>
              </div>
            </motion.div>
          </div>

          <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-100/30 rounded-full blur-[120px] -z-10"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-slate-100/50 rounded-full blur-[100px] -z-10"></div>
        </section>

        <section className="py-24 bg-white border-y border-slate-100">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-20 space-y-4">
              <h2 className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">Nuestros Pilares</h2>
              <h3 className="text-4xl font-extrabold text-slate-900 tracking-tight">Diseñado para la excelencia judicial.</h3>
              <p className="text-slate-500">Justi Alert combina tecnología de punta con la experiencia legal para entregarte una herramienta insuperable.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-12">
              {[
                {
                  icon: <Globe className="w-8 h-8 text-blue-600" />,
                  title: "Vigilancia Nacional",
                  desc: "Conexión directa con los sistemas judiciales para actualizaciones en tiempo real de todos tus procesos."
                },
                {
                  icon: <Feather className="w-8 h-8 text-purple-600" />,
                  title: "Análisis Inteligente",
                  desc: "Usa nuestra IA avanzada para resumir actuaciones densas y predecir los siguientes pasos procesales."
                },
                {
                  icon: <Award className="w-8 h-8 text-amber-600" />,
                  title: "Gestión Profesional",
                  desc: "Control total de tu firma con roles diferenciados para dueños y dependientes, garantizando seguridad."
                }
              ].map((pillar, i) => (
                <div key={i} className="space-y-6 group p-8 rounded-[32px] hover:bg-slate-50 transition-all">
                  <div className="w-16 h-16 bg-white border border-slate-100 rounded-2xl flex items-center justify-center shadow-sm group-hover:shadow-lg transition-all group-hover:scale-110">
                    {pillar.icon}
                  </div>
                  <div className="space-y-3">
                    <h4 className="text-xl font-bold text-slate-900">{pillar.title}</h4>
                    <p className="text-slate-500 leading-relaxed text-sm">{pillar.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION: PRECIOS */}
        <section id="precios-section" className="py-24 bg-slate-50 border-b border-slate-100 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
              <h2 className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">Planes Transparentes</h2>
              <h3 className="text-4xl font-extrabold text-slate-900 tracking-tight">Impulsa tu práctica jurídica</h3>
              <p className="text-slate-500">Escoge el plan ideal para blindar tus términos de preclusión. Sin contratos forzosos.</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* PLAN FREE */}
              <div className="bg-white p-6 rounded-3xl border border-slate-150 flex flex-col justify-between shadow-xs transition-colors hover:border-slate-350">
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] bg-slate-100 text-slate-500 font-bold px-2.5 py-1 rounded-sm uppercase tracking-widest">Free</span>
                    <h4 className="text-lg font-black text-slate-900 mt-2">Plan Despegue</h4>
                  </div>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-black text-slate-900">$0</span>
                    <span className="text-[10px] text-slate-400 font-bold"> COP / mes</span>
                  </div>
                  <p className="text-xs text-slate-500">Perfecto para litigantes independientes que comienzan a digitalizar su control de términos.</p>
                  <ul className="space-y-2.5 text-xs text-slate-605 pt-2 border-t border-slate-100">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Hasta 5 expedientes</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> 1 actualización manual diaria</li>
                    <li className="flex items-center gap-2 text-slate-400 line-through"><Check className="w-4 h-4 text-slate-300 shrink-0" /> Sin Calendario de alertas</li>
                    <li className="flex items-center gap-2 text-slate-400 line-through"><Check className="w-4 h-4 text-slate-300 shrink-0" /> Sin colaboradores</li>
                  </ul>
                </div>
                <button onClick={onEnter} className="w-full mt-8 py-3 bg-slate-100 hover:bg-slate-200 text-slate-705 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all"> Empezar Gratis </button>
              </div>

              {/* PLAN PREMIUM */}
              <div className="bg-white p-6 rounded-3xl border border-blue-100 flex flex-col justify-between shadow-xs transition-colors hover:border-blue-300">
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] bg-blue-50 text-blue-600 font-bold px-2.5 py-1 rounded-sm uppercase tracking-widest">Recomendado</span>
                    <h4 className="text-lg font-black text-slate-900 mt-2">Plan Premium</h4>
                  </div>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-black text-slate-900">$49.000</span>
                    <span className="text-[10px] text-slate-400 font-bold"> COP / mes</span>
                  </div>
                  <p className="text-xs text-slate-500">El estándar de oro para abogados activos que requieren alertas de vencimientos directos.</p>
                  <ul className="space-y-2.5 text-xs text-slate-605 pt-2 border-t border-slate-100">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Hasta 50 expedientes</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Escaneos automáticos cada hora</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Calendario de vencimientos</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> 25 actualizaciones manuales/día</li>
                  </ul>
                </div>
                <button onClick={onEnter} className="w-full mt-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/10"> Adquirir Premium </button>
              </div>

              {/* PLAN BUSINESS */}
              <div className="bg-white p-6 rounded-3xl border border-emerald-100 flex flex-col justify-between shadow-xs transition-colors hover:border-emerald-300">
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] bg-emerald-50 text-emerald-600 font-bold px-2.5 py-1 rounded-sm uppercase tracking-widest">Corporativo</span>
                    <h4 className="text-lg font-black text-slate-900 mt-2">Plan Business</h4>
                  </div>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-black text-slate-900">$189.000</span>
                    <span className="text-[10px] text-slate-400 font-bold"> COP / mes</span>
                  </div>
                  <p className="text-xs text-slate-500">Diseñado para bufetes medianos que requieren delegación inteligente coordinada.</p>
                  <ul className="space-y-2.5 text-xs text-slate-605 pt-2 border-t border-slate-100">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Hasta 150 expedientes</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Consultas y actualizaciones ilimitadas</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Panel de control corporativo avanzado</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500 shrink-0" /> Máximo 2 dependientes colaboradores</li>
                  </ul>
                </div>
                <button onClick={onEnter} className="w-full mt-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/10"> Mejorar a Business </button>
              </div>

              {/* PLAN TOTAL */}
              <div className="bg-gradient-to-br from-purple-950 to-indigo-950 text-white p-6 rounded-3xl border border-purple-800 flex flex-col justify-between shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-gradient-to-l from-purple-500 to-indigo-500 text-white text-[7px] font-black px-2.5 py-1 uppercase tracking-widest rounded-bl-xl shadow-md">Full IA</div>
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] bg-purple-500/30 text-purple-300 font-bold px-2.5 py-1 rounded-sm uppercase tracking-widest">Ultra Élite</span>
                    <h4 className="text-lg font-black text-white mt-2 flex items-center gap-1.5">Plan Total 👑</h4>
                  </div>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-3xl font-black text-white">$429.000</span>
                    <span className="text-[10px] text-purple-300 font-bold"> COP / mes</span>
                  </div>
                  <p className="text-xs text-purple-200">Acceso definitivo para firmas de alta escala con automatización y asistentes de IA integrados.</p>
                  <ul className="space-y-2.5 text-xs text-purple-100 pt-2 border-t border-purple-800">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400 shrink-0" /> Expedientes Ilimitados</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400 shrink-0" /> Consultas y reloads ilimitados</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400 shrink-0" /> Colaboradores infinitos</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-purple-400 shrink-0 font-bold" /> Asistentes de IA (Acceso VIP Prioritario)</li>
                  </ul>
                </div>
                <button onClick={onEnter} className="w-full mt-8 py-3 bg-gradient-to-r from-purple-650 to-indigo-650 hover:from-purple-750 hover:to-indigo-750 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-purple-500/20 active:scale-[0.98]"> Adquirir Plan Total </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: CLIENTES */}
        <section id="clientes-section" className="py-24 bg-white border-b border-slate-100 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
              <h2 className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">Confianza Absoluta</h2>
              <h3 className="text-4xl font-extrabold text-slate-900 tracking-tight">Estudiantinas & Bufetes que Confían</h3>
              <p className="text-slate-500">Firmas líderes en Colombia han automatizado su flujo de vigilancia judicial para nunca más perder un término procesal.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {/* Testimonial 1 */}
              <div className="p-8 rounded-[32px] border border-slate-100 bg-slate-50/50 space-y-6 hover:-translate-y-1 transition-transform">
                <div className="flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="text-lg">★</span>
                  ))}
                </div>
                <p className="text-sm text-slate-650 leading-relaxed italic">
                  "Llevamos más de 12 meses usando Justi Alert para vigilar nuestros 80 radicados en litigio civil. La entrega de notificaciones en tiempo real ha transformado la operatividad de nuestros dependientes."
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xs uppercase">
                    RM
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-900">Dr. Ricardo Montoya</h5>
                    <p className="text-[10px] text-slate-400 font-bold">Socio Principal • Montoya & Asociados</p>
                  </div>
                </div>
              </div>

              {/* Testimonial 2 */}
              <div className="p-8 rounded-[32px] border border-slate-100 bg-slate-50/50 space-y-6 hover:-translate-y-1 transition-transform">
                <div className="flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="text-lg">★</span>
                  ))}
                </div>
                <p className="text-sm text-slate-655 leading-relaxed italic">
                  "El Plan Business nos resolvió la coordinación del despacho. Con Justi Alert vinculamos a 2 dependientes prácticos quienes reciben correos con la copia exacta del auto el mismo día de su emisión en la Rama."
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center font-bold text-xs uppercase">
                    SD
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-900">Dra. Sandra Díaz</h5>
                    <p className="text-[10px] text-slate-400 font-bold">Directora Operativa • Díaz Penalistas</p>
                  </div>
                </div>
              </div>

              {/* Testimonial 3 */}
              <div className="p-8 rounded-[32px] border border-slate-100 bg-slate-50/50 space-y-6 hover:-translate-y-1 transition-transform">
                <div className="flex gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="text-lg">★</span>
                  ))}
                </div>
                <p className="text-sm text-slate-650 leading-relaxed italic">
                  "Adquirimos el Plan Total para nuestra firma corporativa nacional. Contar con colaboradores ilimitados y procesos libres de tope nos da la blindada de términos requerida para la cartera del Valle."
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center font-bold text-xs uppercase">
                    AT
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-900">Dr. Alejandro Torres</h5>
                    <p className="text-[10px] text-slate-400 font-bold">Jefe Jurídico • Asesores Colectivos S.A.S.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Logo bar */}
            <div className="mt-16 pt-12 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 items-center justify-items-center opacity-60">
              <span className="text-xs font-black text-slate-400 tracking-wider">VALENZUELA JURÍDICOS</span>
              <span className="text-xs font-black text-slate-400 tracking-wider">DÍAZ PENALISTAS</span>
              <span className="text-xs font-black text-slate-400 tracking-wider">ASESORES BOGOTÁ</span>
              <span className="text-xs font-black text-slate-400 tracking-wider">MONTOYA LITIGIOS</span>
              <span className="text-xs font-black text-slate-400 tracking-wider">COLOMBIA LEGAL S.A.</span>
            </div>
          </div>
        </section>

        {/* SECTION: CONTACTO */}
        <section id="contacto-section" className="py-24 bg-slate-50 border-b border-slate-100 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-widest border border-blue-100">
                <PhoneCall className="w-3 h-3" /> Conversamos hoy
              </div>
              <h3 className="text-4xl font-extrabold text-slate-900 tracking-tight">Estemos en Contacto Directo</h3>
              <p className="text-slate-505 leading-relaxed text-sm">
                ¿Tienes requerimientos especiales? ¿Necesitas apoyo técnico para cargar un volumen masivo de radicados? Escríbenos directamente o agenda un acompañamiento guiado con nuestros ingenieros.
              </p>

              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Envíanos un correo electrónico</p>
                    <p className="text-sm font-bold text-slate-950">contacto@justialert.com</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center text-teal-600 shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Línea de Whatsapp Prioritaria</p>
                    <p className="text-sm font-bold text-slate-950">+57 321 292 1924</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 rounded-[36px] bg-white border border-slate-150 shadow-xl space-y-6">
              <h4 className="text-lg font-black text-slate-900">Escríbenos un Mensaje</h4>
              {salesSuccess ? (
                <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 text-center space-y-2">
                  <Heart className="w-8 h-8 text-emerald-500 mx-auto animate-pulse" />
                  <h4 className="font-extrabold text-slate-900">¡Mensaje Recibido!</h4>
                  <p className="text-xs text-emerald-800">Un asesor de Justi Alert se contactará contigo en menos de 2 horas hábiles.</p>
                </div>
              ) : (
                <form onSubmit={handleSalesSubmit} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-1.5 row-span-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Tu Nombre</label>
                      <input 
                        required
                        type="text" 
                        placeholder="Ej: Oscar"
                        value={salesName}
                        onChange={e => setSalesName(e.target.value)}
                        className="w-full border rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100"
                      />
                    </div>
                    <div className="space-y-1.5 row-span-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Tu Correo</label>
                      <input 
                        required
                        type="email" 
                        placeholder="correo@ejemplo.com"
                        value={salesEmail}
                        onChange={e => setSalesEmail(e.target.value)}
                        className="w-full border rounded-xl p-3 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Consulta o Mensaje</label>
                    <textarea 
                      required
                      placeholder="Cuéntanos cómo podemos ayudarte o qué planes te interesan..."
                      rows={4}
                      value={salesMessage}
                      onChange={e => setSalesMessage(e.target.value)}
                      className="w-full border rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-blue-600 outline-none bg-slate-50 border-slate-100 resize-none md:p-3"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold uppercase tracking-widest text-xs transition-colors shadow-lg shadow-blue-500/10 cursor-pointer"
                  >
                    Enviar Solicitud
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <section className="py-32 bg-[#0a0a0a] text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
            <div className="max-w-3xl mx-auto space-y-10">
              <div className="w-12 h-1 bg-blue-600 mx-auto"></div>
              <h2 className="text-5xl font-extrabold tracking-tight italic font-serif">"Quienes somos y qué hacemos"</h2>
              <p className="text-xl text-slate-400 leading-relaxed font-light">
                Somos un equipo de profesionales apasionados por la intersección entre el <span className="text-white font-medium">Derecho y la Tecnología</span>. 
                En Justi Alert, nuestra misión es democratizar el acceso a la vigilancia judicial de alta gama, permitiendo que abogados independientes y firmas medianas 
                puedan competir con los estándares más altos de eficiencia y respuesta. No solo rastreamos datos; entregamos paz mental.
              </p>
              <div className="pt-10">
                <button 
                  onClick={onEnter}
                  className="px-10 py-5 bg-white text-slate-900 rounded-full font-bold text-lg hover:scale-105 transition-all flex items-center justify-center gap-3 mx-auto"
                >
                  Unirse a la Revolución
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-blue-600/10 to-transparent -z-0"></div>
        </section>

        {/* Elegant Footer matching Juztina.ai style perfectly */}
        <footer className="bg-slate-950 text-white pt-20 pb-12 border-t border-slate-900">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-black tracking-tight text-white">justialert.ai</span>
              </div>
              
              <div className="flex items-center gap-4">
                <a 
                  href="https://discord.com" 
                  target="_blank" 
                  rel="noreferrer" 
                  className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-all active:scale-90"
                >
                  <MessageSquare className="w-4 h-4" />
                </a>
                <a 
                  href="https://instagram.com" 
                  target="_blank" 
                  rel="noreferrer" 
                  className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-all active:scale-90"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a 
                  href="https://linkedin.com" 
                  target="_blank" 
                  rel="noreferrer" 
                  className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-all active:scale-90"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Justi Alert</h4>
              <ul className="space-y-3 text-sm text-slate-400 font-bold">
                <li>
                  <button onClick={() => setActiveTab('descripcion')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Descripción
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('precios')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Precios
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('seguridad')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Seguridad
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('faq')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Preguntas frecuentes
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Organización</h4>
              <ul className="space-y-3 text-sm text-slate-400 font-bold">
                <li>
                  <button onClick={() => setActiveTab('organizacion')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Organización
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('blog')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Blog
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('ventas')} className="hover:text-white transition-colors cursor-pointer text-left text-blue-400">
                    Contacta a Ventas
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('servicio_cliente')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Servicio al cliente
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Soporte y Legal</h4>
              <ul className="space-y-3 text-sm text-slate-400 font-bold">
                <li>
                  <button onClick={() => setActiveTab('ayuda')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Centro de ayuda
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('terminos')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Términos y condiciones
                  </button>
                </li>
                <li>
                  <button onClick={() => setActiveTab('privacidad')} className="hover:text-white transition-colors cursor-pointer text-left">
                    Políticas de privacidad
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-6 pt-8 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p className="font-bold uppercase tracking-wider text-center md:text-left">
              © Justi Alert es un producto de monitoreo y alerta legal. De la gente para la gente.
            </p>
            <div className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-full flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
              <span className="text-[10px] text-blue-400 font-black tracking-tighter uppercase">Vers. 2.0 • Protegido</span>
            </div>
          </div>
        </footer>
      </main>

      {/* Dynamic Overlay drawer for items clicked in the footer */}
      <AnimatePresence>
        {activeTab && selectedContent && (
          <div className="fixed inset-0 z-50 flex items-center justify-end p-0 bg-slate-950/60 backdrop-blur-sm">
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col justify-between border-l border-slate-100 overflow-hidden"
            >
              <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                <div className="flex items-center justify-between">
                  {selectedContent.icon}
                  <button 
                    onClick={() => { setActiveTab(null); setSalesSuccess(false); }}
                    className="p-2.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-950 transition-all active:scale-95"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-900 leading-tight">{selectedContent.title}</h3>
                  <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">{selectedContent.subtitle}</p>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  {selectedContent.body}
                </div>
              </div>

              <div className="p-8 border-t border-slate-100 bg-slate-50 shrink-0 flex items-center justify-between">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-500 animate-pulse fill-rose-500" /> Justi Alert
                </span>
                <button 
                  onClick={() => { setActiveTab(null); setSalesSuccess(false); }}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-colors shadow-lg shadow-slate-900/10"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating WhatsApp Button */}
      <motion.a
        href="https://wa.me/573212921924?text=Hola%21%20Vengo%20desde%20el%20sitio%20web%20de%20Justi%2520Alert%20y%20me%20gustar%C3%ADa%20obtener%20m%C3%A1s%20informaci%C3%B3n%20sobre%20el%20servicio%20de%20vigilancia%20judicial."
        target="_blank"
        rel="noopener noreferrer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#25D366] text-white px-4 py-3.5 rounded-full shadow-2xl hover:bg-[#20ba59] transition-all group cursor-pointer border border-[#20ba59]/20"
        id="whatsapp-floating-button"
      >
        {/* WhatsApp Icon Path */}
        <svg 
          className="w-6 h-6 fill-current shrink-0" 
          viewBox="0 0 24 24" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.248 8.477 3.514 2.266 2.264 3.51 5.276 3.51 8.483 0 6.657-5.338 11.997-11.95 11.997-2.005 0-3.973-.502-5.724-1.46L0 24zm6.59-4.846c1.6.95 3.1 1.45 4.8 1.45 5.516 0 10.017-4.5 10.021-10.02.002-2.67-1.037-5.18-2.92-7.067C16.666 1.63 14.156.59 11.49.59c-5.525 0-10.02 4.495-10.024 10.02-.001 1.83.483 3.62 1.4 5.215L1.87 21.09l5.053-1.326zm10.916-4.665c-.3-.15-1.77-.875-2.043-.975-.275-.1-.475-.15-.675.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-.3-.15-1.265-.467-2.41-1.485-.89-.795-1.49-1.78-1.665-2.08-.175-.3-.02-.46.13-.61.135-.133.3-.35.45-.525.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.525-.075-.15-.675-1.625-.925-2.225-.244-.588-.49-.508-.675-.518-.175-.008-.375-.01-.575-.01-.2 0-.525.075-.8 1.05-.275.975-1.05 1.05-1.15 1.15-.9 1.15-.9.4 0 .7.125.6 1.48.572 2.19 1.21 1.15 1.15 1.43 1.15 1.65 1.35.435 2.15.53-.1.175-.3-.05-.4-.3-.15z" />
        </svg>
        <span className="text-xs font-black uppercase tracking-wider max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-in-out whitespace-nowrap">
          ¿Dudas? Chat WhatsApp
        </span>
      </motion.a>
    </div>
  );
};
