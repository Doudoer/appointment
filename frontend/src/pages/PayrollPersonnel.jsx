import React, { useState, useEffect } from 'react';
import { Search, UserPlus, Users, Edit, Trash2, X, Save, ShieldCheck } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollPersonnel = () => {
    const [employees, setEmployees] = useState([]);
    const [cargos, setCargos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [confirmDeleteAlias, setConfirmDeleteAlias] = useState({ isOpen: false, id: null });
    const [confirmToggleStatus, setConfirmToggleStatus] = useState({ isOpen: false, emp: null });
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [formData, setFormData] = useState({
        nombre: '',
        apellido: '',
        cedula: '',
        tipo_empleado_id: '',
        salario_base_usd: 0,
        activo: 1
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [empRes, cargoRes] = await Promise.all([
                apiFetch('/api/payroll/employees', { headers: authHeaders() }).then(r => r.json()),
                apiFetch('/api/payroll/cargos', { headers: authHeaders() }).then(r => r.json())
            ]);
            if (empRes.ok) setEmployees(empRes.data);
            if (cargoRes.ok) setCargos(cargoRes.data);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (employee = null) => {
        if (employee) {
            setEditingEmployee(employee);
            setFormData({
                nombre: employee.nombre,
                apellido: employee.apellido,
                cedula: employee.cedula || '',
                tipo_empleado_id: employee.tipo_empleado_id,
                salario_base_usd: employee.salario_base_usd,
                activo: employee.activo
            });
        } else {
            setEditingEmployee(null);
            setFormData({
                nombre: '',
                apellido: '',
                cedula: '',
                tipo_empleado_id: cargos[0]?.id || '',
                salario_base_usd: 0,
                activo: 1
            });
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const url = editingEmployee ? `/api/payroll/employees/${editingEmployee.id}` : '/api/payroll/employees';
            const method = editingEmployee ? 'PUT' : 'POST';
            const res = await apiFetch(url, {
                method,
                headers: authJsonHeaders(),
                body: JSON.stringify(formData)
            }).then(r => r.json());
            if (res.ok) {
                setIsModalOpen(false);
                fetchData();
            }
        } catch (error) {
            console.error('Error saving employee:', error);
        }
    };

    const [showAliasModal, setShowAliasModal] = useState(false);
    const [selectedForAlias, setSelectedForAlias] = useState(null);
    const [aliases, setAliases] = useState([]);
    const [newAlias, setNewAlias] = useState('');

    useEffect(() => {
        if (showAliasModal) fetchAliases();
    }, [showAliasModal]);

    const fetchAliases = async () => {
        try {
            const res = await apiFetch('/api/payroll/aliases', { headers: authHeaders() }).then(r => r.json());
            if (res.ok) setAliases(res.data);
        } catch (error) {
            console.error('Error fetching aliases:', error);
        }
    };

    const handleAddAlias = async () => {
        if (!newAlias.trim()) return;
        try {
            const res = await apiFetch('/api/payroll/aliases', {
                method: 'POST',
                headers: authJsonHeaders(),
                body: JSON.stringify({ empleado_id: selectedForAlias.id, alias: newAlias })
            }).then(r => r.json());
            if (res.ok) {
                setNewAlias('');
                fetchAliases();
            }
        } catch (error) {
            console.error('Error adding alias:', error);
        }
    };

    const handleDeleteAlias = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/aliases/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) fetchAliases();
        } catch (error) {
            console.error('Error deleting alias:', error);
        }
    };

    const toggleStatus = async (emp) => {
        try {
            const res = await apiFetch(`/api/payroll/employees/${emp.id}`, {
                method: 'PUT',
                headers: authJsonHeaders(),
                body: JSON.stringify({ ...emp, activo: emp.activo ? 0 : 1 })
            }).then(r => r.json());
            if (res.ok) fetchData();
        } catch (error) {
            console.error('Error toggling employee status:', error);
        }
    };

    const filteredEmployees = employees.filter(emp =>
        `${emp.nombre} ${emp.apellido}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.cedula && emp.cedula.includes(searchTerm))
    );

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-6 text-white font-sans">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Personal Nómina</h1>
                    <p className="text-slate-400 mt-2">Gestión de empleados y sus identificadores (aliados).</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition-all shadow-lg shadow-blue-900/20 flex items-center gap-2"
                >
                    <UserPlus size={20} /> Nuevo Empleado
                </button>
            </header>

            <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar por nombre o cédula..."
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500 transition-colors"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-20 text-center text-slate-500">Cargando personal...</div>
                ) : filteredEmployees.length === 0 ? (
                    <div className="col-span-full py-20 text-center text-slate-500">No se encontraron empleados.</div>
                ) : (
                    filteredEmployees.map(emp => (
                        <div key={emp.id} className={`bg-slate-900/50 border border-slate-800 rounded-xl p-6 transition-all group relative overflow-hidden ${!emp.activo ? 'opacity-60 grayscale hover:grayscale-0' : 'hover:border-blue-500/50'}`}>
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 group-hover:scale-110 transition-transform">
                                    <Users size={28} />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => { setSelectedForAlias(emp); setShowAliasModal(true); }}
                                        className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-amber-400 transition-colors"
                                        title="Gestionar Aliases"
                                    >
                                        <ShieldCheck size={18} />
                                    </button>
                                    <button onClick={() => handleOpenModal(emp)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-blue-400 transition-colors">
                                        <Edit size={18} />
                                    </button>
                                    <button onClick={() => setConfirmToggleStatus({ isOpen: true, emp })} className={`p-2 rounded-lg transition-colors ${emp.activo ? 'bg-slate-800 hover:bg-slate-700 text-red-500' : 'bg-green-500/20 hover:bg-green-500/30 text-green-400'}`} title={emp.activo ? "Desactivar Empleado" : "Activar Empleado"}>
                                        {emp.activo ? <Trash2 size={18} /> : <ShieldCheck size={18} />}
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-xl font-bold text-white mb-1">{emp.nombre} {emp.apellido}</h3>
                            <div className="space-y-2">
                                <p className="text-sm text-slate-400 flex items-center gap-2">
                                    <span className="bg-slate-800 px-2 py-0.5 rounded text-[10px] font-bold text-emerald-400 uppercase tracking-wider">{emp.cargo_nombre}</span>
                                </p>
                                <p className="text-xs text-slate-500">Cédula: <span className="text-slate-300 font-mono">{emp.cedula || 'N/A'}</span></p>
                                {emp.cargo_nombre === 'ADMINISTRATIVO' && (
                                    <p className="text-xs text-slate-500">Salario: <span className="text-green-400 font-mono text-sm">${emp.salario_base_usd}</span></p>
                                )}
                            </div>

                            <div className="mt-4 flex items-center justify-between">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${emp.activo ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {emp.activo ? 'Activo' : 'Inactivo'}
                                </span>
                                <div className="flex -space-x-2">
                                    {/* Placeholder for alias bubbles if we want to show count */}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Modal de Aliases */}
            {showAliasModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[60] p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/20">
                            <div>
                                <h2 className="text-xl font-bold text-white">Aliases (Nombres en Excel)</h2>
                                <p className="text-xs text-slate-400 mt-1">Para: {selectedForAlias?.nombre} {selectedForAlias?.apellido}</p>
                            </div>
                            <button onClick={() => setShowAliasModal(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="flex gap-2">
                                <input
                                    className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                    placeholder="Ej: DOUGLAS V."
                                    value={newAlias}
                                    onChange={(e) => setNewAlias(e.target.value.toUpperCase())}
                                />
                                <button
                                    onClick={handleAddAlias}
                                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold"
                                >
                                    Agregar
                                </button>
                            </div>

                            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                <label className="text-[10px] font-bold text-slate-500 uppercase">Aliases Registrados</label>
                                {aliases.filter(a => a.empleado_id === selectedForAlias?.id).length === 0 ? (
                                    <p className="text-sm text-slate-600 italic">No hay aliases registrados.</p>
                                ) : (
                                    aliases.filter(a => a.empleado_id === selectedForAlias?.id).map(a => (
                                        <div key={a.id} className="flex justify-between items-center bg-slate-800/50 p-3 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors">
                                            <span className="text-sm font-mono text-slate-300">{a.alias}</span>
                                            <button onClick={() => setConfirmDeleteAlias({ isOpen: true, id: a.id })} className="text-red-500 hover:text-red-400 p-1">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Empleado */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
                        <div className="px-6 py-4 border-b border-slate-700 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-white">
                                {editingEmployee ? 'Editar Empleado' : 'Nuevo Empleado'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Nombres</label>
                                    <input
                                        required
                                        type="text"
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                        value={formData.nombre}
                                        onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Apellidos</label>
                                    <input
                                        required
                                        type="text"
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                        value={formData.apellido}
                                        onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Cédula</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                    value={formData.cedula}
                                    onChange={(e) => setFormData({ ...formData, cedula: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Cargo / Tipo</label>
                                <select
                                    required
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                    value={formData.tipo_empleado_id}
                                    onChange={(e) => setFormData({ ...formData, tipo_empleado_id: e.target.value })}
                                >
                                    <option value="">Seleccione un cargo</option>
                                    {cargos.map(c => (
                                        <option key={c.id} value={c.id}>{c.nombre}</option>
                                    ))}
                                </select>
                            </div>
                            {formData.tipo_empleado_id == cargos.find(c => c.nombre === 'ADMINISTRATIVO')?.id && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Salario Base (USD)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                                        value={formData.salario_base_usd}
                                        onChange={(e) => setFormData({ ...formData, salario_base_usd: Number(e.target.value) })}
                                    />
                                </div>
                            )}
                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors font-medium"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
                                >
                                    <Save size={20} /> Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDeleteAlias.isOpen}
                onClose={() => setConfirmDeleteAlias({ isOpen: false, id: null })}
                onConfirm={() => handleDeleteAlias(confirmDeleteAlias.id)}
                title="Eliminar Alias"
                message="¿Estás seguro de eliminar este alias del empleado?"
            />

            <ConfirmModal
                isOpen={confirmToggleStatus.isOpen}
                onClose={() => setConfirmToggleStatus({ isOpen: false, emp: null })}
                onConfirm={() => toggleStatus(confirmToggleStatus.emp)}
                title={confirmToggleStatus.emp?.activo ? "Desactivar Empleado" : "Activar Empleado"}
                message={`¿Estás seguro de ${confirmToggleStatus.emp?.activo ? 'desactivar' : 'activar'} a este empleado en el sistema de nómina?`}
                isDestructive={confirmToggleStatus.emp?.activo ? true : false}
            />
        </div>
    );
};

export default PayrollPersonnel;
