import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Calendar, User } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollAdvances = () => {
    const [periods, setPeriods] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [selectedPeriod, setSelectedPeriod] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [advances, setAdvances] = useState([]);
    const [loading, setLoading] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });

    const [formData, setFormData] = useState({
        tipo: 'ADELANTO',
        monto_usd: '',
        nota: ''
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedPeriod && selectedEmployee) {
            fetchAdvances();
        }
    }, [selectedPeriod, selectedEmployee]);

    const fetchInitialData = async () => {
        try {
            const [perRes, empRes] = await Promise.all([
                apiFetch('/api/payroll/periods', { headers: authHeaders() }).then(r => r.json()),
                apiFetch('/api/payroll/employees', { headers: authHeaders() }).then(r => r.json())
            ]);
            if (perRes.ok) setPeriods(perRes.data);
            if (empRes.ok) setEmployees(empRes.data);

            if (perRes.data.length > 0) setSelectedPeriod(perRes.data[0].id);
        } catch (error) {
            console.error('Error fetching initial data:', error);
        }
    };

    const fetchAdvances = async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/api/payroll/advances/${selectedPeriod}/${selectedEmployee}`, {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) setAdvances(res.data);
        } catch (error) {
            console.error('Error fetching advances:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!selectedPeriod || !selectedEmployee || !formData.monto_usd) return;

        try {
            const res = await apiFetch('/api/payroll/advances', {
                method: 'POST',
                headers: authJsonHeaders(),
                body: JSON.stringify({
                    periodo_id: selectedPeriod,
                    empleado_id: selectedEmployee,
                    ...formData,
                    fecha: new Date().toISOString().split('T')[0]
                })
            }).then(r => r.json());

            if (res.ok) {
                setFormData({ tipo: 'ADELANTO', monto_usd: '', nota: '' });
                fetchAdvances();
            }
        } catch (error) {
            console.error('Error adding advance:', error);
        }
    };

    const handleDelete = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/advances/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) fetchAdvances();
        } catch (error) {
            console.error('Error deleting advance:', error);
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-white">Adelantos</h1>
                <p className="text-slate-400 mt-2">Registro de adelantos, efectivo y pendientes por empleado/período.</p>
            </header>

            <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-xl space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-slate-400 text-sm flex items-center gap-2">
                            <Calendar className="w-4 h-4" /> Período
                        </label>
                        <select
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            value={selectedPeriod}
                            onChange={(e) => setSelectedPeriod(e.target.value)}
                        >
                            <option value="">Selecciona período</option>
                            {periods.map(p => (
                                <option key={p.id} value={p.id}>{p.nombre} ({p.fecha_inicio} - {p.fecha_fin})</option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-slate-400 text-sm flex items-center gap-2">
                            <User className="w-4 h-4" /> Empleado
                        </label>
                        <select
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            value={selectedEmployee}
                            onChange={(e) => setSelectedEmployee(e.target.value)}
                        >
                            <option value="">Selecciona empleado</option>
                            {employees.map(e => (
                                <option key={e.id} value={e.id}>{e.nombre} {e.apellido} - {e.cargo_nombre}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="space-y-2">
                        <label className="text-slate-400 text-sm">Tipo</label>
                        <select
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            value={formData.tipo}
                            onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                        >
                            <option value="ADELANTO">ADELANTO</option>
                            <option value="EFECTIVO">EFECTIVO</option>
                            <option value="AHORRO">AHORRO</option>
                            <option value="PENDIENTE">PENDIENTE</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-slate-400 text-sm">Monto USD</label>
                        <input
                            type="number" step="0.01"
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            placeholder="0.00"
                            value={formData.monto_usd}
                            onChange={(e) => setFormData({ ...formData, monto_usd: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-slate-400 text-sm">Nota</label>
                        <input
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            placeholder="Opcional..."
                            value={formData.nota}
                            onChange={(e) => setFormData({ ...formData, nota: e.target.value })}
                        />
                    </div>
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2"
                        disabled={!selectedEmployee}
                    >
                        <Plus className="w-5 h-5" /> Agregar
                    </button>
                </form>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 bg-slate-800/50 border-b border-slate-800 text-white font-bold">
                    Movimientos
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="text-xs uppercase bg-slate-800/30 text-slate-400 font-bold border-b border-slate-800">
                            <tr>
                                <th className="px-6 py-4">Fecha</th>
                                <th className="px-6 py-4">Tipo</th>
                                <th className="px-6 py-4">Monto ($)</th>
                                <th className="px-6 py-4">Nota</th>
                                <th className="px-6 py-4 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 text-white">
                            {advances.length > 0 ? advances.map((adv) => (
                                <tr key={adv.id} className="hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-4">{adv.fecha}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${adv.tipo === 'ADELANTO' ? 'bg-orange-500/20 text-orange-400' :
                                            adv.tipo === 'EFECTIVO' ? 'bg-green-500/20 text-green-400' :
                                                'bg-blue-500/20 text-blue-400'
                                            }`}>
                                            {adv.tipo}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 font-mono">${Number(adv.monto_usd).toFixed(2)}</td>
                                    <td className="px-6 py-4 text-slate-400 truncate max-w-[200px]">{adv.nota || '-'}</td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => setConfirmDelete({ isOpen: true, id: adv.id })}
                                            className="text-red-400 hover:text-red-300 transition-colors"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500 italic">
                                        Sin movimientos registrados.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, id: null })}
                onConfirm={() => handleDelete(confirmDelete.id)}
                title="Eliminar Registro"
                message="¿Estás seguro de eliminar este adelanto o deducción? Esta acción afectará el total a cobrar en la nómina."
            />
        </div >
    );
};

export default PayrollAdvances;
