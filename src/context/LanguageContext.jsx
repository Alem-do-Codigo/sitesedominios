import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n from '../i18n';
import { useAuth } from './AuthContext';

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
    const { user } = useAuth();
    const [language, setLanguageState] = useState(localStorage.getItem('language') || 'pt-BR');

    // Sincroniza com a preferência salva no perfil do usuário quando ele loga
    // (mesmo padrão do ThemeContext para theme_preference).
    useEffect(() => {
        if (user?.language_preference) {
            setLanguageState(user.language_preference);
        }
    }, [user?.language_preference]);

    useEffect(() => {
        i18n.changeLanguage(language);
        localStorage.setItem('language', language);
    }, [language]);

    const setLanguage = (lang) => {
        setLanguageState(lang);
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};
