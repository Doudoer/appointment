import React, { useState, useEffect } from 'react';
import { Scissors, Plus, Search, Calendar, Save, Trash2, Calculator, Info, User, CheckCircle2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollProduction = () => {
    const [periods, setPeriods] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [products, setProducts] = useState([]);

    const [selectedPeriod, setSelectedPeriod] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [localProduction, setLocalProduction] = useState([]);
    const [loading, setLoading] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });

    const [newItem, setNewItem] = useState({
        producto_id: '',
        cantidad: '',
        precio_usd: 0
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [perRes, empRes] = await Promise.all([
                apiFetch('/api/payroll/periods', { headers: authHeaders() }).then(r => r.json()),
                apiFetch('/api/payroll/employees', { headers: authHeaders() }).then(r => r.json())
            ]);
            if (perRes.ok) {
                setPeriods(perRes.data);
                if (perRes.data.length > 0) setSelectedPeriod(perRes.data[0].id);
            }
            if (empRes.ok) setEmployees(empRes.data);
        } catch (error) {
            console.error('Error fetching initial data:', error);
        }
    };

    // Strict rule: Fetch products based on employee's cargo
    useEffect(() => {
        if (selectedEmployee) {
            fetchCargoProducts();
            fetchExistingProduction();
        } else {
            setProducts([]);
            setLocalProduction([]);
        }
    }, [selectedEmployee, selectedPeriod]);

    const fetchCargoProducts = async () => {
        try {
            const res = await apiFetch(`/api/payroll/products?cargo_id=${selectedEmployee.tipo_empleado_id}`, {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) setProducts(res.data);
        } catch (error) {
            console.error('Error fetching filtered products:', error);
        }
    };

    const fetchExistingProduction = async () => {
        if (!selectedPeriod || !selectedEmployee) return;
        setLoading(true);
        try {
            const res = await apiFetch(`/api/payroll/production/${selectedPeriod}/${selectedEmployee.id}`, {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) setLocalProduction(res.data);
        } catch (error) {
            console.error('Error fetching production:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddProduction = async (e) => {
        e.preventDefault();
        if (!newItem.producto_id || !newItem.cantidad) return;

        const product = products.find(p => p.id == newItem.producto_id);
        const payload = {
            periodo_id: selectedPeriod,
            empleado_id: selectedEmployee.id,
            producto_id: newItem.producto_id,
            cantidad: newItem.cantidad,
            precio_usd: product.precio_usd
        };

        try {
            const res = await apiFetch('/api/payroll/production', {
                method: 'POST',
                headers: authJsonHeaders(),
                body: JSON.stringify(payload)
            }).then(r => r.json());
            if (res.ok) {
                fetchExistingProduction();
                setNewItem({ producto_id: '', cantidad: '', precio_usd: 0 });
            }
        } catch (error) {
            console.error('Error adding production:', error);
        }
    };

    const handleDeleteProduction = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/production/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) fetchExistingProduction();
        } catch (error) {
            console.error('Error deleting production:', error);
        }
    };

    const totalPeriodo = localProduction.reduce((acc, curr) => acc + (Number(curr.cantidad) * Number(curr.precio_usd)), 0);

    return (
        <>
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Scissors className="text-blue-400" /> Registro de Producción
                    </h1>
                    <p className="text-gray-400">Control de destajo por empleado y período</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Panel de Selección */}
                <div className="lg:col-span-1 space-y-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                        <label className="block text-sm font-medium text-gray-400 mb-2">Seleccionar Período</label>
                        <select
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:outline-none focus:border-blue-500"
                            value={selectedPeriod}
                            onChange={(e) => setSelectedPeriod(e.target.value)}
                        >
                            {periods.map(p => (
                                <option key={p.id} value={p.id}>{p.nombre} ({new Date(p.fecha_inicio).toLocaleDateString()})</option>
                            ))}
                        </select>
                    </div>

                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 max-h-[500px] flex flex-col">
                        <label className="block text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                            <User size={16} /> Empleados
                        </label>
                        <div className="overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                            {employees.map(emp => (
                                <button
                                    key={emp.id}
                                    onClick={() => setSelectedEmployee(emp)}
                                    className={`w-full text-left p-3 rounded-lg transition-all border ${selectedEmployee?.id === emp.id
                                        ? 'bg-blue-600/20 border-blue-600/50 text-white'
                                        : 'bg-slate-900/50 border-slate-700 text-gray-400 hover:border-slate-500'
                                        }`}
                                >
                                    <p className="font-medium text-sm">{emp.nombre} {emp.apellido}</p>
                                    <p className="text-xs opacity-60 uppercase">{emp.cargo_nombre}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Panel de Producción */}
                <div className="lg:col-span-3">
                    {!selectedEmployee ? (
                        <div className="h-full bg-slate-800/20 border border-dashed border-slate-700 rounded-xl flex flex-col items-center justify-center p-10 text-center">
                            <User className="text-slate-700 mb-4" size={48} />
                            <h2 className="text-lg text-slate-500">Seleccione un empleado para registrar producción</h2>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Dashboard rápido del empleado */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                                    <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Empleado</p>
                                    <p className="text-lg text-white font-bold">{selectedEmployee.nombre} {selectedEmployee.apellido}</p>
                                    <p className="text-xs text-blue-400">{selectedEmployee.cargo_nombre}</p>
                                </div>
                                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                                    <p className="text-xs text-gray-400 uppercase font-semibold mb-1">Total Producción ($)</p>
                                    <p className="text-2xl text-emerald-400 font-mono font-bold">${totalPeriodo.toFixed(2)}</p>
                                </div>
                                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex items-center justify-center">
                                    <div className="text-center">
                                        <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500 mb-1 inline-block">
                                            <CheckCircle2 size={20} />
                                        </div>
                                        <p className="text-xs text-emerald-400">Cargo validado para destajo</p>
                                    </div>
                                </div>
                            </div>

                            {/* Formulario de Registro - REGLA ESTRICTA DE FILTRADO */}
                            {selectedEmployee.cargo_nombre !== 'ADMINISTRATIVO' ? (
                                <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg">
                                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                        <Plus className="text-blue-400" size={20} /> Registrar Piezas
                                    </h3>
                                    <form onSubmit={handleAddProduction} className="flex flex-wrap items-end gap-4">
                                        <div className="flex-1 min-w-[300px]">
                                            <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Pieza / Operación ({products.length})</label>
                                            <select
                                                required
                                                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                                                value={newItem.producto_id}
                                                onChange={(e) => {
                                                    const prod = products.find(p => p.id == e.target.value);
                                                    setNewItem({ ...newItem, producto_id: e.target.value, precio_usd: prod?.precio_usd || 0 });
                                                }}
                                            >
                                                <option value="">Seleccione operación...</option>
                                                {products.map(p => (
                                                    <option key={p.id} value={p.id}>{p.ref} - {p.descripcion} (${p.precio_usd})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="w-24">
                                            <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Cant.</label>
                                            <input
                                                required
                                                type="number"
                                                step="0.01"
                                                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-mono"
                                                value={newItem.cantidad}
                                                onChange={(e) => setNewItem({ ...newItem, cantidad: e.target.value })}
                                            />
                                        </div>
                                        <div className="w-28">
                                            <label className="block text-xs text-gray-400 mb-1 uppercase font-bold">Precio Unit.</label>
                                            <div className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-2.5 text-gray-400 font-mono">
                                                ${Number(newItem.precio_usd).toFixed(2)}
                                            </div>
                                        </div>
                                        <button
                                            type="submit"
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg flex items-center gap-2 transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                                        >
                                            <Save size={20} /> Registrar
                                        </button>
                                    </form>
                                </div>
                            ) : (
                                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex gap-4 text-amber-200">
                                    <Info className="shrink-0" />
                                    <p className="text-sm">
                                        El personal <strong>Administrativo</strong> no cobra por destajo. Sus pagos se gestionan automáticamente por semana laboral en el resumen final.
                                    </p>
                                </div>
                            )}

                            {/* Listado de producción del período */}
                            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl">
                                <div className="p-4 border-b border-slate-700 flex justify-between items-center">
                                    <h3 className="font-semibold text-white">Detalle de Producción - {periods.find(p => p.id == selectedPeriod)?.nombre}</h3>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead>
                                            <tr className="bg-slate-900/50 text-gray-400 border-b border-slate-700 uppercase text-[10px] tracking-wider">
                                                <th className="px-6 py-4 font-bold">REF</th>
                                                <th className="px-6 py-4 font-bold">Operación</th>
                                                <th className="px-6 py-4 font-bold text-right">Cant.</th>
                                                <th className="px-6 py-4 font-bold text-right">Precio ($)</th>
                                                <th className="px-6 py-4 font-bold text-right font-mono">Total ($)</th>
                                                <th className="px-6 py-4 text-center">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700 font-mono">
                                            {loading ? (
                                                <tr><td colSpan="6" className="text-center py-10 text-gray-500">Buscando registros...</td></tr>
                                            ) : localProduction.length === 0 ? (
                                                <tr><td colSpan="6" className="text-center py-10 text-gray-600 italic">No hay registros para este período.</td></tr>
                                            ) : (
                                                localProduction.map((item) => (
                                                    <tr key={item.id} className="hover:bg-slate-700/30 transition-colors group">
                                                        <td className="px-6 py-4 text-blue-400 font-bold">{item.ref}</td>
                                                        <td className="px-6 py-4 text-gray-300 font-sans">{item.descripcion}</td>
                                                        <td className="px-6 py-4 text-right">{Number(item.cantidad).toFixed(2)}</td>
                                                        <td className="px-6 py-4 text-right">${Number(item.precio_usd).toFixed(2)}</td>
                                                        <td className="px-6 py-4 text-right text-emerald-400 font-bold">${(item.cantidad * item.precio_usd).toFixed(2)}</td>
                                                        <td className="px-6 py-4 text-center">
                                                            <button
                                                                onClick={() => setConfirmDelete({ isOpen: true, id: item.id })}
                                                                className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-all"
                                                                title="Eliminar registro"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                        {localProduction.length > 0 && (
                                            <tfoot className="bg-slate-900/30">
                                                <tr>
                                                    <td colSpan="4" className="px-6 py-4 text-right font-bold text-gray-400">TOTAL PRODUCCIÓN DEL PERÍODO:</td>
                                                    <td className="px-6 py-4 text-right text-emerald-400 font-bold text-lg">${totalPeriodo.toFixed(2)}</td>
                                                    <td></td>
                                                </tr>
                                            </tfoot>
                                        )}
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
        <ConfirmModal
            isOpen={confirmDelete.isOpen}
            onClose={() => setConfirmDelete({ isOpen: false, id: null })}
            onConfirm={() => {
                if (confirmDelete.id) {
                    handleDeleteProduction(confirmDelete.id);
                }
                setConfirmDelete({ isOpen: false, id: null });
            }}
            title="Eliminar registro"
            message="¿Seguro que deseas eliminar este detalle de producción? Esta acción no se puede deshacer."
        />
        </>
    );
};

export default PayrollProduction;
