import React, { useState, useEffect } from 'react';
import { Search, Plus, Users, Save, X, Edit2, Trash2 } from 'lucide-react';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import { apiFetch } from '../lib/api';

const Clients = () => {
    const [clientes, setClientes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [name, setName] = useState('');
    const [rifType, setRifType] = useState('V');
    const [rifNumber, setRifNumber] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [saving, setSaving] = useState(false);
    const [editId, setEditId] = useState(null);
    const [clientToDelete, setClientToDelete] = useState(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 7;

    useEffect(() => {
        fetchClients();
    }, [search]); // Very rudimental search by fetching all and filtering, or relying on API if we setup API search for clients.
    // Wait, current API GET for clients returns ALL, let's filter client side to preserve bandwidth if small.

    const [allClientes, setAllClientes] = useState([]);

    const fetchClients = async () => {
        setLoading(true);
        try {
            const resp = await apiFetch(`/api/clientes`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const result = await resp.json();
            if (result.ok) {
                setAllClientes(result.data);
            }
        } catch (error) {
            console.error('Error fetching clientes:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredClients = allClientes.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.rif_ci && c.rif_ci.includes(search))
    );

    // Pagination Calculations
    const totalPages = Math.ceil(filteredClients.length / ITEMS_PER_PAGE) || 1;
    const paginatedClients = filteredClients.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search]);

    const handleOpenEdit = (client) => {
        setEditId(client.id);
        setName(client.name || '');
        if (client.rif_ci) {
            const parts = client.rif_ci.split('-');
            if (parts.length > 1) {
                setRifType(parts[0]);
                setRifNumber(parts.slice(1).join('-'));
            } else {
                setRifType('V');
                setRifNumber(client.rif_ci);
            }
        } else {
            setRifType('V');
            setRifNumber('');
        }
        setPhone(client.phone || '');
        setAddress(client.address || '');
        setShowModal(true);
    };

    const handleOpenNew = () => {
        setEditId(null);
        setName('');
        setRifType('V');
        setRifNumber('');
        setPhone('');
        setAddress('');
        setShowModal(true);
    };

    const handleSaveClient = async () => {
        if (!name) return alert("Falta el nombre de cliente");
        setSaving(true);
        try {
            const fullRif = rifNumber.trim() ? `${rifType}-${rifNumber}` : null;
            const url = editId ? `/api/clientes/${editId}` : '/api/clientes';
            const method = editId ? 'PUT' : 'POST';

            const resp = await apiFetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ name, rif_ci: fullRif, phone, address })
            });
            const result = await resp.json();
            if (result.ok) {
                setShowModal(false);
                fetchClients();
            } else {
                alert("Error: " + result.error);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteClient = async () => {
        if (!clientToDelete) return;
        const res = await apiFetch(`/api/clientes/${clientToDelete.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Error al eliminar cliente');

        setClientToDelete(null);
        fetchClients();
    };

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white">Directorio de Clientes</h1>
                    <p className="text-gray-400 mt-1">Busca y administra información de clientes.</p>
                </div>
                <button onClick={handleOpenNew} className="btn-primary flex items-center gap-2">
                    <Plus size={20} />
                    <span>Nuevo Cliente</span>
                </button>
            </div>

            <div className="glass-panel overflow-hidden flex-1 min-h-[500px] flex flex-col relative z-10">
                {/* Controls */}
                <div className="p-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4 text-neon-blue bg-neon-blue/10 border border-neon-blue/20 px-4 py-2 rounded-xl">
                        <Users size={20} />
                        <span className="font-semibold">{allClientes.length} Clientes</span>
                    </div>
                    <div className="relative w-full md:w-auto">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Buscar cliente..."
                            className="input-premium py-2 pl-10 h-10 text-sm w-full md:min-w-[300px]"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/5 text-xs uppercase tracking-wider text-gray-400 border-b border-white/10">
                                <th className="p-4 pl-6">Nombre del Cliente</th>
                                <th className="p-4">RIF/CI</th>
                                <th className="p-4">Teléfono</th>
                                <th className="p-4">Dirección</th>
                                <th className="p-4 pr-6 text-center w-16">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="text-center py-10 text-neon-blue">Cargando portafolio de clientes...</td>
                                </tr>
                            ) : paginatedClients.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center py-10 text-gray-500 italic">No se encontraron clientes.</td>
                                </tr>
                            ) : (
                                paginatedClients.map((client, idx) => (
                                    <tr
                                        key={client.id}
                                        className="border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer"
                                        style={{ animationDelay: `${idx * 15}ms`, animation: 'fadeIn 0.2s ease-out forwards' }}
                                    >
                                        <td className="p-4 pl-6 text-sm font-semibold text-white group-hover:text-neon-blue transition-colors">
                                            {client.name}
                                        </td>
                                        <td className="p-4 text-sm text-gray-300">
                                            {client.rif_ci ? (
                                                <span className="bg-white/5 border border-white/10 rounded-md px-2 py-1 text-xs">{client.rif_ci}</span>
                                            ) : <span className="text-gray-600">-</span>}
                                        </td>
                                        <td className="p-4 text-sm text-gray-400">{client.phone || '-'}</td>
                                        <td className="p-4 text-sm text-gray-400 truncate max-w-xs">{client.address || '-'}</td>
                                        <td className="p-4 pr-6 text-center">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleOpenEdit(client); }}
                                                className="p-2 text-neon-blue hover:text-neon-blue transition-colors rounded-lg hover:bg-neon-blue/10 border border-transparent hover:border-neon-blue/30"
                                                title="Editar Cliente"
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setClientToDelete(client); }}
                                                className="p-2 text-rose-500 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 ml-2"
                                                title="Eliminar Cliente"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="p-4 border-t border-white/5 flex justify-between items-center text-sm text-gray-400">
                        <div>
                            Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} al {Math.min(currentPage * ITEMS_PER_PAGE, filteredClients.length)} de {filteredClients.length} registros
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

            {/* Modal Agregar Cliente */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
                    <div className="glass-card max-w-lg w-full p-6 relative border border-white/20">
                        <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                            <X size={24} />
                        </button>
                        <h2 className="text-2xl text-white font-bold mb-6">{editId ? 'Editar Cliente' : 'Nuevo Cliente'}</h2>

                        <div className="flex flex-col gap-4">
                            <div className="space-y-1">
                                <label className="text-sm text-gray-400 ml-1">Razón Social o Nombre</label>
                                <input type="text" className="input-premium" value={name} onChange={e => setName(e.target.value)} />
                            </div>

                            <div className="flex gap-2">
                                <div className="w-24 space-y-1">
                                    <label className="text-sm text-gray-400 ml-1">Tipo</label>
                                    <select className="input-premium appearance-none" value={rifType} onChange={e => setRifType(e.target.value)}>
                                        <option value="V">V</option>
                                        <option value="E">E</option>
                                        <option value="J">J</option>
                                        <option value="G">G</option>
                                    </select>
                                </div>
                                <div className="flex-1 space-y-1">
                                    <label className="text-sm text-gray-400 ml-1">Cédula o RIF</label>
                                    <input type="text" className="input-premium" placeholder="Ej. 12345678" value={rifNumber} onChange={e => setRifNumber(e.target.value)} />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm text-gray-400 ml-1">Teléfono</label>
                                <input type="text" className="input-premium" placeholder="Ej. 0414-0000000" value={phone} onChange={e => setPhone(e.target.value)} />
                            </div>

                            <div className="space-y-1">
                                <label className="text-sm text-gray-400 ml-1">Dirección</label>
                                <input type="text" className="input-premium" value={address} onChange={e => setAddress(e.target.value)} />
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end gap-3">
                            <button disabled={saving} onClick={() => setShowModal(false)} className="btn-secondary">Cancelar</button>
                            <button disabled={saving} onClick={handleSaveClient} className="btn-primary flex items-center gap-2">
                                <Save size={18} /> {saving ? 'Guardando...' : (editId ? 'Guardar Cambios' : 'Guardar Cliente')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {clientToDelete && (
                <DeleteConfirmModal
                    itemType="Cliente"
                    itemName={clientToDelete.name}
                    onClose={() => setClientToDelete(null)}
                    onConfirm={handleDeleteClient}
                />
            )}
        </div>
    );
};

export default Clients;
