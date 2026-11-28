import React, { useState, useEffect } from 'react';
import { DollarSign, Wallet, CreditCard, TrendingUp, Users, ShoppingBag } from 'lucide-react';
import { apiFetch, authHeaders } from '../lib/api';

const PayrollDashboard = () => {
    const [stats, setStats] = useState({
        total_produccion_usd: 0,
        total_neto_usd: 0,
        total_produccion_bs: 0,
        total_adelantos: 0,
        total_efectivo: 0,
        total_deducciones_productos: 0
    });
    const [topEmployees, setTopEmployees] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await apiFetch('/api/payroll/dashboard/stats', {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) {
                setStats(res.stats);
                setTopEmployees(res.top5);
            }
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8 text-white">Cargando dashboard...</div>;

    const StatCard = ({ title, value, icon: Icon, color, subValue }) => (
        <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-xl">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-lg ${color}`}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
            </div>
            <h3 className="text-slate-400 text-sm font-medium uppercase tracking-wider">{title}</h3>
            <p className="text-2xl font-bold text-white mt-1">{value}</p>
            {subValue && <p className="text-slate-500 text-sm mt-1">{subValue}</p>}
        </div>
    );

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <header>
                <h1 className="text-3xl font-bold text-white">Dashboard de Nómina</h1>
                <p className="text-slate-400 mt-2">Vista general de producción, pagos y deducciones del período más reciente.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard
                    title="Producción USD"
                    value={`$${Number(stats.total_produccion_usd).toFixed(2)}`}
                    icon={DollarSign}
                    color="bg-blue-600"
                    subValue={`Bs. ${Number(stats.total_produccion_bs).toFixed(2)}`}
                />
                <StatCard
                    title="Neto USD"
                    value={`$${Number(stats.total_neto_usd).toFixed(2)}`}
                    icon={Wallet}
                    color="bg-green-600"
                />
                <StatCard
                    title="Neto BS"
                    value={`Bs. ${(Number(stats.total_neto_usd) * (stats.tasa_bcv || 0)).toFixed(2)}`}
                    icon={CreditCard}
                    color="bg-purple-600"
                />
                <StatCard
                    title="Adelantos"
                    value={`$${Number(stats.total_adelantos).toFixed(2)}`}
                    icon={TrendingUp}
                    color="bg-orange-600"
                />
                <StatCard
                    title="Productos"
                    value={`$${Number(stats.total_deducciones_productos || 0).toFixed(2)}`}
                    icon={ShoppingBag}
                    color="bg-rose-600"
                />
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden text-white p-6">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-500" />
                    Top 5 neto a pagar (USD)
                </h2>

                {topEmployees.length > 0 ? (
                    <div className="space-y-4">
                        {topEmployees.map((emp, idx) => (
                            <div key={idx} className="flex justify-between items-center p-4 bg-slate-800/50 rounded-lg">
                                <span className="font-medium">{emp.empleado_nombre}</span>
                                <span className="text-green-400 font-bold">${Number(emp.total_neto_usd).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-slate-500 italic">
                        No hay datos todavía para el período actual.
                    </div>
                )}
            </div>
        </div>
    );
};

export default PayrollDashboard;
