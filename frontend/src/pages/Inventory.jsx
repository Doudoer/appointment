import React, { useState, useEffect } from 'react';
import { Search, Plus, Package, Edit, Trash2, X, Save } from 'lucide-react';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import { apiFetch } from '../lib/api';

const Inventory = () => {
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // Modal state for adding product
    const [showModal, setShowModal] = useState(false);
    const [newDesc, setNewDesc] = useState('');
    const [newPrice, setNewPrice] = useState(0);
    const [newStock, setNewStock] = useState(0);
    const [saving, setSaving] = useState(false);
    const [editId, setEditId] = useState(null);
    const [productToDelete, setProductToDelete] = useState(null);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 7;

    useEffect(() => {
        fetchProducts();
        setCurrentPage(1);
    }, [search]);

    // Pagination Calculations
    const totalPages = Math.ceil(productos.length / ITEMS_PER_PAGE) || 1;
    const paginatedProductos = productos.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const resp = await apiFetch(`/api/productos?search=${encodeURIComponent(search)}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const result = await resp.json();
            if (result.ok) {
                setProductos(result.data);
            }
        } catch (error) {
            console.error('Error fetching productos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenEdit = (prod) => {
        setEditId(prod.id);
        setNewDesc(prod.description || '');
        setNewPrice(Number(prod.price_usd) || 0);
        setNewStock(Number(prod.stock) || 0);
        setShowModal(true);
    };

    const handleOpenNew = () => {
        setEditId(null);
        setNewDesc('');
        setNewPrice(0);
        setNewStock(0);
        setShowModal(true);
    };

    const handleSaveProduct = async () => {
        if (!newDesc || newPrice < 0 || newStock < 0) return alert("Datos inválidos");
        setSaving(true);
        try {
            const url = editId ? `/api/productos/${editId}` : '/api/productos';
            const method = editId ? 'PUT' : 'POST';

            const resp = await apiFetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ description: newDesc, price_usd: newPrice, stock: newStock })
            });
            const result = await resp.json();
            if (result.ok) {
                setShowModal(false);
                fetchProducts();
            } else {
                alert("Error: " + result.error);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteProduct = async () => {
        if (!productToDelete) return;
        const res = await apiFetch(`/api/productos/${productToDelete.id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Error al eliminar producto');

        setProductToDelete(null);
        fetchProducts();
    };

    return (
        <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white">Catálogo de Inventario</h1>
                    <p className="text-gray-400 mt-1">Gestiona productos, precios y niveles de stock.</p>
                </div>
                <button onClick={handleOpenNew} className="btn-primary flex items-center gap-2">
                    <Plus size={20} />
                    <span>Agregar Producto</span>
                </button>
            </div>

            <div className="glass-panel overflow-hidden flex-1 min-h-[500px] flex flex-col relative z-10">
                {/* Controls */}
                <div className="p-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-xl">
                        <Package size={20} />
                        <span className="font-semibold">{productos.length} Productos</span>
                    </div>
                    <div className="relative w-full md:w-auto">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Buscar por código o descripción..."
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
                                <th className="p-4 pl-6">Código</th>
                                <th className="p-4">Descripción</th>
                                <th className="p-4 text-center">Stock</th>
                                <th className="p-4 text-right">Precio (USD)</th>
                                <th className="p-4 pr-6 text-center w-16">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-10 text-neon-blue">Cargando catálogo...</td>
                                </tr>
                            ) : paginatedProductos.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-10 text-gray-500 italic">No se encontraron productos.</td>
                                </tr>
                            ) : (
                                paginatedProductos.map((prod, idx) => (
                                    <tr
                                        key={prod.id}
                                        className="border-b border-white/5 hover:bg-white/5 transition-colors group cursor-pointer"
                                        style={{ animationDelay: `${idx * 15}ms`, animation: 'fadeIn 0.2s ease-out forwards' }}
                                    >
                                        <td className="p-4 pl-6 text-sm">
                                            <span className="font-bold text-neon-blue px-2 py-1 bg-neon-blue/10 border border-neon-blue/20 rounded-lg">{prod.product_code}</span>
                                        </td>
                                        <td className="p-4 text-sm text-gray-200 uppercase">{prod.description}</td>
                                        <td className="p-4 text-center">
                                            <span className={`px-2 py-1 rounded-lg font-bold text-xs ${Number(prod.stock) < 5 ? 'bg-rose-500/20 text-rose-500 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'}`}>
                                                {prod.stock || 0}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right font-semibold text-emerald-400">${Number(prod.price_usd).toFixed(2)}</td>
                                        <td className="p-4 pr-6 text-center">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleOpenEdit(prod); }}
                                                className="p-2 text-neon-blue hover:text-neon-blue transition-colors rounded-lg hover:bg-neon-blue/10 border border-transparent hover:border-neon-blue/30"
                                                title="Editar Producto"
                                            >
                                                <Edit size={18} />
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setProductToDelete(prod); }}
                                                className="p-2 text-rose-500 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 ml-2"
                                                title="Eliminar Producto"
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
                            Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} al {Math.min(currentPage * ITEMS_PER_PAGE, productos.length)} de {productos.length} registros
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

            {/* Modal Agregar Producto */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
                    <div className="glass-card max-w-md w-full p-6 relative border border-white/20">
                        <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
                            <X size={24} />
                        </button>
                        <h2 className="text-2xl text-white font-bold mb-6">{editId ? 'Editar Producto' : 'Nuevo Producto'}</h2>

                        <div className="flex flex-col gap-4">
                            <div className="space-y-1">
                                <label className="text-sm text-gray-400 ml-1">Descripción</label>
                                <input
                                    type="text"
                                    className="input-premium"
                                    placeholder="Ej. FILTRO DE ACEITE"
                                    value={newDesc}
                                    onChange={e => setNewDesc(e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm text-gray-400 ml-1">Stock</label>
                                    <input
                                        type="number"
                                        className="input-premium"
                                        value={newStock}
                                        onChange={e => setNewStock(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm text-gray-400 ml-1">Precio USD</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="input-premium"
                                        value={newPrice}
                                        onChange={e => setNewPrice(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end gap-3">
                            <button disabled={saving} onClick={() => setShowModal(false)} className="btn-secondary">Cancelar</button>
                            <button disabled={saving} onClick={handleSaveProduct} className="btn-primary flex items-center gap-2">
                                <Save size={18} /> {saving ? 'Guardando...' : (editId ? 'Guardar Cambios' : 'Guardar')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {productToDelete && (
                <DeleteConfirmModal
                    itemType="Producto"
                    itemName={`${productToDelete.product_code} - ${productToDelete.description}`}
                    onClose={() => setProductToDelete(null)}
                    onConfirm={handleDeleteProduct}
                />
            )}
        </div>
    );
};

export default Inventory;
