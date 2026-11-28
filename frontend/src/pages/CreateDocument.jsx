import React, { useState, useEffect } from 'react';
import { Save, X, Search, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';

const CreateDocument = () => {
    const [tipo, setTipo] = useState('CT');
    const [cliente, setCliente] = useState('');
    const [currency, setCurrency] = useState('USD');
    const [bcvRate, setBcvRate] = useState(1.0);
    const [clientesObtenidos, setClientes] = useState([]);

    const [productSearch, setProductSearch] = useState('');
    const [productResults, setProductResults] = useState([]);
    const [searchingProduct, setSearchingProduct] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [qty, setQty] = useState(1);
    const [unitPrice, setUnitPrice] = useState(0);

    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            // Fetch Clients
            const resC = await apiFetch('/api/clientes', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const dataC = await resC.json();
            if (dataC.ok) setClientes(dataC.data);

            // Fetch BCV
            const resB = await apiFetch('/api/bcv', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const dataB = await resB.json();
            if (dataB.ok && dataB.price) {
                setBcvRate(Number(dataB.price));
            }
        } catch (err) {
            console.error(err);
        }
    };

    const searchProducts = async (query) => {
        setProductSearch(query);
        if (query.trim().length < 2) {
            setProductResults([]);
            return;
        }
        setSearchingProduct(true);
        try {
            const res = await apiFetch(`/api/productos?search=${encodeURIComponent(query)}&limit=10`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const data = await res.json();
            if (data.ok) setProductResults(data.data);
        } catch (err) {
            console.error(err);
        } finally {
            setSearchingProduct(false);
        }
    };

    const selectProduct = (prod) => {
        setSelectedProduct(prod);
        setProductSearch(prod.description);
        setUnitPrice(prod.price_usd);
        setProductResults([]);
    };

    const addItem = () => {
        if (!selectedProduct && productSearch.trim() === '') return;
        const desc = selectedProduct ? selectedProduct.description : productSearch;
        const code = selectedProduct ? selectedProduct.product_code : null;
        const itemTotal = Number(qty) * Number(unitPrice);

        setItems([...items, {
            id: Date.now(),
            product_id: selectedProduct ? selectedProduct.id : null,
            product_code: code,
            description: desc,
            quantity: Number(qty),
            unit_price_usd: Number(unitPrice),
            total: itemTotal
        }]);

        setProductSearch('');
        setSelectedProduct(null);
        setQty(1);
        setUnitPrice(0);
    };

    const removeItem = (id) => {
        setItems(items.filter(item => item.id !== id));
    };

    // Calculations
    const subtotalUSD = items.reduce((acc, current) => acc + current.total, 0);
    // Mirrors backend rule: 16% IVA applies to non-USD documents
    const IVA_RATE = currency === 'VES' ? 0.16 : 0;
    const totalUSD = subtotalUSD + (subtotalUSD * IVA_RATE);

    const saveDocument = async () => {
        if (items.length === 0) {
            alert("Debes agregar al menos un ítem.");
            return;
        }
        setLoading(true);
        try {
            const payload = {
                tipo,
                cliente_id: cliente === '' ? null : Number(cliente),
                currency,
                exchange_rate: currency === 'VES' ? bcvRate : 1,
                bcv_rate: currency === 'VES' ? bcvRate : null,
                include_tax: IVA_RATE > 0,
                items
            };

            const resp = await apiFetch('/api/documentos', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(payload)
            });

            const data = await resp.json();
            if (data.ok) {
                navigate('/dashboard');
            } else {
                alert("Error: " + data.error);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl text-white">Crear Documento</h1>
                    <p className="text-gray-400 mt-1">Genera una nueva cotización o nota de entrega</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => navigate('/dashboard')} className="btn-secondary flex items-center gap-2">
                        <X size={18} /> Cancelar
                    </button>
                    <button onClick={saveDocument} disabled={loading} className="btn-primary flex items-center gap-2">
                        <Save size={18} /> {loading ? 'Guardando...' : 'Guardar Documento'}
                    </button>
                </div>
            </div>

            {/* Main Settings Panel */}
            <div className="glass-panel p-6 flex flex-col gap-6">
                <h3 className="text-lg text-white font-medium border-b border-white/10 pb-2">Información Principal</h3>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-1">
                        <label className="text-sm text-gray-400">Tipo de Documento</label>
                        <select className="input-premium appearance-none" value={tipo} onChange={e => setTipo(e.target.value)}>
                            <option value="CT">CT - Cotización</option>
                            <option value="ND">ND - Nota de Entrega</option>
                        </select>
                    </div>

                    <div className="space-y-1 md:col-span-2">
                        <label className="text-sm text-gray-400">Cliente</label>
                        <select className="input-premium appearance-none" value={cliente} onChange={e => setCliente(e.target.value)}>
                            <option value="">-- Seleccionar (Genérico) --</option>
                            {clientesObtenidos.map(c => (
                                <option key={c.id} value={c.id}>{c.name} {c.rif_ci ? `(${c.rif_ci})` : ''}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm text-gray-400">Moneda Base</label>
                        <select className="input-premium appearance-none" value={currency} onChange={e => setCurrency(e.target.value)}>
                            <option value="USD">Dólares (USD)</option>
                            <option value="VES">Bolívares (VES)</option>
                        </select>
                    </div>
                </div>

                {currency === 'VES' && (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl flex items-center gap-4 animate-fade-in">
                        <div className="text-yellow-500 font-bold">Tasa BCV del día:</div>
                        <input type="number" step="0.01" className="bg-white/10 border border-yellow-500/30 text-white rounded-lg px-3 py-1 w-32 focus:outline-none" value={bcvRate} onChange={e => setBcvRate(Number(e.target.value))} />
                        <div className="text-xs text-yellow-500/70 ml-auto">La tasa se usará para calcular los pagos en Bolívares.</div>
                    </div>
                )}
            </div>

            {/* Items Panel */}
            <div className="glass-panel p-6 flex flex-col gap-6 min-h-[400px]">
                <h3 className="text-lg text-white font-medium border-b border-white/10 pb-2">Artículos</h3>

                <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-1 space-y-1 relative z-20">
                        <label className="text-sm text-gray-400">Buscar Producto</label>
                        <div className="relative">
                            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input
                                type="text"
                                className="input-premium pl-10"
                                placeholder="Código o descripción..."
                                value={productSearch}
                                onChange={e => searchProducts(e.target.value)}
                            />
                            {/* Autocomplete Dropdown */}
                            {productResults.length > 0 && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-dark-surface border border-white/10 rounded-xl shadow-2xl p-2 max-h-60 overflow-y-auto z-50 animate-fade-in">
                                    {productResults.map(p => (
                                        <div
                                            key={p.id}
                                            className="p-3 hover:bg-white/5 cursor-pointer rounded-lg flex justify-between"
                                            onClick={() => selectProduct(p)}
                                        >
                                            <div>
                                                <span className="font-bold text-neon-blue text-xs block">{p.product_code}</span>
                                                <span className="text-sm text-gray-200">{p.description}</span>
                                            </div>
                                            <span className="text-emerald-400 font-medium">${Number(p.price_usd).toFixed(2)}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="w-24 space-y-1">
                        <label className="text-sm text-gray-400">Cant.</label>
                        <input type="number" min="1" className="input-premium px-3" value={qty} onChange={e => setQty(e.target.value)} />
                    </div>

                    <div className="w-32 space-y-1">
                        <label className="text-sm text-gray-400">P. Unit (USD)</label>
                        <input type="number" step="0.01" className="input-premium px-3 text-right" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} />
                    </div>

                    <button onClick={addItem} type="button" className="btn-secondary flex items-center justify-center h-[50px] w-[50px] !p-0 flex-shrink-0 group">
                        <Plus size={24} className="text-neon-blue group-hover:scale-110 transition-transform" />
                    </button>
                </div>

                {/* Items Table */}
                <div className="flex-1 translate-y-2">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/5 text-xs text-gray-400 border-b border-white/10">
                                <th className="p-3">Descripción</th>
                                <th className="p-3 text-center">Cant</th>
                                <th className="p-3 text-right">Precio</th>
                                <th className="p-3 text-right">Total</th>
                                <th className="p-3 text-center w-12"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-10 text-gray-500 italic">No hay artículos agregados.</td>
                                </tr>
                            ) : (
                                items.map((item) => (
                                    <tr key={item.id} className="border-b border-white/5 text-sm hover:bg-white/5 transition-colors">
                                        <td className="p-3 text-white">
                                            {item.product_code && <span className="text-[10px] text-neon-blue font-bold tracking-wider mr-2 block">{item.product_code}</span>}
                                            {item.description}
                                        </td>
                                        <td className="p-3 text-center text-gray-300">{item.quantity}</td>
                                        <td className="p-3 text-right text-gray-300">${item.unit_price_usd.toFixed(2)}</td>
                                        <td className="p-3 text-right text-emerald-400 font-medium">${item.total.toFixed(2)}</td>
                                        <td className="p-3 text-center">
                                            <button onClick={() => removeItem(item.id)} className="p-2 text-gray-500 hover:text-rose-400 transition-colors rounded-lg hover:bg-rose-500/10">
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Totals Section */}
                <div className="border-t border-white/10 pt-4 flex justify-end">
                    <div className="w-64 space-y-2">
                        <div className="flex justify-between text-sm text-gray-400">
                            <span>Subtotal:</span>
                            <span>${subtotalUSD.toFixed(2)}</span>
                        </div>
                        {IVA_RATE > 0 && (
                            <div className="flex justify-between text-sm text-gray-400">
                                <span>IVA ({(IVA_RATE * 100).toFixed(0)}%):</span>
                                <span>${(subtotalUSD * IVA_RATE).toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-lg font-bold text-white border-t border-white/10 pt-2">
                            <span>Total USD:</span>
                            <span className="text-emerald-400">${totalUSD.toFixed(2)}</span>
                        </div>
                        {currency === 'VES' && (
                            <div className="flex justify-between text-sm font-bold text-yellow-500 pt-1">
                                <span>Total VES:</span>
                                <span>Bs. {(totalUSD * bcvRate).toFixed(2)}</span>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};

export default CreateDocument;
