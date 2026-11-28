import React, { useState } from 'react';
import { apiFetch } from '../lib/api';
import { X, CheckCircle2, AlertTriangle, PackageCheck } from 'lucide-react';

const DeliveryModal = ({ order, onClose, onRefresh }) => {
    const [deliveries, setDeliveries] = useState(
        order.items.map(it => ({
            id: it.id,
            description: it.description,
            total_qty: Number(it.total_qty),
            delivered_qty: Number(it.delivered_qty),
            to_deliver: 0 // New quantity being delivered now
        }))
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleQtyChange = (id, val) => {
        setDeliveries(prev => prev.map(it => {
            if (it.id === id) {
                const num = parseFloat(val) || 0;
                const remaining = it.total_qty - it.delivered_qty;
                return { ...it, to_deliver: Math.max(0, Math.min(num, remaining)) };
            }
            return it;
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const token = localStorage.getItem('token');
            const itemsToUpdate = deliveries
                .filter(d => d.to_deliver > 0)
                .map(d => ({
                    item_id: d.id,
                    delivered_qty: d.to_deliver
                }));

            if (itemsToUpdate.length === 0) {
                throw new Error("Por favor, ingresa al menos una cantidad para entregar.");
            }

            const res = await apiFetch(`/api/dispatches/${order.id}/delivery`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ items: itemsToUpdate })
            });

            const data = await res.json();
            if (!data.ok) throw new Error(data.error || 'Error al guardar entrega');

            onRefresh();
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="glass-panel w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col border-white/10">
                <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-neon-blue/20 rounded-lg text-neon-blue">
                            <PackageCheck size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white leading-none">Registrar Entrega</h2>
                            <p className="text-xs text-gray-400 mt-1">Orden {order.doc_number}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
                    <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4">
                        {error && (
                            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-sm flex items-center gap-2">
                                <AlertTriangle size={16} /> {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            {deliveries.map((it) => {
                                const remaining = it.total_qty - it.delivered_qty;
                                return (
                                    <div key={it.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                                        <div className="flex justify-between items-start gap-4">
                                            <div className="flex-1">
                                                <p className="text-white font-medium">{it.description}</p>
                                                <div className="flex gap-4 mt-1 text-xs text-gray-400">
                                                    <span>Original: <b className="text-white">{it.total_qty}</b></span>
                                                    <span>Ya entregado: <b className="text-emerald-400">{it.delivered_qty}</b></span>
                                                    <span>Pendiente: <b className="text-amber-400">{remaining}</b></span>
                                                </div>
                                            </div>
                                            <div className="w-24">
                                                <label className="text-[10px] text-gray-500 uppercase font-bold mb-1 block">A Entregar</label>
                                                <input
                                                    type="number"
                                                    step="any"
                                                    min="0"
                                                    max={remaining}
                                                    value={it.to_deliver}
                                                    onChange={(e) => handleQtyChange(it.id, e.target.value)}
                                                    className="input-premium py-1 text-center font-bold"
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="p-6 border-t border-white/5 bg-white/5 flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 text-gray-400 hover:text-white transition-colors">
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className={`btn-primary flex items-center gap-2 ${loading ? 'opacity-50 grayscale cursor-wait' : ''}`}
                        >
                            {loading ? (
                                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                            ) : <CheckCircle2 size={18} />}
                            <span>Guardar Entrega</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DeliveryModal;
