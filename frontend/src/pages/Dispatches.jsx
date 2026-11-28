import React, { useState, useEffect } from 'react';
import { Package, Truck, CheckCircle2, AlertCircle, Clock, Search, ChevronRight, MapPin, User, Hash } from 'lucide-react';
import DeliveryModal from '../components/DeliveryModal';
import { apiFetch } from '../lib/api';

const Dispatches = () => {
    const [dispatches, setDispatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 7;

    const fetchDispatches = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await apiFetch('/api/dispatches', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (result.ok) setDispatches(result.data);
        } catch (error) {
            console.error('Error fetching dispatches:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDispatches();
    }, []);

    // Filter by search AND omit 'Entregado'
    const filteredAndActive = dispatches.filter(d => {
        const matchesSearch =
            (d.doc_number && d.doc_number.toLowerCase().includes(search.toLowerCase())) ||
            (d.cliente && d.cliente.toLowerCase().includes(search.toLowerCase())) ||
            (d.status && d.status.toLowerCase().includes(search.toLowerCase()));

        const isActive = d.status !== 'Entregado';

        return matchesSearch && isActive;
    });

    // Pagination Calculations
    const totalPages = Math.ceil(filteredAndActive.length / ITEMS_PER_PAGE) || 1;
    const paginatedItems = filteredAndActive.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search]);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Entregado':
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider"><CheckCircle2 size={12} /> Entregado</span>;
            case 'Entregado Parcial':
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wider"><AlertCircle size={12} /> Parcial</span>;
            default:
                return <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-bold uppercase tracking-wider"><Clock size={12} /> Pendiente</span>;
        }
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto pb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white font-bold tracking-tight">Gestión de Despachos</h1>
                    <p className="text-gray-400 mt-1">Monitorea y confirma las entregas de Notas de Entrega</p>
                </div>
                <div className="relative w-full md:w-80">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Buscar por cliente, documento o estado..."
                        className="input-premium py-2.5 pl-10 text-sm w-full"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Stats Summary - Based on original dispatches to keep totals accurate */}
                <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-l-blue-500">
                    <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400"><Clock size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Pendientes</p>
                        <p className="text-2xl font-bold text-white">{dispatches.filter(d => d.status === 'Pendiente').length}</p>
                    </div>
                </div>
                <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-l-amber-500">
                    <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400"><AlertCircle size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Parciales</p>
                        <p className="text-2xl font-bold text-white">{dispatches.filter(d => d.status === 'Entregado Parcial').length}</p>
                    </div>
                </div>
                <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-l-emerald-500">
                    <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400"><CheckCircle2 size={24} /></div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Completados</p>
                        <p className="text-2xl font-bold text-white">{dispatches.filter(d => d.status === 'Entregado').length}</p>
                    </div>
                </div>
            </div>

            <div className="glass-panel overflow-hidden min-h-[500px] flex flex-col">
                <div className="p-6 border-b border-white/5 bg-white/5 flex justify-between items-center">
                    <h3 className="text-lg text-white font-medium flex items-center gap-2">
                        <Truck size={20} className="text-neon-blue" />
                        Ordenes de Despacho Activas
                    </h3>
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">{filteredAndActive.length} registros</span>
                </div>

                {loading ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-20 gap-4">
                        <div className="w-12 h-12 border-4 border-neon-blue/20 border-t-neon-blue rounded-full animate-spin"></div>
                        <p className="text-gray-500 text-sm">Cargando despachos...</p>
                    </div>
                ) : paginatedItems.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-20 gap-4 opacity-50">
                        <div className="p-6 bg-white/5 rounded-full"><Package size={48} className="text-gray-600" /></div>
                        <p className="text-gray-500">No hay órdenes de despacho activas.</p>
                    </div>
                ) : (
                    <>
                        <div className="divide-y divide-white/5 flex-1">
                            {paginatedItems.map((order, idx) => (
                                <div
                                    key={order.id}
                                    className="p-6 hover:bg-white/5 transition-all group flex flex-col md:flex-row gap-6 items-start md:items-center animate-fadeIn"
                                    style={{ animationDelay: `${idx * 50}ms` }}
                                >
                                    <div className="flex-1 space-y-3">
                                        <div className="flex items-center gap-3">
                                            <div className="text-2xl font-bold text-white tracking-tight group-hover:text-neon-blue transition-colors">
                                                {order.doc_number}
                                            </div>
                                            {getStatusBadge(order.status)}
                                        </div>

                                        <div className="flex flex-wrap gap-x-6 gap-y-2">
                                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                                <User size={14} className="text-gray-500" />
                                                <span>{order.cliente || 'Consumidor Final'}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                                <Hash size={14} className="text-gray-500" />
                                                <span>{order.items?.length || 0} ítems registrados</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                                <Clock size={14} className="text-gray-500" />
                                                <span>Generado: {new Date(order.created_at).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 w-full md:w-auto">
                                        <button
                                            onClick={() => setSelectedOrder(order)}
                                            className={`flex-1 md:flex-none btn-primary !py-2.5 !px-6 flex items-center justify-center gap-2 group/btn`}
                                        >
                                            <Package size={18} />
                                            <span>Registrar Entrega</span>
                                            <ChevronRight size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="p-6 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-400">
                                <div>
                                    Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} al {Math.min(currentPage * ITEMS_PER_PAGE, filteredAndActive.length)} de {filteredAndActive.length} registros activos
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                    >
                                        Anterior
                                    </button>
                                    <div className="flex items-center gap-1">
                                        {[...Array(totalPages)].map((_, i) => (
                                            <button
                                                key={i}
                                                onClick={() => setCurrentPage(i + 1)}
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${currentPage === i + 1 ? 'bg-neon-blue text-black font-bold' : 'hover:bg-white/5'}`}
                                            >
                                                {i + 1}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentPage === totalPages}
                                        className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                    >
                                        Siguiente
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {selectedOrder && (
                <DeliveryModal
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                    onRefresh={fetchDispatches}
                />
            )}
        </div>
    );
};

export default Dispatches;
