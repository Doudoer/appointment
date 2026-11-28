import React, { useState, useEffect, useRef } from 'react';
import { X, Printer } from 'lucide-react';
import CreateDispatchModal from './CreateDispatchModal';
import logoImg from '../img/logo.png';
import { apiFetch } from '../lib/api';

const ViewDocumentModal = ({ docId, onClose }) => {
    const [doc, setDoc] = useState(null);
    const [loading, setLoading] = useState(true);
    const [customObservation, setCustomObservation] = useState('');
    const [showDispatchModal, setShowDispatchModal] = useState(false);
    const printableRef = useRef(null);

    useEffect(() => {
        if (!docId) return;
        const fetchDoc = async () => {
            try {
                const res = await apiFetch(`/api/documentos/${docId}`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                const result = await res.json();
                if (result.ok) setDoc(result.data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchDoc();
    }, [docId]);

    const handlePrint = () => {
        if (!printableRef.current) return;

        const printId = 'miapp_print_container';
        let pc = document.getElementById(printId);
        if (!pc) {
            pc = document.createElement('div');
            pc.id = printId;
            document.body.appendChild(pc);
        }

        // Clone the printable area
        const clone = printableRef.current.cloneNode(true);
        pc.innerHTML = '';
        pc.appendChild(clone);

        // Hide rest of the body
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
        // Fallback cleanup
        setTimeout(() => cleanup(), 7000);

        try { window.print(); } catch (e) { cleanup(); }
    };

    if (!docId) return null;

    // Default image if no proper logo is added yet
    const logoUrl = '/logo.png';

    const formatNumber = (num, decimals = 2) => Number(num || 0).toFixed(decimals);

    let docTitle = 'Documento';
    if (doc) {
        const type = String(doc.tipo || '').toUpperCase();
        if (['CT', 'COT', 'COTIZACION', 'COTIZACIONES'].includes(type)) docTitle = 'Cotización';
        else if (['ND', 'NOTA', 'NOTA DE ENTREGA', 'NOTA_ENTREGA'].includes(type)) docTitle = 'Nota de Entrega';
        else if (doc.tipo_descripcion) docTitle = doc.tipo_descripcion;
        else docTitle = type;
    }

    const isNatural = /^\s*V\b[-\s]?/i.test(String(doc?.cliente_rif || ''));
    const nameLabel = isNatural ? 'NOMBRE' : 'Empresa';
    const rifLabel = isNatural ? 'CEDULA' : 'RIF';
    const currency = String(doc?.currency || 'USD').toUpperCase();
    const rate = doc?.bcv_rate ? Number(doc.bcv_rate) : null;
    const defaultObs = (currency === 'USD') ? 'Estos precios no incluyen IVA' : (doc?.observaciones || '');

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="glass-card max-w-4xl w-full max-h-[90vh] flex flex-col relative border border-white/20">

                {/* Header */}
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-black/30 backdrop-blur-md print:hidden rounded-t-xl text-white">
                    <h2 className="text-xl font-bold tracking-tight">
                        {doc ? `Vista Previa: ${doc.doc_number}` : 'Cargando Documento...'}
                    </h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Body Component with Gray Background for contrast */}
                <div className="p-6 overflow-y-auto flex-1 flex flex-col items-center bg-[#f0f2f5] text-black">
                    {loading ? (
                        <div className="flex justify-center py-20 text-blue-500 font-medium">
                            Cargando información...
                        </div>
                    ) : doc ? (
                        <>
                            {/* Literal Printable Container (matches Astro logic) */}
                            <div ref={printableRef} className="bg-white w-full max-w-[800px] shadow-lg p-8" style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '12px', color: '#111' }}>

                                {/* Logo Centered Top */}
                                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                                    <img src={logoImg} alt="Logo" style={{ height: '104px', objectFit: 'contain' }} />
                                </div>

                                {/* Header (Company Info & Document Details) */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '10px' }}>
                                    {/* Left Column: Company Info Box */}
                                    <div style={{ flex: 1, border: '1px solid #ddd', padding: '10px', borderRadius: '8px', fontSize: '12px', textAlign: 'left' }}>
                                        <div style={{ fontWeight: 700, marginBottom: '6px' }}>Confecciones Hermanos Cantos</div>
                                        <div><strong>RIF:</strong> J-40048985-7</div>
                                        <div><strong>WEB:</strong> www.confeccioneshermanoscantos.com</div>
                                        <div><strong>Dirección:</strong> Av 18 La limpia Sector Miranda la Florida casa 95A-78 - Maracaibo Edo. Zulia</div>
                                        <div><strong>Teléfono:</strong> 0424-6550993 / 0424-6112097</div>
                                    </div>

                                    {/* Right Column: Document Number & Date box */}
                                    <div style={{ width: '220px', minWidth: '220px', border: '1px solid #ddd', padding: '10px', borderRadius: '8px', background: '#fafafa', textAlign: 'left' }}>
                                        <div style={{ fontWeight: 700, textAlign: 'right', textTransform: 'uppercase' }}>{docTitle} Nº</div>
                                        <div style={{ marginTop: '8px' }}><strong>Nº</strong> {doc.doc_number || ''}</div>
                                        <div style={{ marginTop: '6px' }}><strong>Fecha</strong> {new Date(doc.created_at).toLocaleDateString()}</div>
                                    </div>
                                </div>

                                {/* Destinatario */}
                                <div style={{ marginTop: '10px', border: '1px solid #c7c7c7', padding: '10px', borderRadius: '6px', background: '#fbfbfb', fontSize: '13px' }}>
                                    <div style={{ fontWeight: 700, marginBottom: '6px' }}>Información de Cliente</div>
                                    <div style={{ display: 'flex', gap: '12px' }}>
                                        <div style={{ flex: 1 }}>
                                            <div><strong>{nameLabel}:</strong> {doc.cliente || 'Genérico'}</div>
                                            <div><strong>{rifLabel}:</strong> {doc.cliente_rif || '&mdash;'}</div>
                                            <div><strong>Dirección:</strong> {doc.cliente_address || '&mdash;'}</div>
                                        </div>
                                        <div style={{ width: '220px' }}>
                                            <div><strong>Teléfono:</strong> {doc.cliente_phone || '&mdash;'}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Items Table */}
                                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px', fontSize: '11px' }}>
                                    <colgroup>
                                        <col style={{ width: '8%' }} />
                                        <col style={{ width: '56%' }} />
                                        <col style={{ width: '7%' }} />
                                        <col style={{ width: 'auto', minWidth: '80px' }} />
                                        <col style={{ width: 'auto', minWidth: '80px' }} />
                                    </colgroup>
                                    <thead>
                                        <tr style={{ background: '#f3f3f3' }}>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left' }}>CÓDIGO</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'left' }}>DESCRIPCIÓN</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'center' }}>CANT</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>PRECIO UNITARIO</th>
                                            <th style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>TOTAL</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {doc.items && doc.items.map((it, idx) => {
                                            let unitPrint, totalPrint;
                                            if (currency === 'USD' && !rate) {
                                                unitPrint = `$ ${formatNumber(it.unit_price_usd)}`;
                                                totalPrint = `$ ${formatNumber(it.total_usd)}`;
                                            } else if (rate) {
                                                const unitBs = Number(it.unit_price_bsf || (it.unit_price_usd * rate));
                                                const totalBs = Number((it.total_bsf !== undefined) ? it.total_bsf : (it.total_usd * rate));
                                                unitPrint = `Bs.F ${formatNumber(unitBs)}`;
                                                totalPrint = `Bs.F ${formatNumber(totalBs)}`;
                                            } else {
                                                unitPrint = `$ ${formatNumber(it.unit_price_usd)}`;
                                                totalPrint = `$ ${formatNumber(it.total_usd)}`;
                                            }

                                            return (
                                                <tr key={it.id || idx}>
                                                    <td style={{ border: '1px solid #000', padding: '6px' }}>{it.product_code || ''}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px' }}>{it.description}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'center' }}>{formatNumber(it.quantity)}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>{unitPrint}</td>
                                                    <td style={{ border: '1px solid #000', padding: '6px', textAlign: 'right' }}>{totalPrint}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>

                                {/* Totals Box */}
                                <div style={{ textAlign: 'right', padding: '8px', border: '1px solid #000', maxWidth: '220px', marginLeft: 'auto', marginTop: '10px' }}>
                                    {currency === 'USD' && !rate ? (
                                        <>
                                            <div>SUB $ {formatNumber(doc.subtotal_usd)}</div>
                                            <div>IVA 0%: $ {formatNumber(doc.tax_usd)}</div>
                                            <div style={{ fontWeight: 700, marginTop: '6px' }}>TOTAL $ {formatNumber(doc.total_usd)}</div>
                                        </>
                                    ) : rate ? (
                                        <>
                                            <div>SUB Bs.F {formatNumber(doc.subtotal_bsf !== undefined ? doc.subtotal_bsf : (doc.subtotal_usd * rate))}</div>
                                            <div>IVA 16%: Bs.F {formatNumber(doc.tax_bsf !== undefined ? doc.tax_bsf : (doc.tax_usd * rate))}</div>
                                            <div style={{ fontWeight: 700, marginTop: '6px' }}>TOTAL Bs.F {formatNumber(doc.total_bsf !== undefined ? doc.total_bsf : (doc.total_usd * rate))}</div>
                                        </>
                                    ) : (
                                        <>
                                            <div>SUB $ {formatNumber(doc.subtotal_usd)}</div>
                                            <div>IVA 16%: $ {formatNumber(doc.tax_usd)}</div>
                                            <div style={{ fontWeight: 700, marginTop: '6px' }}>TOTAL $ {formatNumber(doc.total_usd)}</div>
                                        </>
                                    )}
                                </div>

                                {/* OBSERVACIONES */}
                                <div style={{ marginTop: '12px', border: '1px solid #000', padding: '8px', minHeight: '60px', fontSize: '12px' }}>
                                    <strong>OBSERVACIONES:</strong>
                                    {(() => {
                                        const obsSource = customObservation || defaultObs;
                                        if (!obsSource) return <div style={{ height: '1px' }}>&nbsp;</div>;

                                        const lines = obsSource.split('\n').filter(line => line.trim() !== '');
                                        if (lines.length > 1) {
                                            return (
                                                <div style={{ margin: '4px 0 0 0', paddingLeft: '8px', fontSize: '12px', color: '#111' }}>
                                                    {lines.map((line, i) => (
                                                        <div key={i} style={{ marginBottom: '2px' }}>• {line}</div>
                                                    ))}
                                                </div>
                                            );
                                        }
                                        return <div style={{ fontSize: '12px', color: '#111', whiteSpace: 'pre-wrap', marginTop: '4px' }}>{obsSource}</div>;
                                    })()}
                                </div>

                            </div>

                            {/* Interactive UI (Screen only) */}
                            <div className="w-full max-w-[800px] mt-6 glass-card p-6 rounded-xl border border-white/10 shadow-lg print:hidden flex flex-col gap-4">
                                <div>
                                    <label className="font-semibold block mb-2 text-sm text-gray-400 uppercase tracking-wide">Observaciones (Usa Enter para agregar varias)</label>
                                    <textarea
                                        className="input-premium w-full min-h-[80px]"
                                        placeholder="Escribe una observación por línea..."
                                        value={customObservation}
                                        onChange={(e) => setCustomObservation(e.target.value)}
                                    ></textarea>
                                </div>
                                <div className="flex justify-between items-center bg-white/5 p-4 rounded-lg border border-white/5">
                                    <div className="text-sm text-gray-400">
                                        Antes de imprimir: desmarque <strong>'Encabezados y pies'</strong> en la ventana de configuración.
                                    </div>
                                    <div className="flex gap-3">
                                        {doc.tipo !== 'CT' && (
                                            <button onClick={() => setShowDispatchModal(true)} className="btn-secondary flex items-center gap-2 px-6 py-2 transition-transform hover:scale-105 rounded-xl border border-white/20 text-white font-bold bg-white/5 hover:bg-white/10">
                                                Órdenes de Despacho
                                            </button>
                                        )}
                                        <button onClick={handlePrint} className="btn-primary flex items-center gap-2 px-6 py-2 shadow-neon transition-transform hover:scale-105 rounded-xl bg-neon-blue hover:bg-neon-blue/80 text-black font-bold border-none">
                                            <Printer size={20} /> Imprimir Documento
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-10 text-rose-500 font-medium">Error al cargar la información del documento.</div>
                    )}
                </div>

            </div>

            <style>{`
                @media print {
                    @page { margin: 0; }
                    body { background: #fff !important; margin: 0; padding: 0; }
                    #miapp_print_container { padding-top: 10mm; padding-bottom: 10mm; }
                }
            `}</style>

            {showDispatchModal && (
                <CreateDispatchModal
                    doc={doc}
                    onClose={() => setShowDispatchModal(false)}
                />
            )}
        </div>
    );
};

export default ViewDocumentModal;
