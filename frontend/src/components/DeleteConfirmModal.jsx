import React, { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';

const DeleteConfirmModal = ({ itemType, itemName, onConfirm, onClose }) => {
    const [confirmText, setConfirmText] = useState('');
    const [error, setError] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);

    const handleConfirm = async () => {
        if (confirmText !== 'ELIMINAR') {
            setError('Debes escribir la palabra exacta "ELIMINAR" para continuar.');
            return;
        }

        setIsDeleting(true);
        setError('');

        try {
            await onConfirm();
        } catch (err) {
            setError(err.message || 'Error al eliminar');
            setIsDeleting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="glass-card max-w-md w-full p-6 relative border border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.15)] flex flex-col gap-6">

                <div className="flex justify-center mb-2">
                    <div className="w-16 h-16 rounded-full bg-rose-500/20 flex items-center justify-center border border-rose-500/30">
                        <AlertTriangle className="text-rose-500 w-8 h-8" />
                    </div>
                </div>

                <div className="text-center">
                    <h2 className="text-xl text-white font-bold tracking-tight mb-2">
                        Eliminar {itemType}
                    </h2>
                    <p className="text-gray-400 text-sm">
                        Estás a punto de eliminar <strong className="text-white">{itemName}</strong> de forma permanente. Esta acción no se puede deshacer.
                    </p>
                </div>

                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4">
                    <label className="block text-sm text-gray-300 mb-2 font-medium">
                        Para confirmar, escribe <span className="text-rose-400 font-bold select-all tracking-widest">ELIMINAR</span> abajo:
                    </label>
                    <input
                        type="text"
                        className="input-premium w-full !border-rose-500/30 focus:!border-rose-500/60 focus:!shadow-[0_0_0_2px_rgba(244,63,94,0.2)] text-center font-bold tracking-widest uppercase"
                        placeholder="ELIMINAR"
                        value={confirmText}
                        onChange={(e) => {
                            setConfirmText(e.target.value);
                            setError('');
                        }}
                    />
                    {error && <p className="text-rose-500 text-xs mt-2 font-medium">{error}</p>}
                </div>

                <div className="flex gap-3 justify-end mt-2">
                    <button
                        className="btn-secondary flex-1 border-white/10 hover:bg-white/5 disabled:opacity-50"
                        onClick={onClose}
                        disabled={isDeleting}
                    >
                        Cancelar
                    </button>
                    <button
                        className="btn-danger flex-1 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleConfirm}
                        disabled={confirmText !== 'ELIMINAR' || isDeleting}
                    >
                        {isDeleting ? (
                            <span className="flex items-center gap-2">
                                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Eliminando...
                            </span>
                        ) : (
                            <>
                                <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                Confirmar Borrado
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteConfirmModal;
