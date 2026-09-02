import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = ({ className = "" }) => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${theme === 'dark' ? 'bg-[#1b98e0]' : 'bg-slate-300'} ${className}`}
            title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
        >
            <span
                className={`${theme === 'dark' ? 'translate-x-7' : 'translate-x-1'} inline-flex h-6 w-6 transform rounded-full bg-white transition-transform items-center justify-center shadow-sm pointer-events-none`}
            >
                {theme === 'dark' ? (
                    <Moon size={14} className="text-blue-600 fill-current" />
                ) : (
                    <Sun size={14} className="text-orange-500 fill-current" />
                )}
            </span>
        </button>
    );
};

export default ThemeToggle;
