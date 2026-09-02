import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ptBR from '../locales/pt-BR.json';
import ptPT from '../locales/pt-PT.json';

// Painel/admin do Blokix apenas — o site publicado pelos clientes não usa isto.
// Idiomas suportados por enquanto: português do Brasil (padrão) e de Portugal.
i18n
    .use(initReactI18next)
    .init({
        resources: {
            'pt-BR': { translation: ptBR },
            'pt-PT': { translation: ptPT },
        },
        lng: localStorage.getItem('language') || 'pt-BR',
        fallbackLng: 'pt-BR',
        interpolation: {
            escapeValue: false, // React já escapa por padrão
        },
    });

export default i18n;
