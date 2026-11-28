import React, { useState, useEffect } from 'react';

const Topbar = ({ user }) => {
    const [theme, setTheme] = useState(localStorage.getItem('app_theme') || 'cyber');

    useEffect(() => {
        if (theme === 'cyber') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
        localStorage.setItem('app_theme', theme);
    }, [theme]);

    return (
        <header className="glass-panel w-full p-4 flex justify-between items-center z-10 sticky top-0 border-b border-white/5 mx-4 mt-4 lg:mx-0 lg:mt-0 rounded-b-xl lg:rounded-none print:hidden">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg transition-all" style={{ background: 'linear-gradient(to right, var(--theme-primary), var(--theme-secondary))' }}>
                    {user?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                    <h2 className="text-white font-semibold flex items-center gap-2">
                        Inventario & Ventas Pro <span className="text-[10px] px-2 py-0.5 rounded-full border leading-none" style={{ color: 'var(--theme-primary)', borderColor: 'var(--theme-primary)', backgroundColor: 'rgba(255,255,255,0.05)' }}>v2.0</span>
                    </h2>
                    <p className="text-xs text-gray-400">Bienvenido, {user}</p>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center bg-black/30 rounded-lg p-1 border border-white/10 backdrop-blur-sm">
                    <button onClick={() => setTheme('cyber')} className={`w-6 h-6 rounded-md transition-all ${theme === 'cyber' ? 'scale-110 shadow-[0_0_10px_#00f0ff] ring-1 ring-[#00f0ff]' : 'opacity-50 hover:opacity-100'}`} style={{ background: 'linear-gradient(to right, #00f0ff, #b026ff)' }} title="Cyber-Noir (Default)"></button>
                    <button onClick={() => setTheme('emerald')} className={`w-6 h-6 rounded-md ml-2 transition-all ${theme === 'emerald' ? 'scale-110 shadow-[0_0_10px_#10b981] ring-1 ring-[#10b981]' : 'opacity-50 hover:opacity-100'}`} style={{ background: 'linear-gradient(to right, #10b981, #059669)' }} title="Emerald Grid"></button>
                    <button onClick={() => setTheme('crimson')} className={`w-6 h-6 rounded-md ml-2 transition-all ${theme === 'crimson' ? 'scale-110 shadow-[0_0_10px_#f43f5e] ring-1 ring-[#f43f5e]' : 'opacity-50 hover:opacity-100'}`} style={{ background: 'linear-gradient(to right, #f43f5e, #e11d48)' }} title="Crimson Matrix"></button>
                    <button onClick={() => setTheme('amber')} className={`w-6 h-6 rounded-md ml-2 transition-all ${theme === 'amber' ? 'scale-110 shadow-[0_0_10px_#f59e0b] ring-1 ring-[#f59e0b]' : 'opacity-50 hover:opacity-100'}`} style={{ background: 'linear-gradient(to right, #f59e0b, #d97706)' }} title="Amber Pulse"></button>
                    <div className="w-px h-6 bg-white/20 mx-2"></div>
                    <button onClick={() => setTheme('light')} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${theme === 'light' ? 'scale-110 shadow-[0_0_10px_#ffffff] ring-1 ring-gray-400' : 'opacity-50 hover:opacity-100'}`} style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }} title="Modo Claro"></button>
                </div>
                <button
                    onClick={() => {
                        localStorage.clear();
                        window.location.href = '/login';
                    }}
                    className="btn-secondary text-sm !py-2 !px-4 hover:border-rose-500/50 hover:text-rose-400 group flex items-center gap-2"
                >
                    <span className="hidden sm:inline">Cerrar Sesión</span>
                    <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                </button>
            </div>
        </header>
    );
};

export default Topbar;
