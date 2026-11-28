import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit, Trash2, Search, RefreshCcw, Tag } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollProducts = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, id: null });
    const [editingProduct, setEditingProduct] = useState(null);
    const [form, setForm] = useState({
        ref: '',
        descripcion: '',
        precio_usd: '0.0000',
        categoria: 'PRODUCCION'
    });
    const categories = ['PRODUCCION', 'EXTRA', 'DEDUCCION', 'SEMANA', 'OTROS', 'ESMECHE'];

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            // GET /api/payroll/products returns all products if no cargo_id provided
            const res = await apiFetch('/api/payroll/products', { headers: authHeaders() }).then(r => r.json());
            if (res.ok) setProducts(res.data);
        } catch (error) {
            console.error('Error fetching payroll products:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = () => {
        sessionStorage.clear();
        window.location.reload();
    };

    const handleOpenModal = (product = null) => {
        if (product) {
            setEditingProduct(product);
            setForm({
                ref: product.ref,
                descripcion: product.descripcion,
                precio_usd: product.precio_usd,
                categoria: product.categoria
            });
        } else {
            setEditingProduct(null);
            const randomRef = Math.floor(10000 + Math.random() * 90000).toString();
            setForm({
                ref: randomRef,
                descripcion: '',
                precio_usd: '0.0000',
                categoria: 'PRODUCCION'
            });
        }
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // We need to implement POST/PUT for /api/payroll/products if not done yet
            // Let's assume we implement them in this task
            const url = editingProduct ? `/api/payroll/products/${editingProduct.id}` : '/api/payroll/products';
            const method = editingProduct ? 'PUT' : 'POST';
            const res = await apiFetch(url, {
                method,
                headers: authJsonHeaders(),
                body: JSON.stringify(form)
            }).then(r => r.json());

            if (res.ok) {
                setShowModal(false);
                fetchProducts();
            } else {
                alert(res.error || 'Error al guardar el producto');
            }
        } catch (error) {
            console.error('Error saving payroll product:', error);
            alert('Error de red al guardar el producto. ¿Está corriendo el servidor backend?');
        }
    };

    const toggleStatus = async (product) => {
        try {
            const res = await apiFetch(`/api/payroll/products/${product.id}`, {
                method: 'PUT',
                headers: authJsonHeaders(),
                body: JSON.stringify({ ...product, activo: product.activo ? 0 : 1 })
            }).then(r => r.json());
            if (res.ok) fetchProducts();
        } catch (error) {
            console.error('Error toggling product status:', error);
        }
    };

    const handleDeleteProduct = async (id) => {
        try {
            const res = await apiFetch(`/api/payroll/products/${id}`, {
                method: 'DELETE',
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) fetchProducts();
            else alert(res.error || 'No se pudo eliminar la pieza.');
        } catch (error) {
            console.error('Error deleting product:', error);
            alert('Error al intentar eliminar.');
        }
    };

    const filteredProducts = products.filter(p =>
        p.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.ref.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-6 text-white font-sans">
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold uppercase tracking-tight">Catálogo de Piezas (Destajo)</h1>
                    <p className="text-slate-400 mt-2">Gestiona las operaciones, semanas laborales y deducciones estándar.</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={handleRefresh} className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-700">
                        <RefreshCcw size={20} />
                    </button>
                    <button
                        onClick={() => handleOpenModal()}
                        className="bg-neon-blue/20 text-neon-blue border border-neon-blue/30 hover:bg-neon-blue/30 font-bold py-2.5 px-6 rounded-lg flex items-center gap-2 transition-all shadow-lg active:scale-95"
                    >
                        <Plus className="w-5 h-5" /> Nueva Pieza
                    </button>
                </div>
            </header>

            <div className="bg-slate-900/50 border border-slate-800 p-4 rounded-xl flex items-center gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-10 py-2.5 text-white focus:outline-none focus:border-blue-500"
                        placeholder="Buscar por REF o descripción..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="text-slate-500 text-sm font-mono">
                    Total: {filteredProducts.length}
                </div>
            </div>

            <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden backdrop-blur-sm">
                <table className="w-full text-left">
                    <thead className="bg-slate-800/50 text-slate-400 text-[10px] uppercase font-bold border-b border-slate-700 tracking-widest">
                        <tr>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">REF</th>
                            <th className="px-6 py-4">Descripción</th>
                            <th className="px-6 py-4">Categoría</th>
                            <th className="px-6 py-4 text-right">Precio USD</th>
                            <th className="px-6 py-4 text-center">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {filteredProducts.map((p) => (
                            <tr key={p.id} className={`hover:bg-slate-800/30 transition-colors ${!p.activo ? 'opacity-50 grayscale' : ''}`}>
                                <td className="px-6 py-4">
                                    <button onClick={() => toggleStatus(p)} className={`w-3 h-3 rounded-full ${p.activo ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-slate-600'}`}></button>
                                </td>
                                <td className="px-6 py-4 font-mono text-blue-400 font-bold">{p.ref}</td>
                                <td className="px-6 py-4 font-medium">{p.descripcion}</td>
                                <td className="px-6 py-4">
                                    <span className="bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-[10px] font-bold text-slate-400">
                                        {p.categoria}
                                    </span>
                                </td>
                                <td className={`px-6 py-4 text-right font-mono font-bold ${Number(p.precio_usd) < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                    ${Number(p.precio_usd).toFixed(4)}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex justify-center gap-2">
                                        <button onClick={() => handleOpenModal(p)} className="p-2 hover:bg-blue-600/20 text-blue-400 rounded-lg transition-colors">
                                            <Edit size={16} />
                                        </button>
                                        <button onClick={() => setConfirmDelete({ isOpen: true, id: p.id })} className="p-2 hover:bg-red-600/20 text-red-400 rounded-lg transition-colors" title="Eliminar Pieza">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/30">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <Package className="text-blue-400" />
                                {editingProduct ? 'Editar Pieza' : 'Nueva Pieza'}
                            </h2>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">
                                        Referencia (REF) <span className="text-[8px] text-blue-400 normal-case ml-1 font-bold">Auto</span>
                                    </label>
                                    <input
                                        readOnly
                                        className="w-full bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-slate-400 font-mono cursor-not-allowed"
                                        value={form.ref}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Categoría</label>
                                    <select
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        value={form.categoria}
                                        onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                                    >
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Descripción</label>
                                <input
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    placeholder="Ej: ARREGLO COMPLETO"
                                    value={form.descripcion}
                                    onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest">Precio USD (por pieza)</label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    required
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-emerald-400 font-mono text-lg font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                    value={form.precio_usd}
                                    onChange={(e) => setForm({ ...form, precio_usd: e.target.value })}
                                />
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl font-bold transition-all">Cancelar</button>
                                <button type="submit" className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg active:scale-95">Guardar Pieza</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmDelete.isOpen}
                onClose={() => setConfirmDelete({ isOpen: false, id: null })}
                onConfirm={() => handleDeleteProduct(confirmDelete.id)}
                title="Eliminar Pieza"
                message="¿Estás seguro de eliminar esta pieza? Esta acción no se puede deshacer y fallará si la pieza ya ha sido registrada en Producción para algún empleado."
            />
        </div>
    );
};

export default PayrollProducts;
