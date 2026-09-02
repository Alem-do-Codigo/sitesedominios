import React from 'react';
import { useLanguage } from '../context/LanguageContext';

const LanguageSwitcher = ({ className = "" }) => {
    const { language, setLanguage } = useLanguage();
    const isPT = language === 'pt-PT';

    return (
        <button
            onClick={() => setLanguage(isPT ? 'pt-BR' : 'pt-PT')}
            className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 bg-slate-300 dark:bg-slate-700 ${className}`}
            title={isPT ? 'Mudar para Português (Brasil)' : 'Mudar para Português (Portugal)'}
        >
            <span
                className={`${isPT ? 'translate-x-9' : 'translate-x-1'} inline-flex h-6 w-6 transform rounded-full bg-white transition-transform items-center justify-center shadow-sm pointer-events-none text-[9px] font-bold text-slate-700`}
            >
                {isPT ? 'PT' : 'BR'}
            </span>
        </button>
    );
};

export default LanguageSwitcher;
