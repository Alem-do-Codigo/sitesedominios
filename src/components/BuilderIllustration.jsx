import React from 'react';
import { Image as ImageIcon, Type, Square, LayoutGrid, Link2, ShoppingCart, Search, Menu, Play } from 'lucide-react';

// A CSS-only (no video) animated mockup of a page-builder canvas, for the login page's
// side panel. Built from plain divs so it stays lightweight and theme-able with Tailwind —
// no external image/video asset required.
const BuilderIllustration = () => {
    const cards = new Array(8).fill(0);

    return (
        <div className="relative w-full max-w-sm mx-auto select-none" aria-hidden="true">
            {/* Floating tool palette */}
            <div
                className="hidden sm:flex absolute -left-4 top-10 z-20 flex-col gap-2 bg-white/95 backdrop-blur rounded-2xl shadow-xl border border-white/40 p-2 animate-float-slow"
                style={{ animationDelay: '0.2s' }}
            >
                <div className="h-1.5 w-10 rounded-full bg-[#1b98e0]/30 mb-1" />
                <div className="grid grid-cols-2 gap-1.5">
                    {[Square, Type, LayoutGrid, ImageIcon, Link2, ShoppingCart].map((Icon, i) => (
                        <div
                            key={i}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${i === 0 ? 'bg-[#1b98e0] text-white' : 'bg-slate-100 text-slate-400'}`}
                        >
                            <Icon className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </div>
                    ))}
                </div>
            </div>

            {/* Browser window */}
            <div className="relative bg-white rounded-2xl shadow-2xl border border-white/40 overflow-hidden">
                {/* Chrome bar */}
                <div className="flex items-center gap-1.5 px-4 py-3 border-b border-slate-100">
                    <span className="w-2 h-2 rounded-full bg-slate-200" />
                    <span className="w-2 h-2 rounded-full bg-slate-200" />
                    <span className="w-2 h-2 rounded-full bg-slate-200" />
                    <div className="flex-1" />
                    <Search className="w-3.5 h-3.5 text-slate-300" />
                    <ShoppingCart className="w-3.5 h-3.5 text-slate-300" />
                    <Menu className="w-3.5 h-3.5 text-slate-300" />
                </div>

                {/* Hero block */}
                <div className="bg-gradient-to-br from-[#1b98e0] to-[#09354e] px-5 py-6 flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 animate-pulse-soft">
                        <ImageIcon className="w-8 h-8 text-white/70" strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 space-y-2">
                        <div className="h-2 rounded-full bg-white/70 overflow-hidden" style={{ '--line-w': '85%' }}>
                            <div className="h-full bg-white/70 rounded-full animate-draw-line" style={{ width: 'var(--line-w)' }} />
                        </div>
                        <div className="h-2 rounded-full bg-white/40 overflow-hidden" style={{ '--line-w': '65%' }}>
                            <div className="h-full bg-white/40 rounded-full animate-draw-line" style={{ width: 'var(--line-w)', animationDelay: '0.15s' }} />
                        </div>
                        <div className="h-2 rounded-full bg-white/40 overflow-hidden" style={{ '--line-w': '45%' }}>
                            <div className="h-full bg-white/40 rounded-full animate-draw-line" style={{ width: 'var(--line-w)', animationDelay: '0.3s' }} />
                        </div>
                    </div>
                </div>

                {/* Product grid */}
                <div className="p-4">
                    <div className="h-2 w-28 rounded-full bg-slate-200 mb-3" />
                    <div className="grid grid-cols-4 gap-2">
                        {cards.map((_, i) => (
                            <div
                                key={i}
                                className="rounded-lg border border-slate-100 bg-slate-50 p-1.5 opacity-0 animate-fade-slide-up"
                                style={{ animationDelay: `${0.4 + i * 0.08}s` }}
                            >
                                <div className="aspect-square rounded-md bg-slate-200/80 flex items-center justify-center relative">
                                    <ImageIcon className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#1b98e0]" />
                                </div>
                                <div className="h-1 w-3/4 rounded-full bg-slate-300 mt-1.5" />
                                <div className="h-1 w-1/2 rounded-full bg-slate-200 mt-1" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer strip */}
                <div className="grid grid-cols-4 gap-3 px-4 pb-4">
                    {new Array(4).fill(0).map((_, i) => (
                        <div key={i} className="space-y-1">
                            <div className="h-1.5 w-8 rounded-full bg-[#1b98e0]/60" />
                            <div className="h-1 w-full rounded-full bg-slate-200" />
                            <div className="h-1 w-2/3 rounded-full bg-slate-100" />
                        </div>
                    ))}
                </div>
            </div>

            {/* Floating media cards */}
            <div
                className="hidden sm:block absolute -right-2 -top-4 z-20 w-24 bg-white rounded-xl shadow-xl border border-white/40 p-2 animate-float-slow"
                style={{ animationDelay: '0.6s' }}
            >
                <div className="h-12 rounded-lg bg-[#1b98e0]/10 flex items-center justify-center mb-1.5">
                    <Play className="w-5 h-5 text-[#1b98e0]" fill="currentColor" />
                </div>
                <div className="h-1 w-full rounded-full bg-slate-200" />
                <div className="h-1 w-2/3 rounded-full bg-slate-100 mt-1" />
            </div>

            <div
                className="hidden sm:block absolute -right-4 bottom-6 z-20 w-20 bg-white rounded-xl shadow-xl border border-white/40 p-2 animate-float-slow"
                style={{ animationDelay: '1.1s' }}
            >
                <div className="h-10 rounded-lg bg-[#09354e]/10 flex items-center justify-center mb-1.5">
                    <Play className="w-4 h-4 text-[#09354e]" fill="currentColor" />
                </div>
                <div className="h-1 w-full rounded-full bg-slate-200" />
            </div>
        </div>
    );
};

export default BuilderIllustration;
