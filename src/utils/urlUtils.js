/**
 * Normalizes an image URL to ensure it works in both local and production environments.
 * Specifically handles cases where absolute localhost URLs might have been saved in the database.
 */
export const normalizeImageUrl = (url) => {
    if (!url) return url;
    
    // If it's a base64 image, blob, or data URL, leave it alone
    if (url.startsWith('data:') || url.startsWith('blob:')) {
        return url;
    }

    // If it's already a full external URL (like placehold.co or another domain), leave it
    if (url.startsWith('http') && !url.includes('localhost') && !url.includes('127.0.0.1')) {
        return url;
    }

    const apiUrl = import.meta.env.VITE_API_URL || '';
    
    // If it points to localhost or 127.0.0.1, replace the origin with the current API URL
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
        try {
            const urlObj = new URL(url);
            // Reconstruct using apiUrl + pathname + search
            const path = urlObj.pathname;
            // Ensure we don't double slash if apiUrl ends with / and path starts with /
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            const cleanPath = path.startsWith('/') ? path : `/${path}`;
            return `${baseUrl}${cleanPath}${urlObj.search}`;
        } catch (e) {
            // Fallback: simple string replacement if URL parsing fails
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            return url.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, baseUrl);
        }
    }

    // If it's a relative path starting with /uploads, prepend the API URL
    if (url.startsWith('/uploads')) {
        const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
        return `${baseUrl}${url}`;
    }

    // If it's a relative path that doesn't start with http, prepend API URL if it looks like an upload
    // (e.g., "projectId/site/image.png" from MediaGallery)
    if (!url.startsWith('http') && !url.startsWith('/') && (url.includes('/') || url.includes('.'))) {
        const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
        return `${baseUrl}/uploads/${url}`;
    }

    return url;
};

export const normalizeBankName = (name) => {
    if (!name) return '';
    const upper = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    if (upper.includes("SANTANDER")) return "Banco Santander Totta, S.A.";
    if (upper.includes("UNICRE")) return "Unicre - Instituição Financeira de Crédito, S.A.";
    if (upper.includes("ABANCA")) return "Abanca Corporacíon Bancaria, S.A. - Sucursal em Portugal";
    if (upper.includes("CAIXA GERAL")) return "Caixa Geral de Depósitos, S.A.";
    if (upper.includes("NOVO BANCO")) return "Novo Banco, S.A.";
    if (upper.includes("BNI")) return "Banco BNI Europa, S.A.";
    if (upper.includes("BPI")) return "Banco BPI, S.A.";
    if (upper.includes("BANKINTER")) return "Bankinter, S.A. - Sucursal em Portugal";
    if (upper.includes("AGRICOLA") || upper.includes("SICAM")) return "Caixa Central de Crédito Agrícola Mútuo, CRL";
    if (upper.includes("BILBAO") || upper.includes("BBVA")) return "Banco Bilbao Vizcaya Argentaria, S.A. - Sucursal em Portugal";
    if (upper.includes("COFIDIS")) return "Cofidis - Sucursal da S.A. francesa Cofidis";
    if (upper.includes("BIC")) return "Banco BIC Português, S.A.";
    if (upper.includes("PRIMUS")) return "Banco Primus, S.A.";
    if (upper.includes("UNION") || upper.includes("UCI")) return "Únion de Créditos Inmobiliarios, S.A. - Estabelecimiento Financiero de Crédito (Sociedad Unipersonal) - Sucursal em Portugal";
    if (upper.includes("CTT")) return "Banco CTT, S.A.";
    return name;
};

export const getFilenameFromUrl = (url) => {
    if (!url) return '';
    try {
        let path = url;
        if (url.startsWith('http')) {
            const urlObj = new URL(url);
            path = urlObj.pathname;
        }
        const parts = path.split('/');
        const lastPart = parts[parts.length - 1];
        return decodeURIComponent(lastPart);
    } catch (e) {
        console.error('Error parsing filename from URL:', url, e);
        return '';
    }
};

export default normalizeImageUrl;
