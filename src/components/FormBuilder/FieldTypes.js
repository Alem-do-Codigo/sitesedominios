import {
    Type,
    AlignLeft,
    Mail,
    CheckSquare,
    List,
    Calendar,
    UploadCloud,
    Circle,
    Hash,
    Phone
} from 'lucide-react';

export const FIELD_TYPES = [
    {
        type: 'text',
        label: 'Texto Curto',
        icon: Type,
        defaultProps: {
            label: 'Novo Campo de Texto',
            placeholder: 'Digite aqui...',
            required: false,
        }
    },
    {
        type: 'textarea',
        label: 'Texto Longo',
        icon: AlignLeft,
        defaultProps: {
            label: 'Descrição / Mensagem',
            placeholder: 'Digite sua mensagem...',
            required: false,
        }
    },
    {
        type: 'email',
        label: 'Email',
        icon: Mail,
        defaultProps: {
            label: 'Email',
            placeholder: 'exemplo@email.com',
            required: true,
        }
    },
    {
        type: 'number',
        label: 'Número',
        icon: Hash,
        defaultProps: {
            label: 'Número',
            placeholder: '0',
            required: false,
        }
    },
    {
        type: 'phone',
        label: 'Telefone',
        icon: Phone,
        defaultProps: {
            label: 'Telefone / WhatsApp',
            placeholder: '(00) 00000-0000',
            required: false,
            mask: '(99) 99999-9999'
        }
    },
    {
        type: 'select',
        label: 'Lista Suspensa',
        icon: List,
        defaultProps: {
            label: 'Selecione uma opção',
            required: false,
            options: [
                { label: 'Opção 1', value: 'opt1' },
                { label: 'Opção 2', value: 'opt2' },
                { label: 'Opção 3', value: 'opt3' }
            ]
        }
    },
    {
        type: 'radio',
        label: 'Múltipla Escolha',
        icon: Circle, // Represents Radio Button
        defaultProps: {
            label: 'Escolha uma opção',
            required: false,
            options: [
                { label: 'Sim', value: 'yes' },
                { label: 'Não', value: 'no' }
            ]
        }
    },
    {
        type: 'checkbox',
        label: 'Caixa de Seleção',
        icon: CheckSquare,
        defaultProps: {
            label: 'Opções',
            required: false,
            options: [
                { label: 'Item A', value: 'a' },
                { label: 'Item B', value: 'b' }
            ]
        }
    },
    {
        type: 'date',
        label: 'Data',
        icon: Calendar,
        defaultProps: {
            label: 'Selecione uma data',
            required: false,
        }
    },
    {
        type: 'file',
        label: 'Upload de Arquivo',
        icon: UploadCloud,
        defaultProps: {
            label: 'Anexar arquivo',
            required: false,
            accept: 'image/*,.pdf', // simple string for accept attribute
            maxSize: 5 // MB
        }
    }
];

export const getFieldConfig = (type) => FIELD_TYPES.find(f => f.type === type);
