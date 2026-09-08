import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Bell, FolderOpen, Menu, ShieldCheck, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import UserMenu from './UserMenu';

export default function PanelLayout({ children, navigation, footerNavigation, headerActions, navigationLabel = 'Navegação principal' }) {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const isAdmin = user?.role === 'admin';
    const home = isAdmin ? '/admin' : '/dashboard';
    const items = navigation ?? [
        { id: 'projects', label: 'Projetos', icon: FolderOpen, to: '/dashboard' },
        ...(isAdmin ? [{ id: 'admin', label: 'Administração', icon: ShieldCheck, to: '/admin' }] : []),
    ];
    const footerItems = footerNavigation ?? [{ id: 'account', label: 'Minha Conta', icon: User, to: '/settings' }];

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 1024px)');
        const closeOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
        desktop.addEventListener('change', closeOnDesktop);
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, []);

    const renderItem = item => {
        if (item.heading) return <p key={item.id} className="px-3 pb-2 pt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{item.label}</p>;
        const Icon = item.icon;
        const content = <>{Icon && <Icon size={16} aria-hidden="true" />}<span>{item.label}</span></>;
        if (item.to) return <NavLink key={item.id} to={item.to} end onClick={() => setMobileOpen(false)} className={({ isActive }) => `panel-nav-item${isActive ? ' is-active' : ''}`}>{content}</NavLink>;
        return <button key={item.id} type="button" aria-current={item.active ? 'page' : undefined} className={`panel-nav-item${item.active ? ' is-active' : ''}`} onClick={() => {
            item.onClick();
            setMobileOpen(false);
        }}>{content}</button>;
    };

    const sidebar = <>
        <div className="flex h-[73px] shrink-0 items-center border-b border-slate-100 px-4 dark:border-slate-700">
            <Link to={home} onClick={() => setMobileOpen(false)} aria-label="Blokix — início" className="rounded-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b98e0]">
                <img src="/blokix_logo_transparente_preto.png" alt="Blokix" className="h-8 w-auto dark:hidden" />
                <img src="/blokix_logo_transparente_branco.png" alt="Blokix" className="hidden h-8 w-auto dark:block" />
            </Link>
        </div>
        <nav aria-label={navigationLabel} className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">{items.map(renderItem)}</nav>
        <nav aria-label="Definições e conta" className="shrink-0 space-y-1 border-t border-slate-100 p-3 dark:border-slate-700">{footerItems.map(renderItem)}</nav>
    </>;

    return <div className="panel-shell flex h-dvh overflow-hidden bg-[#F4F7FB] text-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <a href="#panel-content" className="sr-only z-[80] rounded-[5px] bg-white p-3 text-slate-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar para o conteúdo</a>
        <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 lg:flex">{sidebar}</aside>
        <div className="flex min-w-0 flex-1 flex-col">
            <header className="z-40 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 dark:border-slate-700 dark:bg-slate-800 sm:px-6 lg:justify-end lg:px-10">
                <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
                    <Dialog.Trigger asChild><button type="button" aria-label="Abrir navegação" className="panel-icon-button lg:hidden"><Menu size={20} aria-hidden="true" /></button></Dialog.Trigger>
                    <Dialog.Portal>
                        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden" />
                        <Dialog.Content className="panel-shell fixed inset-y-0 left-0 z-[60] flex w-64 max-w-[calc(100vw-2rem)] flex-col border-r border-slate-200 bg-white text-slate-800 shadow-xl dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 lg:hidden" aria-describedby={undefined}>
                            <Dialog.Title className="sr-only">{navigationLabel}</Dialog.Title>
                            <Dialog.Close asChild><button type="button" aria-label="Fechar navegação" className="panel-icon-button absolute right-3 top-4"><X size={20} aria-hidden="true" /></button></Dialog.Close>
                            {sidebar}
                        </Dialog.Content>
                    </Dialog.Portal>
                </Dialog.Root>
                <div className="flex min-w-0 items-center gap-2">
                    {headerActions}
                    <span className="p-2 text-slate-500 dark:text-slate-400" role="img" aria-label="Notificações indisponíveis" title="Notificações indisponíveis"><Bell size={20} aria-hidden="true" /></span>
                    <UserMenu user={user} roleLabelOverride={isAdmin ? 'Administrador' : undefined} onLogout={async () => { await signOut(); navigate('/login'); }} />
                </div>
            </header>
            <main id="panel-content" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 focus:outline-none sm:p-6 lg:p-10">{children}</main>
        </div>
    </div>;
}
