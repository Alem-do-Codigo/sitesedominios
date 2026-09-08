import React from 'react';
import { X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import MediaGallery from './MediaGallery';

const ImagePickerModal = ({ isOpen, onClose, onSelect, projectId, initialFolder = 'site', allowFolderSelection = true, acceptedMimeTypes }) => {
    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-in fade-in" />
                <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden z-[70] animate-in zoom-in-95 p-0 border border-slate-200 dark:border-slate-700">

                    <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-700">
                        <Dialog.Title className="text-xl font-bold text-slate-800 dark:text-white">
                            Selecionar Imagem
                        </Dialog.Title>
                        <Dialog.Close asChild>
                            <button type="button" aria-label="Fechar seletor de imagem" className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                                <X className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </Dialog.Close>
                    </div>

                    <div className="p-6 h-full overflow-y-auto max-h-[calc(80vh-80px)]">
                        <MediaGallery
                            projectId={projectId}
                            selectMode={true}
                            initialFolder={initialFolder}
                            allowFolderSelection={allowFolderSelection}
                            acceptedMimeTypes={acceptedMimeTypes}
                            onSelect={(url) => {
                                onSelect(url);
                                onClose();
                            }}
                        />
                    </div>

                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};

export default ImagePickerModal;
