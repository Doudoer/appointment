import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { createPortal } from 'react-dom';

const ConfirmModal = ({ isOpen, onClose, onConfirm, title = "Confirmar Acción", message = "¿Estás seguro de continuar?", confirmText = "Confirmar", cancelText = "Cancelar", isDestructive = true }) => {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden">
                {/* Decorative header line */}
                <div className={`h-1 w-full ${isDestructive ? 'bg-red-500' : 'bg-blue-500'}`}></div>

                <div className="p-6">
                    <div className="flex gap-4">
                        <div className={`mt-1 flex-shrink-0 p-2 rounded-full ${isDestructive ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                            <AlertTriangle size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
                            <p className="text-sm text-slate-400 leading-relaxed">{message}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800/50 px-6 py-4 border-t border-slate-700 flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors font-medium text-sm border border-slate-600"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-4 py-2 rounded-lg transition-colors font-bold text-sm text-white ${isDestructive ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-900/20' : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-900/20'}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ConfirmModal;
