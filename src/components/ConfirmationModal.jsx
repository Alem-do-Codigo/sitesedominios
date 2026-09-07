import React, { useId, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

const ConfirmationModal = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    type = 'danger', // 'danger' | 'warning' | 'info' | 'success'
    isLoading = false,
    showInput = false,
    initialInputValue = '',
    inputPlaceholder = '',
    inputLabel = '',
    errorMessage = ''
}) => {
    const inputId = useId();
    const [inputValue, setInputValue] = useState('');

    const handleConfirm = () => {
        if (isLoading || (showInput && !inputValue.trim())) return;
        if (showInput) {
            onConfirm(inputValue);
        } else {
            onConfirm();
        }
    };

    const getIcon = () => {
        switch (type) {
            case 'danger': return <AlertTriangle className="w-6 h-6 text-red-600" />;
            case 'warning': return <AlertTriangle className="w-6 h-6 text-amber-600" />;
            case 'success': return <CheckCircle className="w-6 h-6 text-green-600" />;
            default: return <HelpCircle className="w-6 h-6 text-blue-600" />;
        }
    };

    const getButtonColor = () => {
        switch (type) {
            case 'danger': return 'bg-red-600 hover:bg-red-700 focus:ring-red-500';
            case 'warning': return 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500';
            case 'success': return 'bg-green-600 hover:bg-green-700 focus:ring-green-500';
            default: return 'bg-[#1b98e0] hover:bg-[#1683c2] focus:ring-blue-500';
        }
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={(open) => !open && !isLoading && onClose()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-in fade-in duration-200" />
                <Dialog.Content onOpenAutoFocus={() => showInput && setInputValue(initialInputValue || '')} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-[calc(100vw-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto z-[70] animate-in zoom-in-95 duration-200 p-0 border border-slate-100 dark:border-slate-700">

                    <div className="p-6">
                        <div className="flex items-start gap-4">
                            <div className={`p-2 rounded-full shrink-0 ${type === 'danger' ? 'bg-red-50 dark:bg-red-900/20' :
                                type === 'warning' ? 'bg-amber-50 dark:bg-amber-900/20' :
                                    type === 'success' ? 'bg-green-50 dark:bg-green-900/20' : 'bg-blue-50 dark:bg-blue-900/20'
                                }`}>
                                {getIcon()}
                            </div>
                            <div className="flex-1">
                                <Dialog.Title className={`text-lg font-semibold mb-2 ${type === 'success' ? 'text-green-800 dark:text-green-300' : 'text-slate-800 dark:text-white'}`}>
                                    {title}
                                </Dialog.Title>
                                <Dialog.Description className={`text-sm leading-relaxed ${type === 'success' ? 'text-green-700 dark:text-green-400' : 'text-slate-600 dark:text-slate-400'}`}>
                                    {message}
                                </Dialog.Description>

                                {showInput && (
                                    <div className="mt-4">
                                        {inputLabel && <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">{inputLabel}</label>}
                                        <input
                                            id={inputId}
                                            type="text"
                                            value={inputValue}
                                            disabled={isLoading}
                                            onChange={(e) => setInputValue(e.target.value)}
                                            placeholder={inputPlaceholder}
                                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-[5px] focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && inputValue.trim()) handleConfirm();
                                            }}
                                        />
                                    </div>
                                )}
                                {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">{errorMessage}</p>}
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-700">
                        {cancelText && (
                            <button
                                onClick={onClose}
                                disabled={isLoading}
                                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 border border-transparent rounded-[5px] transition-colors disabled:opacity-50"
                            >
                                {cancelText}
                            </button>
                        )}
                        <button
                            onClick={handleConfirm}
                            disabled={isLoading || (showInput && !inputValue.trim())}
                            className={`px-4 py-2 text-sm font-medium text-white rounded-[5px] shadow-sm transition-all flex items-center gap-2 ${getButtonColor()} disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            {isLoading && <LoadingSpinner size="sm" />}
                            {confirmText}
                        </button>
                    </div>

                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};

export default ConfirmationModal;
