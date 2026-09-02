import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Link as RouterLink } from 'react-router-dom';

const MenuWidget = ({ block, projectId, styles }) => {
    const { menuId } = block.content || {};
    const [menuData, setMenuData] = useState(null);

    useEffect(() => {
        if (menuId) {
            fetchMenu();
        }
    }, [menuId]);

    const fetchMenu = async () => {
        const { data } = await api
            .from('menus')
            .select('structure')
            .eq('id', menuId)
            .single();
        if (data) setMenuData(data.structure);
    };

    if (!menuId || !menuData) {
        return (
            <div className="p-4 border border-dashed border-slate-300 text-slate-400 text-center text-sm rounded-lg bg-slate-50">
                Selecione um menu nas configurações deste bloco.
            </div>
        );
    }

    const {
        gap = '20px',
        textColor = '#334155',
        hoverColor = '#2563EB',
        activeColor = '#2563EB',
        justifyContent = 'flex-start',
        flexDirection = 'row',
        fontSize,
        fontWeight,
        fontFamily,
        textTransform,
        fontStyle,
        textDecoration,
        lineHeight,
        letterSpacing
    } = styles || block.styles || {};

    // Use block.styles.flexDirection if available, else default to row
    const finalFlexDirection = block.styles?.flexDirection || 'row';

    // Helper to check active state (simple URL match)
    const isActive = (url) => {
        if (!url) return false;
        try {
            return window.location.pathname === url || window.location.pathname.endsWith(url);
        } catch {
            return false;
        }
    };

    return (
        <nav
            className="w-full h-full flex"
            style={{
                justifyContent,
                flexDirection,
                gap
            }}
        >
            {menuData.map((link) => {
                const active = isActive(link.url);
                return (
                    <a
                        key={link.id}
                        href={link.url}
                        target={link.target || '_self'}
                        className="transition-colors"
                        style={{
                            color: active ? activeColor : textColor,
                            fontSize,
                            fontWeight,
                            fontFamily,
                            textTransform,
                            fontStyle,
                            textDecoration,
                            lineHeight,
                            letterSpacing
                        }}
                        onMouseEnter={(e) => {
                            if (!active) e.target.style.color = hoverColor;
                        }}
                        onMouseLeave={(e) => {
                            if (!active) e.target.style.color = textColor;
                        }}
                    >
                        {link.label}
                    </a>
                );
            })}
        </nav>
    );
};

export default MenuWidget;
