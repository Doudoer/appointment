import React from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { TrendingUp, Users, FileText, DollarSign, Package, Activity } from 'lucide-react';

const DashboardOverview = ({ stats, error, onRetry }) => {
    if (error) {
        return (
            <div className="glass-panel p-10 text-center flex flex-col items-center gap-4 animate-fadeIn">
                <div className="p-4 bg-rose-500/10 rounded-full text-rose-500 mb-2">
                    <Activity size={40} />
                </div>
                <h3 className="text-xl font-bold text-white">No se pudieron cargar las estadísticas</h3>
                <p className="text-gray-400 max-w-md">{error}</p>
                <button
                    onClick={onRetry}
                    className="mt-4 px-6 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/10 transition-all font-medium"
                >
                    Reintentar
                </button>
            </div>
        );
    }

    if (!stats) return <div className="glass-panel p-10 text-center text-gray-400 animate-pulse">Cargando estadísticas...</div>;

    const summary = stats?.summary || {};
    const totalProductos = Number(summary.totalProductos || 0);
    const totalClientes = Number(summary.totalClientes || 0);
    const ventasMesActual = Number(summary.ventasMesActual || 0);
    const statsCotizaciones = summary.statsCotizaciones || { count: 0, total: 0 };
    const statsNotasEntrega = summary.statsNotasEntrega || { count: 0, total: 0 };
    const totalVentasND = Number(summary.totalVentasND || 0);

    const ventasMensuales = Array.isArray(stats?.ventasMensuales) ? stats.ventasMensuales : [];
    const topCompradoresMes = Array.isArray(stats?.topCompradoresMes) ? stats.topCompradoresMes : [];

    const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];

    return (
        <div className="flex flex-col gap-6 animate-fadeIn pb-10">
            {/* Top Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Productos */}
                <div className="glass-panel p-6 border-b-4 border-b-transparent hover:border-b-neon-blue transition-all">
                    <p className="text-sm text-gray-400 mb-4">Productos en catálogo</p>
                    <p className="text-4xl font-bold text-white leading-none">{totalProductos}</p>
                </div>

                {/* Clientes */}
                <div className="glass-panel p-6 border-b-4 border-b-transparent hover:border-b-neon-purple transition-all">
                    <p className="text-sm text-gray-400 mb-4">Clientes registrados</p>
                    <p className="text-4xl font-bold text-white leading-none">{totalClientes}</p>
                </div>

                {/* Cotizaciones - Multi-line Box */}
                <div className="glass-panel p-6 relative group overflow-hidden border-b-4 border-b-transparent hover:border-b-emerald-400 transition-all">
                    <p className="text-sm text-gray-400">Cotizaciones</p>
                    <p className="text-4xl font-bold text-white mt-4 leading-none">{statsCotizaciones.count}</p>
                    <p className="text-xs text-gray-500 mt-2 font-medium">{statsCotizaciones.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</p>
                    <FileText size={40} className="absolute -right-2 -bottom-2 text-white/5 group-hover:text-neon-blue/20 transition-colors" />
                </div>

                {/* Monthly Sales (USD) - Mes */}
                <div className="glass-panel p-6 border-b-4 border-b-transparent hover:border-b-amber-400 transition-all">
                    <p className="text-sm text-gray-400 mb-4">Total ventas (USD) - Mes</p>
                    <p className="text-4xl font-bold text-white leading-none">
                        {ventasMesActual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                </div>
            </div>

            {/* Second Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Total Ventas (ND) */}
                <div className="glass-panel p-6 flex flex-col justify-center border-l-4 border-l-emerald-500">
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-bold">Total ventas (ND)</p>
                    <p className="text-3xl font-bold text-white mt-3">
                        {totalVentasND.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                    </p>
                    <p className="text-[10px] text-gray-500 mt-2 italic font-medium">Basado en Notas de Entrega (ND)</p>
                </div>

                {/* Historical Sales Chart (Middle Columns) */}
                <div className="glass-panel p-6 md:col-span-2 flex flex-col h-[350px]">
                    <p className="text-sm text-gray-400 mb-6 font-medium">Totales últimos 12 meses</p>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={ventasMensuales}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2a2f3e" vertical={false} />
                                <XAxis
                                    dataKey="month"
                                    stroke="#64748b"
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={10}
                                />
                                <YAxis hide />
                                <Tooltip
                                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                    contentStyle={{
                                        backgroundColor: 'rgba(17, 20, 30, 0.95)',
                                        border: '1px solid rgba(255, 255, 255, 0.1)',
                                        borderRadius: '8px'
                                    }}
                                    formatter={(value) => [`$${value.toLocaleString()}`, 'Total']}
                                />
                                <Bar dataKey="total" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Right Side Stack: Top Buyers + ND Stats */}
                <div className="flex flex-col gap-6">
                    {/* ND Stats Box */}
                    <div className="glass-panel p-6 relative group overflow-hidden border-b-4 border-b-transparent hover:border-b-neon-blue transition-all">
                        <p className="text-sm text-gray-400">Notas de Entregas</p>
                        <p className="text-4xl font-bold text-white mt-4 leading-none">{statsNotasEntrega.count}</p>
                        <p className="text-xs text-gray-500 mt-2 font-medium">{statsNotasEntrega.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</p>
                        <Package size={40} className="absolute -right-2 -bottom-2 text-white/5 group-hover:text-emerald-400/20 transition-colors" />
                    </div>

                    {/* Top Buyers */}
                    <div className="glass-panel p-6 flex flex-col flex-1">
                        <p className="text-sm text-gray-400 mb-6 uppercase tracking-wider text-[10px] font-bold">Top compradores (mes actual)</p>
                        <div className="flex flex-col gap-5">
                            {topCompradoresMes.length > 0 ? topCompradoresMes.map((cli, idx) => (
                                <div key={idx} className="flex justify-between items-start gap-4">
                                    <span className="text-[10px] font-bold text-gray-300 uppercase leading-snug flex-1">
                                        {cli.name}
                                    </span>
                                    <div className="text-right whitespace-nowrap">
                                        <p className="text-[11px] font-bold text-white">
                                            {Number(cli.value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </p>
                                        <p className="text-[9px] text-gray-500 font-bold leading-none">USD</p>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-xs text-gray-500 italic">No hay ventas este mes</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Low Stock Alerts */}
            {stats?.lowStockItems?.length > 0 && (
                <div className="glass-panel p-6 border-l-4 border-l-rose-500 animate-pulse-slow">
                    <div className="flex items-center gap-2 mb-4">
                        <Package className="text-rose-500" size={20} />
                        <h3 className="text-lg text-white font-medium">Alertas de Stock Bajo</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {stats.lowStockItems.map(item => (
                            <div key={item.id} className="p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors">
                                <span className="text-[10px] text-neon-blue font-bold block">{item.product_code}</span>
                                <span className="text-xs text-gray-300 block truncate" title={item.description}>{item.description}</span>
                                <div className="mt-2 flex justify-between items-center">
                                    <span className="text-[10px] text-gray-500 uppercase font-bold">Quedan:</span>
                                    <span className="text-sm font-bold text-rose-500">{item.stock}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardOverview;
