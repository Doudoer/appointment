import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

const Login = () => {
    const [usuario, setUsuario] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!usuario || !password) {
            setError('Por favor llena ambos campos.');
            return;
        }
        setError('');
        setLoading(true);

        try {
            const resp = await apiFetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario, password })
            });
            const data = await resp.json();

            if (!data.ok) {
                setError(data.error || 'Credenciales inválidas');
            } else {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user_role', data.role);
                localStorage.setItem('user_name', data.usuario);
                navigate('/dashboard');
            }
        } catch (err) {
            setError('Error conectando al servidor.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex relative w-full h-screen items-center justify-center bg-dark-surface overflow-hidden p-6">

            {/* Decorative Blur Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40vw] h-[40vw] bg-neon-blue rounded-full filter blur-[150px] opacity-20 animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] bg-neon-purple rounded-full filter blur-[150px] opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>

            {/* Main Glassmorphism Card */}
            <div className="relative glass-card p-10 w-full max-w-md z-10 animate-fade-in flex flex-col gap-6">
                <div className="text-center space-y-2">
                    <div className="mx-auto bg-white/5 p-4 rounded-full w-max border border-white/10 mb-4">
                        <LogIn size={36} className="text-neon-blue" />
                    </div>
                    <h1 className="text-3xl text-white">Bienvenido de vuelta</h1>
                    <p className="text-gray-400 text-sm">Ingresa a tu cuenta para continuar</p>
                </div>

                {error && (
                    <div className="flex items-center gap-2 text-rose-400 bg-rose-500/10 p-4 rounded-xl border border-rose-500/20 text-sm">
                        <AlertCircle size={16} />
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleLogin} className="flex flex-col gap-4">
                    <div className="space-y-1">
                        <label className="text-sm text-gray-400 ml-1">Usuario</label>
                        <input
                            type="text"
                            className="input-premium"
                            value={usuario}
                            onChange={(e) => setUsuario(e.target.value)}
                            placeholder="Ej. admin"
                            disabled={loading}
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-gray-400 ml-1">Contraseña</label>
                        <input
                            type="password"
                            className="input-premium"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            disabled={loading}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn-primary mt-4 flex justify-center items-center h-12"
                        disabled={loading}
                    >
                        {loading ? (
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            'Ingresar'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;
