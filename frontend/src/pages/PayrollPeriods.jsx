import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Edit, Trash2, RefreshCcw } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollPeriods = () => {
    const [periods, setPeriods] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });
    const [editingPeriod, setEditingPeriod] = useState(null);
    const [form, setForm] = useState({
        nombre: '',
        fecha_inicio: '',
        fecha_fin: '',
        tasa_bcv: '1.0000'
    });

    useEffect(() => {
        fetchPeriods();
    }, []);

    const fetchPeriods = async () => {
        setLoading(true);
        try {
            const res = await apiFetch('/api/payroll/periods', { headers: authHeaders() }).then(r => r.json());
            if (res.ok) setPeriods(res.data);
        } catch (error) {
            console.error('Error fetching periods:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = () => {
        // As per README: "Borra cookies y storage y recarga la vista."
        // We won't clear auth token here unless explicitly needed, 
        // but let's clear session storage and reload.
        sessionStorage.clear();
        window.location.reload();
    };

    const handleOpenModal = (period = null) => {
        if (period) {
            setEditingPeriod(period);
            setForm({
                nombre: period.nombre,
                fecha_inicio: period.fecha_inicio.split('T')[0],
                fecha_fin: period.fecha_fin.split('T')[0],
                tasa_bcv: period.tasa_bcv
            });
        } else {
            setEditingPeriod(null);
            setForm({
                nombre: '',
                fecha_inicio: '',
                fecha_fin: '',
                tasa_bcv: '1.0000'
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const url = editingPeriod ? `/api/payroll/periods/${editingPeriod.id}` : '/api/payroll/periods';
            const method = editingPeriod ? 'PUT' : 'POST';
            const res = await apiFetch(url, {
                method,
                headers: authJsonHeaders(),
                body: JSON.stringify(form)
            }).then(r => r.json());

            if (res.ok) {
                setShowModal(false);
                fetchPeriods();
            } else {
                alert(res.error || 'Error al guardar el período');
            }
        } catch (error) {
            console.error('Error saving period:', error);
            alert('Error de red al guardar el período. ¿Está corriendo el servidor backend?');
        }
    };

    const handleDelete = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/periods/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) {
                fetchPeriods();
            } else {
                alert(res.error || 'Error al eliminar el período');
            }
        } catch (error) {
            console.error('Error deleting period:', error);
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-6 text-white font-sans">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Períodos de Nómina</h1>
                    <p className="text-slate-400 mt-2">Gestiona los rangos de fecha y tasas BCV para el pago.</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={handleRefresh} className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700">
                        <RefreshCcw size={20} />
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg flex items-center gap-2 transition-all shadow-lg active:scale-95"
                    >
                        <Plus className="w-5 h-5" /> Nuevo Período
                    </button>
                </div>
            </header>

            {loading ? (
                <div className="text-center py-20 text-slate-500">Cargando períodos...</div>
            ) : (
                <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-sm">
                    <table className="w-full text-left">
                        <thead className="bg-slate-800/50 text-slate-400 text-xs uppercase font-bold border-b border-slate-700">
                            <tr>
                                <th className="px-6 py-4">Nombre / Período</th>
                                <th className="px-6 py-4">Desde</th>
                                <th className="px-6 py-4">Hasta</th>
                                <th className="px-6 py-4 text-right">Tasa BCV</th>
                                <th className="px-6 py-4 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {periods.map((p) => (
                                <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-4 font-bold text-blue-400 uppercase">{p.nombre}</td>
                                    <td className="px-6 py-4 text-slate-300 font-mono">{new Date(p.fecha_inicio).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 text-slate-300 font-mono">{new Date(p.fecha_fin).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 text-right font-mono text-green-400 font-bold">{Number(p.tasa_bcv).toFixed(2)} Bs</td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-center gap-2">
                                            <button onClick={() => handleOpenModal(p)} className="p-2 hover:bg-blue-600/20 text-blue-400 rounded-lg transition-colors">
                                                <Edit size={18} />
                                            </button>
                                            <button onClick={() => setConfirmDelete({ isOpen: true, id: p.id })} className="p-2 hover:bg-red-600/20 text-red-400 rounded-lg transition-colors">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/20">
                            <h2 className="text-xl font-bold">{editingPeriod ? 'Editar Período' : 'Nuevo Período'}</h2>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">✕</button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Nombre del Período</label>
                                <input
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 uppercase"
                                    placeholder="Ej: MARZO - 1ERA QUINCENA"
                                    value={form.nombre}
                                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Fecha Inicio</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                                        value={form.fecha_inicio}
                                        onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-400 mb-1">Fecha Fin</label>
                                    <input
                                        type="date"
                                        required
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500"
                                        value={form.fecha_fin}
                                        onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Tasa BCV</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                                    value={form.tasa_bcv}
                                    onChange={(e) => setForm({ ...form, tasa_bcv: e.target.value })}
                                />
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold transition-all">Cancelar</button>
                                <button type="submit" className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg active:scale-95">Guardar Período</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, id: null })}
                onConfirm={() => handleDelete(confirmDelete.id)}
                title="Eliminar Período"
                message="¿Estás seguro de eliminar este período? Solo se podrá eliminar si no existen movimientos de nómina asociados a él."
            />
        </div>
    );
};

export default PayrollPeriods;
