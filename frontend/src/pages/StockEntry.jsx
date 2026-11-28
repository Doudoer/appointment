import React, { useState, useEffect } from 'react';
import { Search, Plus, Package, Save, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

const StockEntry = () => {
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [addQty, setAddQty] = useState(0);
    const [adjustmentMode, setAdjustmentMode] = useState('add'); // 'add' or 'subtract'
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const searchProducts = async (query) => {
        setSearch(query);
        if (query.trim().length < 2) {
            setProductos([]);
            return;
        }
        setLoading(true);
        try {
            const res = await apiFetch(`/api/productos?search=${encodeURIComponent(query)}&limit=10`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await res.json();
            if (data.ok) setProductos(data.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!selectedProduct || addQty <= 0) return;
        setSaving(true);
        setMessage({ text: '', type: '' });
        try {
            const quantityChange = adjustmentMode === 'add' ? Number(addQty) : -Number(addQty);
            const newStock = Number(selectedProduct.stock) + quantityChange;

            const resp = await apiFetch(`/api/productos/${selectedProduct.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    description: selectedProduct.description,
                    price_usd: selectedProduct.price_usd,
                    stock: newStock
                })
            });
            const result = await resp.json();
            if (result.ok) {
                const actionText = adjustmentMode === 'add' ? 'agregaron' : 'descontaron';
                setMessage({ text: `Se ${actionText} ${addQty} unidades a ${selectedProduct.product_code}. Stock actual: ${newStock}`, type: adjustmentMode === 'add' ? 'success' : 'warning' });
                setAddQty(0);
                setSelectedProduct(null);
                setSearch('');
                setProductos([]);
            } else {
                setMessage({ text: 'Error: ' + result.error, type: 'error' });
            }
        } catch (err) {
            console.error(err);
            setMessage({ text: 'Error de red', type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white font-bold tracking-tight text-gradient">Ajuste de Stock</h1>
                    <p className="text-gray-400 mt-1">Carga o descarga existencias de forma rápida</p>
                </div>
            </div>

            <div className="glass-panel p-8 flex flex-col gap-8">
                <div className="space-y-4">
                    <label className="text-sm font-semibold text-gray-300 ml-1">Buscar Producto</label>
                    <div className="relative">
                        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Ingrese código o descripción..."
                            className="input-premium pl-12 py-4 h-14 text-lg w-full"
                            value={search}
                            onChange={(e) => searchProducts(e.target.value)}
                        />

                        {productos.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-dark-surface border border-white/10 rounded-2xl shadow-2xl p-2 max-h-80 overflow-y-auto z-50 animate-fade-in backdrop-blur-xl">
                                {productos.map(p => (
                                    <div
                                        key={p.id}
                                        className="p-4 hover:bg-white/5 cursor-pointer rounded-xl flex justify-between items-center transition-all group"
                                        onClick={() => {
                                            setSelectedProduct(p);
                                            setSearch(p.description);
                                            setProductos([]);
                                        }}
                                    >
                                        <div>
                                            <span className="font-bold text-neon-blue text-xs block tracking-widest">{p.product_code}</span>
                                            <span className="text-gray-200 group-hover:text-white transition-colors">{p.description}</span>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs text-gray-500 uppercase font-bold mb-1">Stock Actual</div>
                                            <span className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-lg border border-emerald-500/20 font-bold">
                                                {p.stock}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {selectedProduct && (
                    <div className="flex flex-col gap-6 animate-scale-in">
                        {/* Mode Selector */}
                        <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 w-fit">
                            <button
                                onClick={() => setAdjustmentMode('add')}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${adjustmentMode === 'add' ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <Plus size={18} /> Cargar (+)
                            </button>
                            <button
                                onClick={() => setAdjustmentMode('subtract')}
                                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${adjustmentMode === 'subtract' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                                <Plus size={18} className="rotate-45" /> Descargar (-)
                            </button>
                        </div>

                        <div className="p-6 bg-white/5 border border-white/10 rounded-2xl flex flex-col md:flex-row gap-8 items-end">
                            <div className="flex-1 space-y-4">
                                <div className="flex items-center gap-3">
                                    <Package className="text-neon-blue" size={24} />
                                    <div>
                                        <p className="text-xs text-gray-500 uppercase font-bold">Producto Seleccionado</p>
                                        <h4 className="text-white font-bold text-lg">{selectedProduct.product_code} - {selectedProduct.description}</h4>
                                    </div>
                                </div>
                                <div className="flex gap-6">
                                    <div className="px-4 py-2 bg-black/30 rounded-xl border border-white/5">
                                        <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Stock Actual</p>
                                        <p className="text-xl font-bold text-white">{selectedProduct.stock}</p>
                                    </div>
                                    <div className="px-4 py-2 bg-black/30 rounded-xl border border-white/5">
                                        <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Impacto</p>
                                        <p className={`text-xl font-bold ${adjustmentMode === 'add' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {adjustmentMode === 'add' ? '+' : '-'}{addQty}
                                        </p>
                                    </div>
                                    <div className="px-4 py-2 bg-black/30 rounded-xl border border-white/5">
                                        <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Final Proyectado</p>
                                        <p className="text-xl font-bold text-neon-blue">
                                            {adjustmentMode === 'add' ? (Number(selectedProduct.stock) + Number(addQty)) : (Number(selectedProduct.stock) - Number(addQty))}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full md:w-48 space-y-2">
                                <label className="text-sm font-semibold text-gray-300 ml-1">Cantidad</label>
                                <input
                                    type="number"
                                    min="1"
                                    className={`input-premium h-14 text-2xl text-center font-bold ${adjustmentMode === 'add' ? 'text-emerald-400' : 'text-rose-400'}`}
                                    value={addQty}
                                    onChange={(e) => setAddQty(Math.max(0, parseInt(e.target.value) || 0))}
                                />
                            </div>

                            <button
                                onClick={handleSave}
                                disabled={saving || addQty <= 0}
                                className={`btn-primary h-14 px-8 flex items-center gap-3 text-lg font-bold shadow-lg 
                                    ${adjustmentMode === 'add' ? 'shadow-emerald-500/10' : 'shadow-rose-500/10 !from-rose-600 !to-rose-500'}`}
                            >
                                {adjustmentMode === 'add' ? <Plus size={24} /> : <Plus size={24} className="rotate-45" />}
                                {saving ? 'Procesando...' : (adjustmentMode === 'add' ? 'Cargar' : 'Descargar')}
                            </button>
                        </div>
                    </div>
                )}

                {message.text && (
                    <div className={`p-4 rounded-xl flex items-center gap-3 animate-fade-in border ${message.type === 'success'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : message.type === 'warning'
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}>
                        {message.type === 'success' ? <CheckCircle2 size={24} /> : <Package size={24} />}
                        <span className="font-medium">{message.text}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StockEntry;
