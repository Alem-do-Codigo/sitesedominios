import React, { useState, useMemo } from 'react';
import { X, Search } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

const IconPickerModal = ({ isOpen, onClose, onSelect }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [limit, setLimit] = useState(100);

    // Get all icon names, excluding internal exports/types if any
    // Lucide exports icons as React components
    const iconNames = useMemo(() => {
        return Object.keys(LucideIcons).filter(key => {
            // Filter out non-component exports if any (though usually Lucide just exports components)
            // Also filter out 'createLucideIcon' or similar helpers if they exist at top level
            return key !== 'default' && key !== 'createLucideIcon';
        });
    }, []);

    const filteredIcons = useMemo(() => {
        if (!searchTerm) return iconNames;
        const lowerTerm = searchTerm.toLowerCase();
        return iconNames.filter(name => name.toLowerCase().includes(lowerTerm));
    }, [searchTerm, iconNames]);

    const displayedIcons = filteredIcons.slice(0, limit);

    const handleLoadMore = () => {
        setLimit(prev => prev + 100);
    };

    // Reset limit when search changes
    React.useEffect(() => {
        setLimit(100);
    }, [searchTerm]);

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[2000] animate-in fade-in" />
                <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col z-[2001] animate-in zoom-in-95 p-0 border border-slate-200 dark:border-slate-700">

                    {/* Header */}
                    <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
                        <div>
                            <Dialog.Title className="text-xl font-bold text-slate-800 dark:text-white">
                                Selecionar Ícone
                            </Dialog.Title>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                {filteredIcons.length} ícones encontrados
                            </p>
                        </div>
                        <Dialog.Close asChild>
                            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </Dialog.Close>
                    </div>

                    {/* Search */}
                    <div className="p-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex-shrink-0">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar ícone (ex: arrow, user, star)..."
                                className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                autoFocus
                            />
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-slate-300">
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-4">
                            {displayedIcons.map(iconName => {
                                const Icon = LucideIcons[iconName];
                                if (!Icon) return null;

                                return (
                                    <button
                                        key={iconName}
                                        onClick={() => {
                                            onSelect(iconName);
                                            onClose();
                                        }}
                                        className="flex flex-col items-center gap-2 p-3 rounded-[5px] hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 border border-transparent hover:border-blue-100 dark:hover:border-blue-900/50 transition-all group"
                                        title={iconName}
                                    >
                                        <Icon className="w-6 h-6 text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                                        <span className="text-[10px] text-slate-500 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate w-full text-center">
                                            {iconName}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {displayedIcons.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
                                <Search className="w-8 h-8 mb-2 opacity-50" />
                                <p className="text-sm">Nenhum ícone encontrado para "{searchTerm}"</p>
                            </div>
                        )}

                        {displayedIcons.length < filteredIcons.length && (
                            <div className="flex justify-center mt-6">
                                <button
                                    onClick={handleLoadMore}
                                    className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-[5px] text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-600"
                                >
                                    Carregar mais ícones
                                </button>
                            </div>
                        )}
                    </div>

                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};

export default IconPickerModal;
