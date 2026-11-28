import React, { useState, useEffect } from 'react';
import { Save, CheckSquare, Square, Search, Plus, Edit, Trash2, X } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollConfiguration = () => {
    const [cargos, setCargos] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedCargo, setSelectedCargo] = useState('');
    const [mapping, setMapping] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const [cargoRes, prodRes, mapRes] = await Promise.all([
                apiFetch('/api/payroll/cargos', { headers: authHeaders() }).then(r => r.json()),
                apiFetch('/api/payroll/products', { headers: authHeaders() }).then(r => r.json()),
                apiFetch('/api/payroll/config/mapping', { headers: authHeaders() }).then(r => r.json())
            ]);
            if (cargoRes.ok) {
                setCargos(cargoRes.data);
                if (cargoRes.data.length > 0) setSelectedCargo(cargoRes.data[0].id);
            }
            if (prodRes.ok) setProducts(prodRes.data);
            if (mapRes.ok) setMapping(mapRes.data);
        } catch (error) {
            console.error('Error fetching initial config data:', error);
        } finally {
            setLoading(false);
        }
    };

    const isChecked = (prodId) => {
        return mapping.some(m => m.tipo_empleado_id === Number(selectedCargo) && m.producto_id === prodId);
    };

    const toggleProduct = (prodId) => {
        const cargoId = Number(selectedCargo);
        if (isChecked(prodId)) {
            setMapping(mapping.filter(m => !(m.tipo_empleado_id === cargoId && m.producto_id === prodId)));
        } else {
            setMapping([...mapping, { tipo_empleado_id: cargoId, producto_id: prodId }]);
        }
    };

    const handleSave = async () => {
        const roleId = Number(selectedCargo);
        if (!Number.isInteger(roleId)) {
            alert('Selecciona un cargo primero.');
            return;
        }
        setSaving(true);
        try {
            const res = await apiFetch('/api/payroll/config/mapping', {
                method: 'POST',
                headers: authJsonHeaders(),
                body: JSON.stringify({
                    tipo_empleado_id: roleId,
                    mapping: mapping.filter(m => m.tipo_empleado_id === roleId)
                })
            }).then(r => r.json());

            if (res.ok) {
                alert('Configuración guardada con éxito.');
            } else {
                alert(res.error || 'Error al guardar la configuración.');
            }
        } catch (error) {
            console.error('Error saving configuration:', error);
        } finally {
            setSaving(false);
        }
    };

    const filteredProducts = products.filter(p =>
        p.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.ref.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectAllFiltered = () => {
        const cargoId = Number(selectedCargo);
        const newMapping = [...mapping];
        filteredProducts.forEach(p => {
            if (!newMapping.some(m => m.tipo_empleado_id === cargoId && m.producto_id === p.id)) {
                newMapping.push({ tipo_empleado_id: cargoId, producto_id: p.id });
            }
        });
        setMapping(newMapping);
    };

    const deselectAllFiltered = () => {
        const cargoId = Number(selectedCargo);
        const filteredIds = filteredProducts.map(p => p.id);
        setMapping(mapping.filter(m => !(m.tipo_empleado_id === cargoId && filteredIds.includes(m.producto_id))));
    };

    const [showCargoModal, setShowCargoModal] = useState(false);
    const [editingCargo, setEditingCargo] = useState(null);
    const [cargoForm, setCargoForm] = useState({ nombre: '', descripcion: '' });
    const [confirmDeleteCargo, setConfirmDeleteCargo] = useState({ isOpen: false, id: null });

    const handleOpenCargoModal = (cargo = null) => {
        if (cargo) {
            setEditingCargo(cargo);
            setCargoForm({ nombre: cargo.nombre, descripcion: cargo.descripcion || '' });
        } else {
            setEditingCargo(null);
            setCargoForm({ nombre: '', descripcion: '' });
        }
        setShowCargoModal(true);
    };

    const handleSaveCargo = async (e) => {
        e.preventDefault();
        try {
            const url = editingCargo ? `/api/payroll/cargos/${editingCargo.id}` : '/api/payroll/cargos';
            const method = editingCargo ? 'PUT' : 'POST';
            const res = await apiFetch(url, {
                method,
                headers: authJsonHeaders(),
                body: JSON.stringify(cargoForm)
            }).then(r => r.json());
            if (res.ok) {
                setShowCargoModal(false);
                fetchInitialData();
            } else {
                alert(res.error || 'Error al guardar el cargo');
            }
        } catch (error) {
            console.error('Error saving cargo:', error);
            alert('Error de red al guardar el cargo. ¿Está corriendo el servidor backend?');
        }
    };

    const handleDeleteCargo = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/cargos/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) {
                fetchInitialData();
            } else {
                alert(res.error || 'Error al eliminar el cargo');
            }
        } catch (error) {
            console.error('Error deleting cargo:', error);
        }
    };

    if (loading) return <div className="p-8 text-white">Cargando configuración...</div>;

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 text-white font-sans">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Configuración de Nómina</h1>
                    <p className="text-slate-400 mt-2">Gestiona cargos y define productos permitidos para cada uno.</p>
                </div>
                <button
                    onClick={() => handleOpenCargoModal()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-lg transition-all shadow-lg shadow-emerald-900/20 flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" /> Nuevo Cargo
                </button>
            </header>

            {/* Gestión de Cargos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cargos.map(c => (
                    <div key={c.id} className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex justify-between items-center group">
                        <div>
                            <h3 className="font-bold text-blue-400 uppercase">{c.nombre}</h3>
                            <p className="text-xs text-slate-500 truncate max-w-[150px]">{c.descripcion || 'Sin descripción'}</p>
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleOpenCargoModal(c)} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"><Edit size={16} /></button>
                            <button onClick={() => setConfirmDeleteCargo({ isOpen: true, id: c.id })} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-red-400"><Trash2 size={16} /></button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-xl space-y-6">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-1 space-y-2 w-full">
                        <label className="text-slate-400 text-sm font-bold uppercase tracking-wider">Mapeo: Tipo de Empleado (Cargo)</label>
                        <select
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5 focus:outline-none focus:border-blue-500"
                            value={selectedCargo}
                            onChange={(e) => setSelectedCargo(e.target.value)}
                        >
                            {cargos.map(c => (
                                <option key={c.id} value={c.id}>{c.nombre}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 space-y-2 w-full relative">
                        <label className="text-slate-400 text-sm font-bold uppercase tracking-wider">Buscar pieza permitida</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                                className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5 pl-10 focus:outline-none focus:border-blue-500"
                                placeholder="REF o descripción..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white font-bold py-2.5 px-6 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95"
                    >
                        <Save className="w-5 h-5" />
                        {saving ? 'Guardando...' : 'Guardar Mapeo'}
                    </button>
                </div>

                <div className="flex gap-4">
                    <button
                        onClick={selectAllFiltered}
                        className="bg-green-600/20 text-green-400 border border-green-600/30 hover:bg-green-600/30 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                    >
                        Seleccionar todos los visibles
                    </button>
                    <button
                        onClick={deselectAllFiltered}
                        className="bg-red-600/20 text-red-400 border border-red-600/30 hover:bg-red-600/30 px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                    >
                        Quitar todos los visibles
                    </button>
                    <span className="text-slate-500 text-xs self-center font-mono">
                        TOTAL PARA CARGO: {mapping.filter(m => m.tipo_empleado_id === Number(selectedCargo)).length}
                    </span>
                </div>
            </div>

            {/* Modal de Cargo */}
            {showCargoModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/20">
                            <h2 className="text-xl font-bold text-white">
                                {editingCargo ? 'Editar Cargo' : 'Nuevo Cargo'}
                            </h2>
                            <button onClick={() => setShowCargoModal(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSaveCargo} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Nombre del Cargo</label>
                                <input
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 uppercase"
                                    placeholder="Ej: COSTURERO"
                                    value={cargoForm.nombre}
                                    onChange={(e) => setCargoForm({ ...cargoForm, nombre: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1">Descripción</label>
                                <textarea
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 h-24 resize-none"
                                    placeholder="Opcional..."
                                    value={cargoForm.descripcion}
                                    onChange={(e) => setCargoForm({ ...cargoForm, descripcion: e.target.value })}
                                />
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCargoModal(false)}
                                    className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                                >
                                    Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 bg-slate-800/50 border-b border-slate-800 text-white font-bold">
                    Productos permitidos
                </div>
                <div className="overflow-y-auto max-h-[500px]">
                    <table className="w-full text-left">
                        <thead className="text-xs uppercase bg-slate-800/30 text-slate-400 font-bold border-b border-slate-800 sticky top-0">
                            <tr>
                                <th className="px-6 py-4 w-20">PERMITIR</th>
                                <th className="px-6 py-4 w-32">REF</th>
                                <th className="px-6 py-4">DESCRIPCIÓN</th>
                                <th className="px-6 py-4">CATEGORÍA</th>
                                <th className="px-6 py-4 text-right">PRECIO USD</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {filteredProducts.map((p) => (
                                <tr
                                    key={p.id}
                                    className="hover:bg-slate-800/30 transition-colors cursor-pointer"
                                    onClick={() => toggleProduct(p.id)}
                                >
                                    <td className="px-6 py-4">
                                        {isChecked(p.id) ? (
                                            <CheckSquare className="w-5 h-5 text-blue-500 fill-blue-500/10" />
                                        ) : (
                                            <Square className="w-5 h-5 text-slate-600" />
                                        )}
                                    </td>
                                    <td className="px-6 py-4 font-mono text-blue-400">{p.ref}</td>
                                    <td className="px-6 py-4">{p.descripcion}</td>
                                    <td className="px-6 py-4">
                                        <span className="bg-slate-800 px-2 py-1 rounded text-[10px] font-bold">
                                            {p.categoria}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-mono text-green-400">
                                        {Number(p.precio_usd).toFixed(4)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <ConfirmModal
                isOpen={confirmDeleteCargo.isOpen}
                onClose={() => setConfirmDeleteCargo({ isOpen: false, id: null })}
                onConfirm={() => handleDeleteCargo(confirmDeleteCargo.id)}
                title="Eliminar Cargo"
                message="¿Estás seguro de eliminar este cargo? Esta acción no se puede deshacer y fallará si existen empleados asignados a este cargo."
            />
        </div>
    );
};

export default PayrollConfiguration;
