import React, { useState, useRef, useEffect, useId } from 'react';
import { LogOut, User, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeImageUrl } from '../utils/urlUtils';

const UserMenu = ({ user, onLogout, hideAccountLink = false, roleLabelOverride }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);
    const triggerRef = useRef(null);
    const menuId = useId();

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('focusin', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('focusin', handleClickOutside);
        };
    }, [isOpen]);

    const getInitials = (name) => {
        if (!name) return 'U';
        return name.trim().split(/\s+/).map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U';
    };

    return (
        <div className="relative" ref={menuRef} onKeyDown={event => {
            if (event.key === 'Escape' && isOpen) {
                event.stopPropagation();
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        }}>
            <button
                type="button"
                ref={triggerRef}
                aria-label={`Conta de ${user?.full_name || 'utilizador'}`}
                aria-expanded={isOpen}
                aria-controls={menuId}
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 p-1.5 rounded-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b98e0]"
            >
                <div className="text-right hidden md:block">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{user?.full_name || 'Usuário'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{roleLabelOverride || user?.plan_type || 'Plano Inicial'}</p>
                </div>

                <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center overflow-hidden text-slate-600 dark:text-slate-300">
                    {user?.avatar_url ? (
                        <img src={normalizeImageUrl(user.avatar_url)} alt="" className="h-full w-full rounded-full object-cover" />
                    ) : (
                        getInitials(user?.full_name)
                    )}
                </div>

                <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

                <div id={menuId} hidden={!isOpen} className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-800 rounded-[5px] shadow-lg border border-slate-100 dark:border-slate-700 py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-50 dark:border-slate-700 md:hidden">
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.full_name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                    </div>

                    <div className="py-1">
                        {!hideAccountLink && (
                            <Link
                                to="/settings"
                                className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-[#1b98e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1b98e0] transition-colors"
                                onClick={() => setIsOpen(false)}
                            >
                                <User size={16} />
                                Minha Conta
                            </Link>
                        )}
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-700 my-1"></div>

                    <div className="py-1">
                        <button
                            type="button"
                            onClick={() => {
                                setIsOpen(false);
                                onLogout();
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1b98e0] transition-colors"
                        >
                            <LogOut size={16} />
                            Sair
                        </button>
                    </div>
                </div>
        </div>
    );
};

export default UserMenu;
