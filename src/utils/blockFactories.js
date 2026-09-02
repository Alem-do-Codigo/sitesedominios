
export const generateId = () => Math.random().toString(36).substr(2, 9);

export const createBlock = (type, subtype = null) => {
    const baseBlock = {
        id: generateId(),
        type,
        subtype,
        visibility: { desktop: true, mobile: true },
        styles: {},
        mobileStyles: {}
    };

    switch (type) {
        case 'text':
            return {
                ...baseBlock,
                content: subtype === 'title' ? 'Novo Título' : 'Seu texto aqui...',
                styles: subtype === 'title' ? {
                    fontSize: '32px', fontWeight: '700', color: '#1e293b', marginBottom: '16px', lineHeight: '1.2', textAlign: 'left'
                } : {
                    fontSize: '16px', fontWeight: '400', color: '#475569', lineHeight: '1.6', textAlign: 'left'
                },
                mobileStyles: subtype === 'title' ? { fontSize: '24px' } : { fontSize: '14px' }
            };

        case 'image':
            return {
                ...baseBlock,
                content: 'https://placehold.co/600x400',
                styles: { width: '100%', height: 'auto', borderRadius: '8px' }
            };

        case 'video':
            return {
                ...baseBlock,
                content: 'https://www.w3schools.com/html/mov_bbb.mp4',
                styles: { width: '100%', height: 'auto', borderRadius: '8px', controls: true }
            };

        case 'button':
            return {
                ...baseBlock,
                content: 'Clique Aqui',
                actionUrl: '#',
                styles: {
                    backgroundColor: '#2563EB', color: '#ffffff', paddingTop: '12px', paddingBottom: '12px', paddingRight: '24px', paddingLeft: '24px', borderRadius: '8px', fontWeight: '600', display: 'inline-block', textAlign: 'center'
                }
            };

        case 'container':
            return {
                ...baseBlock,
                children: [],
                styles: {
                    display: 'flex', flexDirection: 'column', padding: '20px', minHeight: '100px',
                    borderWidth: '1px', borderStyle: 'dashed', borderColor: '#cbd5e1', borderRadius: '8px',
                    gap: '10px'
                }
            };

        case 'grid':
            // 3x3 Grid (Legacy)
            const createCell = () => ({
                id: generateId(),
                type: 'container',
                children: [],
                styles: {
                    display: 'flex', flexDirection: 'column',
                    flex: '1', minHeight: '100px',
                    borderWidth: '1px', borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: '8px',
                    paddingTop: '16px', paddingBottom: '16px', paddingLeft: '16px', paddingRight: '16px'
                }
            });

            const createRow = () => ({
                id: generateId(),
                type: 'container',
                children: [createCell(), createCell(), createCell()],
                styles: {
                    display: 'flex', flexDirection: 'row', gap: '16px', width: '100%',
                    marginBottom: '16px'
                }
            });

            return {
                ...baseBlock,
                type: 'container', // Actually a container of rows
                children: [createRow(), createRow(), createRow()],
                styles: {
                    display: 'flex', flexDirection: 'column', width: '100%',
                    padding: '0px'
                }
            };

        case 'grid-2col':
            const create2Cell = () => ({
                id: generateId(),
                type: 'container',
                children: [],
                styles: {
                    display: 'flex', flexDirection: 'column',
                    flex: '1', // Grow to fill space
                    minWidth: '0', // Prevent overflow
                    height: '150px', // Explicit 150px height
                    borderWidth: '1px', borderColor: '#cbd5e1', borderStyle: 'dashed', borderRadius: '8px',
                    padding: '16px'
                }
            });

            return {
                ...baseBlock,
                type: 'container',
                children: [create2Cell(), create2Cell()],
                styles: {
                    display: 'flex', flexDirection: 'row', gap: '16px', width: '100%',
                    padding: '0px'
                }
            };

        case 'menu-widget':
            return {
                ...baseBlock,
                type: 'menu-widget',
                styles: {
                    color: '#334155',
                    fontSize: '16px',
                    fontWeight: '500',
                    gap: '24px',
                    flexDirection: 'row',
                    mobile: { flexDirection: 'column', gap: '16px' }
                }
            };

        case 'form-widget':
            return {
                ...baseBlock,
                type: 'form-widget',
                content: { formId: null },
                styles: {
                    inputBgColor: '#ffffff', inputTextColor: '#334155', inputBorderColor: '#cbd5e1', inputRadius: '8px', inputPaddingY: '10px', inputPaddingX: '14px',
                    labelColor: '#1e293b', labelMarginBottom: '6px',
                    buttonBgColor: '#2563eb', buttonTextColor: '#ffffff', buttonRadius: '8px', buttonPaddingY: '12px', buttonWidth: '100%'
                }
            };

        case 'post-grid':
            return {
                ...baseBlock,
                type: 'post-grid',
                content: { limit: 3, columns: 3 },
                styles: { gap: '24px' }
            };

        case 'product-grid':
            return {
                ...baseBlock,
                type: 'product-grid',
                content: { limit: 4, columns: 4, showPrice: true, buttonText: 'Comprar' },
                styles: { gap: '16px' }
            };

        case 'customer-auth':
            return {
                ...baseBlock,
                type: 'customer-auth',
                content: { buttonText: 'Minha Conta', buttonStyle: 'primary' },
                styles: {}
            };

        default:
            return baseBlock;
    }
};
