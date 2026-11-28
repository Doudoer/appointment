import React, { useState, useEffect } from 'react';
import { PlusCircle, Search, FileText, Activity, Trash2, LayoutGrid, List } from 'lucide-react';
import { apiFetch, authHeaders } from '../lib/api';
import { Link } from 'react-router-dom';
import ViewDocumentModal from '../components/ViewDocumentModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import ErrorBoundary from '../components/ErrorBoundary';
import DashboardOverview from '../components/DashboardOverview';

const Dashboard = () => {
    const [documentos, setDocumentos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState(null);
    const [errorStats, setErrorStats] = useState(null);
    const [activeTab, setActiveTab] = useState('OVERVIEW');
    const [filter, setFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [selectedDocId, setSelectedDocId] = useState(null);
    const [docToDelete, setDocToDelete] = useState(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 7;

    const userName = localStorage.getItem('user_name') || 'Usuario';

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = { 'Authorization': `Bearer ${token}` };

            // Fetch Docs
            const respDocs = await apiFetch('/api/documentos', { headers });
            const resultDocs = await respDocs.json();
            if (resultDocs.ok) setDocumentos(resultDocs.data);

            // Fetch Stats
            const respStats = await apiFetch('/api/stats', { headers });
            const resultStats = await respStats.json();
            if (resultStats.ok) {
                setStats(resultStats.data);
            } else {
                setErrorStats(resultStats.error || 'Error desconocido al cargar estadísticas');
            }

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setErrorStats('Error de conexión con el servidor');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredDocs = documentos.filter(doc => {
        const matchesFilter = filter === 'ALL' || doc.tipo === filter;
        const matchesSearch = search === '' ||
            (doc.doc_number && doc.doc_number.toLowerCase().includes(search.toLowerCase())) ||
            (doc.cliente && doc.cliente.toLowerCase().includes(search.toLowerCase()));
        return matchesFilter && matchesSearch;
    });

    // Pagination Calculations
    const totalPages = Math.ceil(filteredDocs.length / ITEMS_PER_PAGE) || 1;
    const paginatedDocs = filteredDocs.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, activeTab]);

    const handleDeleteDoc = async () => {
        if (!docToDelete) return;
        try {
            const res = await apiFetch(`/api/documentos/${docToDelete.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await res.json();
            if (!data.ok) throw new Error(data.error || 'Error al eliminar documento');

            setDocToDelete(null);
            fetchData();
        } catch (err) {
            console.error(err);
            throw err;
        }
    };

    return (
        <div className="flex flex-col gap-6 w-full">
            {/* Header Actions */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white">Panel de Control</h1>
                    <p className="text-gray-400 mt-1">Monitorea el rendimiento y gestiona documentos</p>
                </div>
                <Link to="/dashboard/crear" className="btn-primary flex items-center gap-2">
                    <PlusCircle size={20} />
                    <span>Nuevo Documento</span>
                </Link>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 p-1 bg-white/5 rounded-2xl w-fit">
                <button
                    onClick={() => setActiveTab('OVERVIEW')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-xl transition-all font-medium ${activeTab === 'OVERVIEW' ? 'bg-neon-blue text-black shadow-neon' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                    <LayoutGrid size={18} />
                    Vista General
                </button>
                <button
                    onClick={() => setActiveTab('DOCUMENTS')}
                    className={`flex items-center gap-2 px-6 py-2 rounded-xl transition-all font-medium ${activeTab === 'DOCUMENTS' ? 'bg-neon-blue text-black shadow-neon' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                    <List size={18} />
                    Documentos
                </button>
            </div>

            {activeTab === 'OVERVIEW' ? (
                <ErrorBoundary>
                    <DashboardOverview stats={stats} error={errorStats} onRetry={fetchData} />
                </ErrorBoundary>
            ) : (
                <div className="flex flex-col gap-6 animate-fadeIn">
                    {/* Filter Quick Picks */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div
                            onClick={() => setFilter('ALL')}
                            className={`glass-card p-6 cursor-pointer border-t-2 ${filter === 'ALL' ? 'border-t-neon-blue bg-white/10' : 'border-t-transparent'}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/5 rounded-xl text-neon-blue"><Activity size={24} /></div>
                                <div>
                                    <p className="text-sm text-gray-400">Total Documentos</p>
                                    <p className="text-2xl font-bold text-white leading-none mt-1">{documentos.length}</p>
                                </div>
                            </div>
                        </div>

                        <div
                            onClick={() => setFilter('CT')}
                            className={`glass-card p-6 cursor-pointer border-t-2 ${filter === 'CT' ? 'border-t-neon-purple bg-white/10' : 'border-t-transparent'}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/5 rounded-xl text-neon-purple"><FileText size={24} /></div>
                                <div>
                                    <p className="text-sm text-gray-400">Cotizaciones (CT)</p>
                                    <p className="text-2xl font-bold text-white leading-none mt-1">
                                        {documentos.filter(d => d.tipo === 'CT').length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div
                            onClick={() => setFilter('ND')}
                            className={`glass-card p-6 cursor-pointer border-t-2 ${filter === 'ND' ? 'border-t-emerald-400 bg-white/10' : 'border-t-transparent'}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/5 rounded-xl text-emerald-400"><FileText size={24} /></div>
                                <div>
                                    <p className="text-sm text-gray-400">Notas de Entrega (ND)</p>
                                    <p className="text-2xl font-bold text-white leading-none mt-1">
                                        {documentos.filter(d => d.tipo === 'ND').length}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="glass-panel overflow-hidden flex-1 overflow-x-auto min-h-[400px]">
                        <div className="p-6 border-b border-white/5 flex justify-between items-center">
                            <h3 className="text-lg text-white font-medium">Registros Recientes</h3>
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input
                                    type="text"
                                    placeholder="Buscar por cliente o N°..."
                                    className="input-premium py-2 pl-10 h-10 text-sm max-w-xs"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-white/5 text-xs uppercase tracking-wider text-gray-400 border-b border-white/10 relative">
                                    <th className="p-4 font-medium pl-6">Documento</th>
                                    <th className="p-4 font-medium">Cliente</th>
                                    <th className="p-4 font-medium">Fecha</th>
                                    <th className="p-4 font-medium text-right">Total a Pagar</th>
                                    <th className="p-4 font-medium text-center pr-6 w-16">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="text-center py-10 text-gray-500">
                                            <span className="flex items-center justify-center gap-2">
                                                <svg className="animate-spin h-5 w-5 text-neon-blue" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Cargando Documentos...
                                            </span>
                                        </td>
                                    </tr>
                                ) : paginatedDocs.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="text-center py-10 text-gray-500">No se encontraron documentos.</td>
                                    </tr>
                                ) : (
                                    paginatedDocs.map((doc, idx) => (
                                        <tr
                                            key={doc.id}
                                            onClick={() => setSelectedDocId(doc.id)}
                                            className="border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer"
                                            style={{ animationDelay: `${(idx % 15) * 20}ms`, animation: 'fadeIn 0.4s ease-out forwards' }}
                                        >
                                            <td className="p-4 text-sm whitespace-nowrap pl-6">
                                                <div className="flex flex-col gap-1">
                                                    <span className="font-semibold text-white group-hover:text-neon-blue transition-colors">
                                                        {doc.doc_number}
                                                    </span>
                                                    <div className="flex gap-2">
                                                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-white/10 ${doc.tipo === 'CT' ? 'text-neon-purple' : 'text-emerald-400'}`}>
                                                            {doc.tipo}
                                                        </span>
                                                        {doc.currency === 'VES' && doc.bcv_rate ? (
                                                            <span title={`Tasa: ${doc.bcv_rate}`} className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-yellow-500/20 text-yellow-500 border border-yellow-500/30">
                                                                BCV
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                                                USD
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-4 text-sm text-gray-300">
                                                {doc.cliente || <span className="text-gray-600 italic">Genérico</span>}
                                            </td>
                                            <td className="p-4 text-sm text-gray-400">
                                                {new Date(doc.created_at).toLocaleDateString('es-VE', {
                                                    day: '2-digit', month: '2-digit', year: 'numeric',
                                                    hour: '2-digit', minute: '2-digit'
                                                })}
                                            </td>
                                            <td className="p-4 text-right">
                                                <div className="flex flex-col items-end">
                                                    <span className="font-semibold text-white">${Number(doc.total_usd).toFixed(2)}</span>
                                                </div>
                                            </td>
                                            <td className="p-4 pr-6 text-center">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setDocToDelete(doc); }}
                                                    className="p-2 text-rose-500 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30"
                                                    title="Eliminar Documento"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="p-4 border-t border-white/5 flex justify-between items-center text-sm text-gray-400">
                                <div>
                                    Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} al {Math.min(currentPage * ITEMS_PER_PAGE, filteredDocs.length)} de {filteredDocs.length} registros
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Anterior
                                    </button>
                                    <span className="px-2 font-medium text-white">{currentPage} / {totalPages}</span>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded border border-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Siguiente
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {selectedDocId && (
                <div className="fixed inset-0 z-[100] pointer-events-none">
                    <div className="pointer-events-auto h-full w-full">
                        <ViewDocumentModal
                            docId={selectedDocId}
                            onClose={() => setSelectedDocId(null)}
                        />
                    </div>
                </div>
            )}

            {docToDelete && (
                <DeleteConfirmModal
                    itemType="Documento"
                    itemName={`${docToDelete.tipo} - ${docToDelete.doc_number}`}
                    onClose={() => setDocToDelete(null)}
                    onConfirm={handleDeleteDoc}
                />
            )}
        </div>
    );
};

export default Dashboard;
