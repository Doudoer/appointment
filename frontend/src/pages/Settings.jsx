import React, { useState, useEffect } from 'react';
import { Building2, Palette, Smartphone, Database, Save, Check } from 'lucide-react';
import { apiFetch } from '../lib/api';

const Settings = () => {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('app_theme') || 'cyber');
    const [isStandalone, setIsStandalone] = useState(window.matchMedia('(display-mode: standalone)').matches);

    useEffect(() => {
        const handler = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        const mediaQuery = window.matchMedia('(display-mode: standalone)');
        const handleModeChange = (e) => setIsStandalone(e.matches);

        window.addEventListener('beforeinstallprompt', handler);
        mediaQuery.addEventListener('change', handleModeChange);

        return () => {
            window.removeEventListener('beforeinstallprompt', handler);
            mediaQuery.removeEventListener('change', handleModeChange);
        };
    }, []);

    const handleExit = () => {
        if (window.confirm("¿Estás seguro de que deseas salir de la aplicación?")) {
            window.close();
            // Fallback for browsers that don't allow window.close()
            setTimeout(() => {
                alert("Para cerrar la aplicación PWA, por favor usa el botón de cerrar (X) de la ventana.");
            }, 500);
        }
    };

    const handleInstall = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                setDeferredPrompt(null);
            }
        } else {
            alert("La aplicación ya está instalada o tu navegador no soporta la instalación directa. Prueba usando el menú de tu navegador 'Instalar aplicación' o 'Agregar a pantalla de inicio'.");
        }
    };

    const handleBackup = async () => {
        try {
            console.log("Iniciando descarga de respaldo...");
            const resp = await apiFetch('/api/system/backup', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (resp.ok) {
                const blob = await resp.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `backup_inventario_${new Date().toISOString().split('T')[0]}.sql`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                console.log("Respaldo descargado con éxito.");
            } else {
                const err = await resp.json();
                console.error("Error del servidor al generar respaldo:", err);
                alert("Error al generar respaldo: " + (err.error || "Error desconocido"));
            }
        } catch (error) {
            console.error("Error de red/conexión:", error);
            alert("Error de conexión al servidor. Por favor, asegúrate de que el backend esté corriendo en el puerto 3000.");
        }
    };

    const changeTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('app_theme', theme);
        setCurrentTheme(theme);
    };

    const themes = [
        { id: 'cyber', name: 'Cyber Neon', color: 'bg-neon-blue', border: 'border-neon-blue' },
        { id: 'emerald', name: 'Esmeralda', color: 'bg-emerald-500', border: 'border-emerald-500' },
        { id: 'crimson', name: 'Carmesí', color: 'bg-rose-500', border: 'border-rose-500' },
        { id: 'amber', name: 'Ámbar', color: 'bg-amber-500', border: 'border-amber-500' },
        { id: 'light', name: 'Modo Claro', color: 'bg-blue-600', border: 'border-blue-600' },
    ];

    return (
        <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full pb-10">
            <h1 className="text-3xl text-white">Configuración del Sistema</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Company Profile */}
                <div className="glass-panel p-6 flex flex-col gap-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Building2 className="text-neon-blue" size={20} />
                        <h3 className="text-lg text-white font-medium">Perfil de la Empresa</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-sm text-gray-400 text-xs text-left block ml-1">Nombre de la Empresa</label>
                            <input type="text" className="input-premium py-2 text-sm" placeholder="Ej: Distribuidora CHC" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm text-gray-400 text-xs text-left block ml-1">RIF / Identificación</label>
                            <input type="text" className="input-premium py-2 text-sm" placeholder="Ej: J-12345678-9" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm text-gray-400 text-xs text-left block ml-1">Dirección</label>
                            <textarea className="input-premium py-2 text-sm resize-none" rows="2" placeholder="Dirección fiscal..."></textarea>
                        </div>
                    </div>
                </div>

                {/* Aesthetic & Theme */}
                <div className="glass-panel p-6 flex flex-col gap-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Palette className="text-emerald-400" size={20} />
                        <h3 className="text-lg text-white font-medium">Apariencia y Temas</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {themes.map(t => (
                            <button
                                key={t.id}
                                onClick={() => changeTheme(t.id)}
                                className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 group truncate ${currentTheme === t.id
                                    ? `${t.border}/40 bg-white/10 text-white shadow-lg`
                                    : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10'
                                    }`}
                            >
                                <div className={`w-full h-2 rounded ${t.color}`}></div>
                                <div className="flex items-center gap-1">
                                    <span className="text-[10px] font-medium">{t.name}</span>
                                    {currentTheme === t.id && <Check size={10} className="text-emerald-400" />}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* PWA & Mobile */}
                <div className="glass-panel p-6 flex flex-col gap-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Smartphone className="text-amber-400" size={20} />
                        <h3 className="text-lg text-white font-medium">Aplicación Pro (PWA)</h3>
                    </div>
                    <div className={`p-4 rounded-xl flex items-center justify-between border transition-all ${isStandalone ? 'bg-blue-500/10 border-blue-500/30' : (deferredPrompt ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30')}`}>
                        <div>
                            <p className="text-sm text-white font-medium">
                                {isStandalone ? 'Modo Aplicación Activo' : (deferredPrompt ? 'Disponible para Instalar' : 'Aplicación Instalada')}
                            </p>
                            <p className="text-[10px] text-gray-400">
                                {isStandalone ? 'Estás usando la versión de escritorio' : (deferredPrompt ? 'Usa el sistema sin navegador' : 'Acceso rápido desde el escritorio')}
                            </p>
                        </div>
                        {isStandalone ? (
                            <button
                                onClick={handleExit}
                                className="btn-secondary !text-[10px] !py-1 !px-3 font-bold border-rose-500/30 text-rose-500 hover:bg-rose-500/10 transition-all"
                            >
                                SALIR DE PWA
                            </button>
                        ) : (
                            <button
                                onClick={handleInstall}
                                className={`btn-secondary !text-[10px] !py-1 !px-3 font-bold border-white/20 transition-all ${deferredPrompt ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'opacity-50 grayscale'}`}
                            >
                                {deferredPrompt ? 'INSTALAR AHORA' : 'INSTALADO'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Backup & System */}
                <div className="glass-panel p-6 flex flex-col gap-4">
                    <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                        <Database className="text-rose-400" size={20} />
                        <h3 className="text-lg text-white font-medium">Sistema y Datos</h3>
                    </div>
                    <button
                        onClick={handleBackup}
                        className="btn-secondary w-full text-[11px] flex items-center justify-center gap-2 py-3 border-white/10 text-gray-300 hover:text-white transition-all bg-white/5 uppercase font-bold tracking-wider"
                    >
                        <Save size={14} /> Exportar Base de Datos (.SQL)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
