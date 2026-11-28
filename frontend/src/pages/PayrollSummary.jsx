import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ReceiptText, Calendar, DollarSign, Wallet, FileText, Printer, Search, Plus, Trash2, X, Download, Save, TrendingUp } from 'lucide-react';
import { apiFetch, authHeaders, authJsonHeaders } from '../lib/api';

const PayrollSummary = () => {
    const [periods, setPeriods] = useState([]);
    const [selectedPeriod, setSelectedPeriod] = useState('');
    const [summary, setSummary] = useState([]);
    const [loading, setLoading] = useState(false);

    // UI States
    const [showAdvanceModal, setShowAdvanceModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [advanceData, setAdvanceData] = useState({ tipo: 'ADELANTO', monto_usd: '', nota: '' });

    // Receipt States
    const [viewingReceipt, setViewingReceipt] = useState(null);
    const [receiptDetails, setReceiptDetails] = useState([]);

    useEffect(() => {
        if (viewingReceipt) {
            fetchReceiptDetails(viewingReceipt.periodo_id, viewingReceipt.empleado_id);
        } else {
            setReceiptDetails([]);
        }
    }, [viewingReceipt]);

    const fetchReceiptDetails = async (periodId, employeeId) => {
        try {
            const res = await apiFetch(`/api/payroll/production/${periodId}/${employeeId}`, {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) setReceiptDetails(res.data);
        } catch (error) {
            console.error('Error fetching receipt details:', error);
        }
    };

    useEffect(() => {
        fetchPeriods();
    }, []);

    const fetchPeriods = async () => {
        try {
            const res = await apiFetch('/api/payroll/periods', { headers: authHeaders() }).then(r => r.json());
            if (res.ok) {
                setPeriods(res.data);
                if (res.data.length > 0) setSelectedPeriod(res.data[0].id);
            }
        } catch (error) {
            console.error('Error fetching periods:', error);
        }
    };

    useEffect(() => {
        if (selectedPeriod) fetchSummary();
    }, [selectedPeriod]);

    const fetchSummary = async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/api/payroll/summary/${selectedPeriod}`, {
                headers: authHeaders()
            }).then(r => r.json());
            if (res.ok) setSummary(res.data);
        } catch (error) {
            console.error('Error fetching summary:', error);
        } finally {
            setLoading(false);
        }
    };

    const periodInfo = periods.find(p => p.id == selectedPeriod);

    const handleSaveAdvance = async (e) => {
        e.preventDefault();
        try {
            const res = await apiFetch('/api/payroll/advances', {
                method: 'POST',
                headers: authJsonHeaders(),
                body: JSON.stringify({
                    periodo_id: selectedPeriod,
                    empleado_id: selectedEmployee.empleado_id,
                    ...advanceData,
                    fecha: new Date().toISOString().split('T')[0]
                })
            }).then(r => r.json());
            if (res.ok) {
                setShowAdvanceModal(false);
                setAdvanceData({ tipo: 'ADELANTO', monto_usd: '', nota: '' });
                fetchSummary();
            }
        } catch (error) {
            console.error('Error saving advance:', error);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const buildTotalReceiptHtml = () => {
        const format = (value) => Number(value || 0).toFixed(2);
        const rowsHtml = summary.map((r) => {
            const produccionUsd = Number(r.total_produccion_usd || 0);
            const produccionBs = Number(r.total_produccion_bs || 0) || produccionUsd * tasa;
            const adelantosUsd = Number(r.total_adelantos || 0);
            const efectivoUsd = Number(r.total_efectivo || 0);
            const netoUsd = Number(r.neto_usd || 0);
            const netoBs = Number(r.neto_bs || 0) || netoUsd * tasa;
            return `
                <tr>
                    <td>${r.empleado_nombre || ''}</td>
                    <td class="right">${format(produccionUsd)}</td>
                    <td class="right">${format(produccionBs)}</td>
                    <td class="right">${format(adelantosUsd)}</td>
                    <td class="right">${format(efectivoUsd)}</td>
                    <td class="right">${format(netoUsd)}</td>
                    <td class="right bold">${format(netoBs)}</td>
                </tr>
            `;
        }).join('');

        const periodLabel = periodInfo ? `${periodInfo.nombre} (${periodInfo.fecha_inicio} - ${periodInfo.fecha_fin})` : 'Período';

        return `
            <!doctype html>
            <html lang="es">
            <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Recibo total nómina</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 24px; color: #000; }
                    h1 { font-size: 20px; margin: 0 0 4px; text-transform: uppercase; }
                    .meta { font-size: 11px; font-weight: bold; text-transform: uppercase; }
                    .rate { margin: 12px 0; font-size: 12px; font-weight: bold; text-transform: uppercase; }
                    table { width: 100%; border-collapse: collapse; font-size: 11px; }
                    th, td { border: 1px solid #000; padding: 6px; }
                    th { background: #f1f1f1; text-transform: uppercase; }
                    .right { text-align: right; }
                    .bold { font-weight: 700; }
                    tfoot td { font-weight: 700; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <h1>Recibo Total de Nómina</h1>
                <div class="meta">${periodLabel}</div>
                <div class="rate">Tasa BCV: ${format(tasa)}</div>
                <table>
                    <thead>
                        <tr>
                            <th>Nombre</th>
                            <th class="right">Total Producción ($)</th>
                            <th class="right">Total (Bs)</th>
                            <th class="right">Adelantos ($)</th>
                            <th class="right">Efectivo ($)</th>
                            <th class="right">Total c/Deducciones ($)</th>
                            <th class="right">Total a Pagar (Bs)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml || '<tr><td colspan="7" style="text-align:center;">No hay datos para este período.</td></tr>'}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td class="right">Totales</td>
                            <td class="right">${format(totals.produccion)}</td>
                            <td class="right">${format(totals.produccion * tasa)}</td>
                            <td class="right">${format(totals.adelantos)}</td>
                            <td class="right">${format(totals.efectivo)}</td>
                            <td class="right">${format(totals.neto)}</td>
                            <td class="right">${format(totals.neto * tasa)}</td>
                        </tr>
                    </tfoot>
                </table>
            </body>
            </html>
        `;
    };

    const openTotalReceiptPreview = () => {
        const html = buildTotalReceiptHtml();
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
        const frameDoc = iframe.contentWindow?.document;
        if (!frameDoc) return;
        frameDoc.open();
        frameDoc.write(html);
        frameDoc.close();
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1000);
    };

    const downloadTotalReceiptHtml = () => {
        const html = buildTotalReceiptHtml();
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `nomina-total-${periodInfo?.nombre || 'periodo'}.html`;
        link.click();
        URL.revokeObjectURL(url);
    };

    // Calculate overall totals
    const globalTotalUsd = summary.reduce((acc, curr) => acc + Number(curr.total_produccion_usd), 0);
    const globalNetUsd = summary.reduce((acc, curr) => acc + Number(curr.neto_usd), 0);

    const SummaryCard = ({ title, usd, bs, color }) => (
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2">{title}</h3>
            <p className="text-lg font-bold text-white">USD {Number(usd).toFixed(2)}</p>
            {bs !== undefined && <p className="text-slate-400 text-xs mt-1">BS {Number(bs).toFixed(2)}</p>}
        </div>
    );

    const totals = summary.reduce((acc, row) => ({
        produccion: acc.produccion + Number(row.total_produccion_usd || 0),
        adelantos: acc.adelantos + Number(row.total_adelantos || 0),
        efectivo: acc.efectivo + Number(row.total_efectivo || 0),
        neto: acc.neto + Number(row.neto_usd || 0) // Changed from total_neto_usd to neto_usd
    }), { produccion: 0, adelantos: 0, efectivo: 0, neto: 0 });

    const selectedPeriodData = periods.find(p => p.id === Number(selectedPeriod));
    const tasa = selectedPeriodData ? Number(selectedPeriodData.tasa_bcv) : 0;

    return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 text-white font-sans payroll-print-root">
            {/* Header section (hidden during print) */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 border border-slate-800 p-6 rounded-xl print:hidden">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <ReceiptText className="text-blue-400" /> Nómina
                    </h1>
                    <p className="text-slate-400 mt-2">Resumen por período con total producción, deducciones y neto a pagar.</p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-[200px]">
                        <label className="text-slate-500 text-[10px] font-bold uppercase mb-1 block">Período</label>
                        <select
                            className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg p-2.5"
                            value={selectedPeriod}
                            onChange={(e) => setSelectedPeriod(e.target.value)}
                        >
                            {periods.map(p => (
                                <option key={p.id} value={p.id}>{p.nombre} ({p.fecha_inicio} - {p.fecha_fin})</option>
                            ))}
                        </select>
                    </div>
                    <button onClick={openTotalReceiptPreview} className="mt-5 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg shadow-lg shadow-blue-900/20">
                        Recibo total
                    </button>
                    <button onClick={downloadTotalReceiptHtml} className="mt-5 bg-slate-800 border border-slate-700 text-white font-bold py-2.5 px-4 rounded-lg hover:bg-slate-700 transition-colors">
                        Descargar HTML
                    </button>
                    <button onClick={handlePrint} className="mt-5 p-2.5 bg-slate-800 border border-slate-700 text-white rounded-lg hover:bg-slate-700 transition-colors">
                        <Printer size={20} />
                    </button>
                </div>
            </div>

            {/* Stats Cards (hidden during print) */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 print:hidden">
                <SummaryCard title="PRODUCCIÓN" usd={totals.produccion} bs={totals.produccion * tasa} />
                <SummaryCard title="ADELANTOS" usd={totals.adelantos} bs={totals.adelantos * tasa} />
                <SummaryCard title="EFECTIVO" usd={totals.efectivo} bs={totals.efectivo * tasa} />
                <SummaryCard title="NETO" usd={totals.neto} bs={totals.neto * tasa} />
                <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-xl border-l-4 border-l-blue-500">
                    <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-2 text-blue-400">NETO BS</h3>
                    <p className="text-xl font-bold text-white">BS {(totals.neto * tasa).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                    <p className="text-slate-400 text-xs mt-1">USD {totals.neto.toFixed(2)}</p>
                </div>
            </div>

            {/* Print-only total receipt */}
            <div className="hidden print:block bg-white text-black p-6 border border-black rounded-none">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h2 className="text-xl font-black uppercase">Recibo Total de Nómina</h2>
                        <p className="text-[10px] font-bold uppercase">Sistema de Nómina de Confección</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[11px] font-black border border-black px-2 py-0.5 inline-block">{periodInfo?.nombre || 'Período'}</p>
                        <p className="text-[10px] mt-1 uppercase font-bold">{periodInfo?.fecha_inicio} - {periodInfo?.fecha_fin}</p>
                    </div>
                </div>

                <div className="text-[11px] font-bold uppercase mb-2">Tasa BCV: {tasa.toFixed(2)}</div>

                <table className="w-full text-[10px] border border-black">
                    <thead className="bg-gray-100 uppercase font-bold">
                        <tr>
                            <th className="p-2 border border-black">Nombre</th>
                            <th className="p-2 border border-black text-right">Total Producción ($)</th>
                            <th className="p-2 border border-black text-right">Total (Bs)</th>
                            <th className="p-2 border border-black text-right">Adelantos ($)</th>
                            <th className="p-2 border border-black text-right">Efectivo ($)</th>
                            <th className="p-2 border border-black text-right">Total c/Deducciones ($)</th>
                            <th className="p-2 border border-black text-right">Total a Pagar (Bs)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {summary.map((r) => {
                            const produccionUsd = Number(r.total_produccion_usd || 0);
                            const produccionBs = Number(r.total_produccion_bs || 0) || produccionUsd * tasa;
                            const adelantosUsd = Number(r.total_adelantos || 0);
                            const efectivoUsd = Number(r.total_efectivo || 0);
                            const netoUsd = Number(r.neto_usd || 0);
                            const netoBs = Number(r.neto_bs || 0) || netoUsd * tasa;
                            return (
                                <tr key={r.empleado_id}>
                                    <td className="p-2 border border-black">{r.empleado_nombre}</td>
                                    <td className="p-2 border border-black text-right">{produccionUsd.toFixed(2)}</td>
                                    <td className="p-2 border border-black text-right">{produccionBs.toFixed(2)}</td>
                                    <td className="p-2 border border-black text-right">{adelantosUsd.toFixed(2)}</td>
                                    <td className="p-2 border border-black text-right">{efectivoUsd.toFixed(2)}</td>
                                    <td className="p-2 border border-black text-right">{netoUsd.toFixed(2)}</td>
                                    <td className="p-2 border border-black text-right font-bold">{netoBs.toFixed(2)}</td>
                                </tr>
                            );
                        })}
                        {summary.length === 0 && (
                            <tr>
                                <td colSpan="7" className="p-4 text-center border border-black">No hay datos para este período.</td>
                            </tr>
                        )}
                    </tbody>
                    {summary.length > 0 && (
                        <tfoot className="font-bold">
                            <tr>
                                <td className="p-2 border border-black text-right" colSpan="1">Totales</td>
                                <td className="p-2 border border-black text-right">{totals.produccion.toFixed(2)}</td>
                                <td className="p-2 border border-black text-right">{(totals.produccion * tasa).toFixed(2)}</td>
                                <td className="p-2 border border-black text-right">{totals.adelantos.toFixed(2)}</td>
                                <td className="p-2 border border-black text-right">{totals.efectivo.toFixed(2)}</td>
                                <td className="p-2 border border-black text-right">{totals.neto.toFixed(2)}</td>
                                <td className="p-2 border border-black text-right">{(totals.neto * tasa).toFixed(2)}</td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            {/* Main Table (hidden during print when viewing individual receipt) */}
            <div className={`bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden ${viewingReceipt ? 'print:hidden' : ''} print:hidden`}>
                <div className="p-4 bg-slate-800/50 border-b border-slate-800 text-white font-bold">
                    Detalle por empleado
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-xs uppercase bg-slate-800/20 text-slate-400 font-bold border-b border-slate-800">
                            <tr>
                                <th className="px-6 py-4">Empleado</th>
                                <th className="px-6 py-4">Tipo</th>
                                <th className="px-6 py-4 text-right">Producción USD</th>
                                <th className="px-6 py-4 text-right">Producción BS</th>
                                <th className="px-6 py-4 text-right text-red-400">Adelantos</th>
                                <th className="px-6 py-4 text-right text-orange-400">Efectivo</th>
                                <th className="px-6 py-4 text-right font-bold text-blue-400">Neto USD</th>
                                <th className="px-6 py-4 text-right text-green-400">Neto BS</th>
                                <th className="px-6 py-4 text-center print:hidden">Recibo</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 font-mono">
                            {loading ? (
                                <tr><td colSpan="9" className="text-center py-10 text-slate-500">Procesando datos de nómina...</td></tr>
                            ) : summary.length === 0 ? (
                                <tr><td colSpan="9" className="text-center py-10 text-slate-600 italic">No hay datos para este período.</td></tr>
                            ) : (
                                summary.map((r) => (
                                    <tr key={r.empleado_id} className="hover:bg-slate-800/30 transition-colors">
                                        <td className="px-6 py-4 text-white font-sans font-bold">{r.empleado_nombre}</td>
                                        <td className="px-6 py-4">
                                            <span className="bg-slate-800 px-2 py-1 rounded text-[10px] font-bold text-blue-400 uppercase">{r.tipo_empleado}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right font-mono text-slate-300">{Number(r.total_produccion_usd).toFixed(2)}</td>
                                        <td className="px-6 py-4 text-right font-mono text-slate-400">{(r.total_produccion_bs || 0).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-right text-red-400 font-bold">{Number(r.total_adelantos).toFixed(2)}</td>
                                        <td className="px-6 py-4 text-right text-orange-400 font-bold">{Number(r.total_efectivo).toFixed(2)}</td>
                                        <td className="px-6 py-4 text-right font-bold text-blue-400 bg-blue-500/5">{Number(r.neto_usd).toFixed(2)}</td>
                                        <td className="px-6 py-4 text-right text-green-400 font-bold">{(r.neto_bs || 0).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-center print:hidden">
                                            <button
                                                onClick={() => setViewingReceipt(r)}
                                                className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-[10px] font-bold uppercase transition-colors"
                                            >
                                                Ver recibo
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Individual Receipt View (Overlay + Print) */}
            {viewingReceipt && createPortal(
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 print:relative print:bg-white print:backdrop-none print:inset-auto print:p-0">
                    <div className="bg-white border border-gray-300 rounded-2xl w-full max-w-2xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.2)] relative print:border-0 print:shadow-none scale-80 origin-top">
                        {/* Control buttons (Hidden in print) */}
                        <div className="absolute top-4 right-4 flex gap-2 print:hidden">
                            <button onClick={handlePrint} className="p-2 bg-blue-600 text-white rounded-lg shadow-lg shadow-blue-900/20"><Printer size={20} /></button>
                            <button onClick={() => setViewingReceipt(null)} className="p-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"><X size={20} /></button>
                        </div>

                        {/* Receipt Content */}
                        <div className="p-10 font-sans" id="printable-receipt" style={{ color: "black", backgroundColor: "white" }}>
                            <div className="flex justify-between items-start mb-8 border-b-2 border-slate-200 pb-6">
                                <div>
                                    <h2 className="text-2xl font-black uppercase text-black">Recibo de Pago</h2>
                                    <p className="font-bold uppercase tracking-widest text-xs text-[#555]">Sistema de Nómina de Confección</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm border-2 border-black px-3 py-1 font-black inline-block text-black">{viewingReceipt.periodo_nombre}</p>
                                    <p className="text-[10px] mt-1 uppercase font-bold text-[#666]">Fecha: {new Date().toLocaleDateString()}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-8 mb-10">
                                <div className="space-y-1">
                                    <p className="text-[10px] uppercase font-black text-[#555]">Empleado</p>
                                    <p className="text-lg font-black uppercase leading-tight text-black">{viewingReceipt.empleado_nombre}</p>
                                    <p className="text-xs font-bold tracking-widest uppercase text-[#0d6efd]">{viewingReceipt.tipo_empleado}</p>
                                </div>
                                <div className="text-right space-y-1">
                                    <p className="text-[10px] uppercase font-black text-[#555]">Tasa Cambiaria</p>
                                    <p className="text-lg font-black text-black">{tasa} <span className="text-[10px] text-black">BS/USD</span></p>
                                </div>
                            </div>

                            <div className="space-y-3 mb-10">
                                <h3 className="text-sm font-bold uppercase border-b border-slate-300 pb-2 mb-3 text-black">Detalle de Producción</h3>
                                <table className="w-full text-xs text-left mb-6 text-black">
                                    <thead className="bg-[#f0f0f0] font-bold uppercase">
                                        <tr>
                                            <th className="py-2 px-3 text-black">Pieza / Ref</th>
                                            <th className="py-2 px-3 text-right text-black">Cant.</th>
                                            <th className="py-2 px-3 text-right text-black">Precio USD</th>
                                            <th className="py-2 px-3 text-right text-black">Total USD</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#eee]">
                                        {receiptDetails.map(d => (
                                            <tr key={d.id}>
                                                <td className="py-2 px-3 text-black">{d.descripcion} <span className="text-[#666]">({d.ref})</span></td>
                                                <td className="py-2 px-3 text-right font-mono text-black">{Number(d.cantidad).toFixed(2)}</td>
                                                <td className="py-2 px-3 text-right font-mono text-black">${Number(d.precio_usd).toFixed(4)}</td>
                                                <td className="py-2 px-3 text-right font-bold text-black">${Number(d.total_usd).toFixed(2)}</td>
                                            </tr>
                                        ))}
                                        {receiptDetails.length === 0 && (
                                            <tr><td colSpan="4" className="py-4 text-center text-[#666] italic">No hay registros de producción clasificada individualmente.</td></tr>
                                        )}
                                    </tbody>
                                </table>

                                <div className="flex justify-between text-base border-b border-slate-200 py-2">
                                    <span className="font-bold uppercase text-xs text-[#555]">Total Producción por Destajo</span>
                                    <span className="font-black text-black">${Number(viewingReceipt.total_produccion_usd).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-base border-b border-slate-200 py-2">
                                    <span className="font-bold uppercase text-xs text-[#555]">Deducción: Adelantos</span>
                                    <span className="font-bold text-[#dc3545]">-${Number(viewingReceipt.total_adelantos).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-base border-b border-slate-200 py-2">
                                    <span className="font-bold uppercase text-xs text-[#555]">Deducción: Efectivo Recibido</span>
                                    <span className="font-bold text-[#fd7e14]">-${Number(viewingReceipt.total_efectivo).toFixed(2)}</span>
                                </div>
                            </div>

                            <div className="border-2 border-black p-6 rounded-xl flex justify-between items-center shadow-sm" style={{ backgroundColor: "#f8f9fa", color: "black" }}>
                                <div>
                                    <p className="text-[10px] uppercase font-black mb-1 text-[#555]">Total Neto a Cobrar</p>
                                    <p className="text-3xl font-black text-black">${Number(viewingReceipt.neto_usd).toFixed(2)}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] uppercase font-black mb-1 text-[#555]">Monto en Bolívares</p>
                                    <p className="text-2xl font-black text-black">{(viewingReceipt.neto_bs || 0).toLocaleString()} <span className="text-sm">Bs</span></p>
                                </div>
                            </div>

                            <div className="mt-16 pt-10 border-t border-dashed border-slate-400 grid grid-cols-2 gap-10">
                                <div className="text-center">
                                    <div className="h-px bg-black mb-2"></div>
                                    <p className="text-[10px] uppercase font-bold text-black">Firma de la Empresa</p>
                                </div>
                                <div className="text-center">
                                    <div className="h-px bg-black mb-2"></div>
                                    <p className="text-[10px] uppercase font-bold text-black">Firma del Trabajador</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Advance/Deduction Modal (Original modal preserved but hidden, as we have a new page for this) */}
            {showAdvanceModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl">
                        <div className="px-6 py-4 border-b border-slate-700 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-white uppercase">Registrar Deducción</h2>
                            <button onClick={() => setShowAdvanceModal(false)} className="text-gray-400 hover:text-white"><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSaveAdvance} className="p-6 space-y-4">
                            <div>
                                <p className="text-xs text-blue-400 font-bold uppercase mb-2">Empleado: {selectedEmployee?.empleado_nombre}</p>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Tipo de Movimiento</label>
                                <select
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                                    value={advanceData.tipo}
                                    onChange={(e) => setAdvanceData({ ...advanceData, tipo: e.target.value })}
                                >
                                    <option value="ADELANTO">ADELANTO</option>
                                    <option value="EFECTIVO">EFECTIVO</option>
                                    <option value="AHORRO">AHORRO / PENDIENTE</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Monto (USD)</label>
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                                    value={advanceData.monto_usd}
                                    onChange={(e) => setAdvanceData({ ...advanceData, monto_usd: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Nota</label>
                                <textarea
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white h-20 resize-none text-sm"
                                    placeholder="Motivo del adelanto o deducción..."
                                    value={advanceData.nota}
                                    onChange={(e) => setAdvanceData({ ...advanceData, nota: e.target.value })}
                                ></textarea>
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowAdvanceModal(false)} className="flex-1 py-2 bg-slate-700 text-white rounded-lg">Cancelar</button>
                                <button type="submit" className="flex-1 py-2 bg-emerald-600 text-white rounded-lg font-bold flex items-center justify-center gap-2">
                                    <Save size={18} /> Procesar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PayrollSummary;
