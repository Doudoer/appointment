import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Printer, Save, AlertCircle, Scissors } from 'lucide-react';
import logoImg from '../img/logo.png';
import { apiFetch } from '../lib/api';

const CreateDispatchModal = ({ doc, onClose }) => {
    const [dispatchItems, setDispatchItems] = useState([]);
    const [dispatchData, setDispatchData] = useState(null);
    const [printMode, setPrintMode] = useState('despacho');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const printableRef = useRef(null);

    useEffect(() => {
        if (!doc || !doc.id) return;

        const loadDispatch = async () => {
            try {
                const res = await apiFetch(`/api/dispatches?document_id=${doc.id}`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                const result = await res.json();

                let initialItems = [];

                if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
                    const existingOrder = result.data[0];
                    setDispatchData(existingOrder);
                    initialItems = existingOrder.items.map(di => {
                        const originalDocItem = doc.items?.find(di2 => (di2.product_id === di.product_id) || (di2.product_code === di.product_code));
                        const totalRequired = originalDocItem ? Number(originalDocItem.quantity) : Number(di.total_qty);

                        return {
                            product_id: di.product_id,
                            product_code: di.product_code,
                            description: di.description,
                            total_required: totalRequired,
                            sizes: (di.sizes && di.sizes.length > 0)
                                ? di.sizes.map(s => ({ size: String(s.size), qty: Number(s.qty) }))
                                : [{ size: '26', qty: totalRequired }]
                        };
                    });
                } else if (doc.items && doc.items.length > 0) {
                    initialItems = doc.items.map(it => ({
                        product_id: it.product_id,
                        product_code: it.product_code,
                        description: it.description,
                        total_required: Number(it.quantity),
                        sizes: [{ size: '26', qty: Number(it.quantity) }]
                    }));
                }

                setDispatchItems(initialItems);
            } catch (err) {
                console.error(err);
                setError('Error al cargar datos de despacho');
            } finally {
                setLoading(false);
            }
        };

        loadDispatch();
    }, [doc]);

    const handleSizeChange = (itemIdx, sizeIdx, field, value) => {
        const newItems = [...dispatchItems];
        newItems[itemIdx].sizes[sizeIdx][field] = value;
        setDispatchItems(newItems);
        setError('');
    };

    const addSizeRow = (itemIdx) => {
        const newItems = [...dispatchItems];
        newItems[itemIdx].sizes.push({ size: '26', qty: 0 });
        setDispatchItems(newItems);
    };

    const removeSizeRow = (itemIdx, sizeIdx) => {
        const newItems = [...dispatchItems];
        newItems[itemIdx].sizes.splice(sizeIdx, 1);
        if (newItems[itemIdx].sizes.length === 0) {
            newItems[itemIdx].sizes.push({ size: '26', qty: 0 });
        }
        setDispatchItems(newItems);
    };

    const validateSizes = () => {
        for (let i = 0; i < dispatchItems.length; i++) {
            const item = dispatchItems[i];
            const sum = item.sizes.reduce((acc, s) => acc + (Number(s.qty) || 0), 0);
            if (sum !== item.total_required) {
                return `La suma de tallas para el item ${item.product_code || ''} (${sum}) debe ser igual a la cantidad facturada (${item.total_required}).`;
            }

            for (let j = 0; j < item.sizes.length; j++) {
                const sv = Number(item.sizes[j].size);
                if (!Number.isInteger(sv) || sv < 26 || sv > 68 || (sv % 2) !== 0) {
                    return `Las tallas deben ser números pares entre 26 y 68 (item ${item.product_code || ''}).`;
                }
            }
        }
        return null;
    };

    const handleSave = async () => {
        const validationError = validateSizes();
        if (validationError) {
            setError(validationError);
            return;
        }

        setSaving(true);
        setError('');

        const payload = {
            document_id: doc.id,
            notes: `Despacho desde doc ${doc.doc_number}`,
            items: dispatchItems.map(it => ({
                product_id: it.product_id,
                product_code: it.product_code,
                description: it.description,
                total: it.total_required,
                sizes: it.sizes.map(s => ({ size: s.size, qty: Number(s.qty) }))
            }))
        };

        try {
            const res = await apiFetch('/api/dispatches', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(payload)
            });
            const result = await res.json();

            if (result.ok) {
                setDispatchData({ ...dispatchData, number: result.number, id: result.dispatch_id });
                // Optional: Show success toast
            } else {
                setError(result.error || 'Error guardando orden de despacho');
            }
        } catch (err) {
            console.error(err);
            setError('Error de red al guardar');
        } finally {
            setSaving(false);
        }
    };

    const handlePrint = (mode = 'despacho') => {
        setPrintMode(mode);
        if (!printableRef.current) return;

        // Ensure it's saved first or at least layout matches
        const executePrint = () => setTimeout(triggerPrint, 150);

        if (!dispatchData?.number && !saving) {
            handleSave().then(() => {
                if (!error) executePrint();
            });
        } else {
            executePrint();
        }
    };

    const triggerPrint = () => {
        const printId = 'miapp_print_container';
        let pc = document.getElementById(printId);
        if (!pc) {
            pc = document.createElement('div');
            pc.id = printId;
            document.body.appendChild(pc);
        }

        const clone = printableRef.current.cloneNode(true);
        pc.innerHTML = '';
        pc.appendChild(clone);

        const hidden = [];
        Array.from(document.body.children).forEach(ch => {
            if (ch.id !== printId) {
                hidden.push({ el: ch, display: ch.style.display });
                ch.style.display = 'none';
            }
        });
        pc.style.display = '';

        const cleanup = () => {
            try { hidden.forEach(h => { h.el.style.display = h.display || ''; }); } catch (e) { }
            if (pc) { pc.style.display = 'none'; pc.innerHTML = ''; }
            window.removeEventListener('afterprint', cleanup);
        };

        window.addEventListener('afterprint', cleanup);
        setTimeout(() => cleanup(), 7000);
        try { window.print(); } catch (e) { cleanup(); }
    };

    const sizeOptions = [];
    for (let i = 26; i <= 68; i += 2) {
        sizeOptions.push(i);
    }

    const totalProductsDespachados = dispatchItems.reduce((acc, it) => acc + it.sizes.reduce((s, x) => s + (Number(x.qty) || 0), 0), 0);
    const totalRequeridoGlobal = dispatchItems.reduce((acc, it) => acc + (Number(it.total_required) || 0), 0);

    return (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
            <div className="glass-card max-w-5xl w-full max-h-[95vh] flex flex-col relative border border-white/20 shadow-lg">
                <div className="p-5 border-b border-white/10 flex justify-between items-center text-white bg-black/30 backdrop-blur-md rounded-t-xl">
                    <h2 className="text-xl font-bold tracking-tight">
                        Orden de Despacho y Producción ({doc.doc_number})
                    </h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-[var(--theme-bg)] text-[var(--theme-text)] flex gap-6">

                    {/* Panel Izquierdo: Formulario Interactivo */}
                    <div className="flex-1 max-w-[50%] flex flex-col gap-4 pr-6 border-r border-white/10">
                        <div className="mb-2 text-sm text-gray-400">
                            Ajuste las cantidades por talla. La suma de tallas debe ser igual a la cantidad total facturada del item.
                        </div>

                        {loading ? (
                            <div className="text-blue-400">Cargando...</div>
                        ) : dispatchItems.length === 0 ? (
                            <div className="text-rose-400">No hay ítems para despachar.</div>
                        ) : (
                            <div className="flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
                                {dispatchItems.map((item, itemIdx) => {
                                    const currentSum = item.sizes.reduce((acc, s) => acc + (Number(s.qty) || 0), 0);
                                    const isComplete = currentSum === item.total_required;
                                    const isOver = currentSum > item.total_required;

                                    return (
                                        <div key={itemIdx} className="bg-black/10 border border-black/10 dark:border-white/10 p-4 rounded-xl flex flex-col gap-3 relative">
                                            <div className="flex justify-between items-center bg-black/5 dark:bg-black/20 p-2 rounded-lg text-theme-text">
                                                <div className="font-bold text-neon-blue truncate w-3/4" title={item.description}>
                                                    {item.product_code} - {item.description}
                                                </div>
                                                <div className="text-sm">
                                                    Req: <span className="font-bold text-lg">{item.total_required}</span>
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-2">
                                                {item.sizes.map((sz, sizeIdx) => (
                                                    <div key={sizeIdx} className="flex gap-3 items-center">
                                                        <select
                                                            className="input-premium p-2 flex-1 !h-10 text-sm"
                                                            value={sz.size}
                                                            onChange={(e) => handleSizeChange(itemIdx, sizeIdx, 'size', e.target.value)}
                                                        >
                                                            {sizeOptions.map(opt => (
                                                                <option key={opt} value={opt}>Talla {opt}</option>
                                                            ))}
                                                        </select>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            className="input-premium p-2 w-24 text-right !h-10 text-sm"
                                                            value={sz.qty}
                                                            onChange={(e) => handleSizeChange(itemIdx, sizeIdx, 'qty', e.target.value)}
                                                        />
                                                        <button
                                                            onClick={() => removeSizeRow(itemIdx, sizeIdx)}
                                                            className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-400/10 rounded-lg transition-colors"
                                                            title="Eliminar fila"
                                                        >
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="flex justify-between items-center mt-2 border-t border-white/10 pt-3">
                                                <button
                                                    onClick={() => addSizeRow(itemIdx)}
                                                    className="text-xs flex items-center gap-1 text-neon-blue hover:text-blue-300 transition-colors"
                                                >
                                                    <Plus size={14} /> Añadir Talla
                                                </button>
                                                <div className={`text-sm font-bold ${isComplete ? 'text-emerald-400' : isOver ? 'text-rose-400' : 'text-amber-400'}`}>
                                                    Suma: {currentSum} / {item.total_required}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div className="mt-auto pt-4 border-t border-white/10">
                            {error && (
                                <div className="mb-4 text-rose-400 text-sm flex items-center gap-2 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
                                    <AlertCircle size={16} /> {error}
                                </div>
                            )}

                            <div className="flex justify-between items-center mb-4">
                                <div className="text-gray-400 text-sm">Progreso Global:</div>
                                <div className={`font-bold text-lg ${totalProductsDespachados === totalRequeridoGlobal ? 'text-emerald-400' : 'text-amber-400'}`}>
                                    {totalProductsDespachados} / {totalRequeridoGlobal}
                                </div>
                            </div>

                            <div className="mb-4 text-xs text-gray-400 bg-white/5 p-3 rounded-lg border border-white/10">
                                Info: Si ves fechas o links en la hoja, desmarca <strong>'Encabezados y pies'</strong> (Headers and footers) en la ventana de impresión.
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={handleSave}
                                    disabled={saving || totalProductsDespachados !== totalRequeridoGlobal}
                                    className="flex-1 btn-primary flex items-center justify-center gap-2 py-3 rounded-xl bg-neon-purple hover:bg-neon-purple/80 disabled:opacity-50 disabled:cursor-not-allowed border-none text-white font-bold"
                                >
                                    <Save size={18} /> {saving ? 'Guardando...' : 'Guardar Desglose'}
                                </button>
                                <button
                                    onClick={() => handlePrint('despacho')}
                                    disabled={!dispatchData?.number && (saving || totalProductsDespachados !== totalRequeridoGlobal)}
                                    className="flex-1 btn-success flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed border-none text-black font-bold text-sm"
                                >
                                    <Printer size={18} /> Orden de Despacho
                                </button>
                                <button
                                    onClick={() => handlePrint('corte')}
                                    disabled={!dispatchData?.number && (saving || totalProductsDespachados !== totalRequeridoGlobal)}
                                    className="flex-1 btn-success flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed border-none text-black font-bold text-sm"
                                >
                                    <Scissors size={18} /> Orden de Corte
                                </button>
                            </div>
                        </div>

                    </div>

                    {/* Panel Derecho: Vista Previa Real Oculta pero Visualizada Escalda */}
                    <div className="flex-1 flex justify-center bg-[#f0f2f5] p-4 rounded-xl overflow-hidden relative">
                        <div className="absolute top-2 left-2 text-xs font-bold text-gray-400 uppercase tracking-widest bg-white/80 px-2 py-1 rounded shadow">Previsualización</div>
                        {/* Escalar el diseño del papel para que encaje en la vista sin afectar la impresión */}
                        <div className="transform scale-[0.55] origin-top drop-shadow-2xl">

                            {/* --- CONTENEDOR DE IMPRESIÓN EXACTO --- */}
                            <div ref={printableRef} className="bg-white w-[800px] h-fit min-h-[1050px] p-10 relative text-black" style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '13px' }}>
                                {/* Logo Centered Top */}
                                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                                    <img src={logoImg} alt="Logo" style={{ height: '104px', objectFit: 'contain' }} />
                                </div>

                                {/* Header */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
                                    <div style={{ flex: 1, border: '1px solid #ddd', padding: '10px', borderRadius: '8px', fontSize: '12px' }}>
                                        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Confecciones Hermanos Cantos</div>
                                        <div><strong>RIF:</strong> J-40048985-7</div>
                                        <div><strong>WEB:</strong> www.confeccioneshermanoscantos.com</div>
                                        <div><strong>Dirección:</strong> Av 18 La limpia Sector Miranda la Florida casa 95A-78 - Maracaibo Edo. Zulia</div>
                                        <div><strong>Teléfono:</strong> 0424-6550993 / 0424-6112097</div>
                                    </div>
                                    <div style={{ width: '220px', minWidth: '220px', border: '1px solid #ddd', padding: '10px', borderRadius: '8px', background: '#fafafa', textAlign: 'left' }}>
                                        <div style={{ fontWeight: 700, textAlign: 'right' }}>ORDEN N°</div>
                                        <div style={{ marginTop: '8px' }}><strong>Nº</strong> {dispatchData?.number || 'DO-PENDIENTE'}</div>
                                        <div style={{ marginTop: '6px' }}><strong>Fecha</strong> {new Date().toLocaleDateString()}</div>
                                    </div>
                                </div>

                                {/* Destinatario */}
                                {printMode === 'despacho' && (
                                    <div style={{ marginTop: '14px', border: '1px solid #c7c7c7', padding: '10px', borderRadius: '8px', background: '#fbfbfb', fontSize: '13px' }}>
                                        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Información de despacho</div>
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <div style={{ flex: 1 }}>
                                                <div><strong>Destinatario:</strong> {doc.cliente || '&mdash;'}</div>
                                                <div><strong>RIF / C.I.:</strong> {doc.cliente_rif || '&mdash;'}</div>
                                                <div><strong>Dirección:</strong> {doc.cliente_address || '&mdash;'}</div>
                                            </div>
                                            <div style={{ width: '220px' }}>
                                                <div><strong>Teléfono:</strong> {doc.cliente_phone || '&mdash;'}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div style={{ marginTop: '12px', fontSize: '14px' }}>Documento origen: <strong>{doc.doc_number}</strong></div>

                                {/* Tabla de Tallas */}
                                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '12px', fontSize: '13px' }}>
                                    <thead>
                                        <tr>
                                            <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'left', background: '#f3f3f3' }}>DESCRIPCIÓN</th>
                                            <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', background: '#f3f3f3', width: '80px' }}>TALLA</th>
                                            <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'right', background: '#f3f3f3', width: '80px' }}>CANT</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {dispatchItems.map((itm, idx) => (
                                            <React.Fragment key={idx}>
                                                {itm.sizes.map((s, sidx) => {
                                                    if (Number(s.qty) <= 0) return null;
                                                    return (
                                                        <tr key={`${idx}-${sidx}`}>
                                                            <td style={{ border: '1px solid #000', padding: '8px' }}>{itm.description} {itm.product_code ? `(${itm.product_code})` : ''}</td>
                                                            <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', fontWeight: 'bold' }}>{s.size}</td>
                                                            <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right' }}>{s.qty}</td>
                                                        </tr>
                                                    );
                                                })}
                                            </React.Fragment>
                                        ))}
                                    </tbody>
                                </table>

                                <div style={{ marginTop: '12px', fontSize: '14px' }}>
                                    <strong>Total de piezas a despachar:</strong> {totalProductsDespachados}
                                </div>

                                {/* Footer Fijo de Recepción - SOLO PARA DESPACHOS */}
                                {printMode === 'despacho' && (
                                    <div style={{ position: 'absolute', bottom: '40px', left: '40px', right: '40px', fontSize: '13px' }}>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px', justifyContent: 'space-between', borderTop: '1px solid #aaa', paddingTop: '20px' }}>
                                            <div style={{ width: '45%', marginBottom: '10px' }}><strong>RECIBIDO POR (Nombre):</strong> <span style={{ display: 'inline-block', width: '100%', borderBottom: '1px solid #000', marginTop: '8px' }}>&nbsp;</span></div>
                                            <div style={{ width: '45%', marginBottom: '10px' }}><strong>CÉDULA / RIF:</strong> <span style={{ display: 'inline-block', width: '100%', borderBottom: '1px solid #000', marginTop: '8px' }}>&nbsp;</span></div>
                                            <div style={{ width: '45%' }}><strong>TELÉFONO:</strong> <span style={{ display: 'inline-block', width: '100%', borderBottom: '1px solid #000', marginTop: '8px' }}>&nbsp;</span></div>
                                            <div style={{ width: '45%' }}><strong>FECHA DE RECEPCIÓN:</strong> <span style={{ display: 'inline-block', width: '100%', borderBottom: '1px solid #000', marginTop: '8px' }}>&nbsp;</span></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            {/* --- FIN CONTENEDOR EXACTO --- */}
                        </div>
                    </div>
                </div>
            </div>
            <style>{`
                @media print {
                    @page { margin: 0; }
                    body { background: #fff !important; margin: 0; padding: 0; }
                    #miapp_print_container { padding-top: 10mm; padding-bottom: 10mm; }
                }
            `}</style>
        </div>
    );
};

export default CreateDispatchModal;
