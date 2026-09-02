import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { normalizeImageUrl } from '../../utils/urlUtils';
import { Edit, Trash2, Image as ImageIcon, MoreVertical, Archive, Copy } from 'lucide-react';
import ConfirmationModal from '../ConfirmationModal';

const ProductList = ({ projectId, onEdit }) => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => {
        fetchProducts();
    }, [projectId]);

    const fetchProducts = async () => {
        try {
            const { data, error } = await api
                .from('products')
                .select('*')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setProducts(data || []);
        } catch (error) {
            console.error('Error fetching products:', error);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;

        try {
            const { error } = await api
                .from('products')
                .delete()
                .eq('id', itemToDelete.id);

            if (error) throw error;
            setProducts(products.filter(p => p.id !== itemToDelete.id));
        } catch (error) {
            console.error('Error deleting product:', error);
            alert('Erro ao excluir produto.');
        } finally {
            setItemToDelete(null);
        }
    };

    // Helper to format currency
    const formatMoney = (val) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Carregando produtos...</div>;

    if (products.length === 0) {
        return (
            <div className="text-center p-12 bg-white rounded-[5px] border border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ImageIcon className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-800 mb-2">Nenhum produto encontrado</h3>
                <p className="text-slate-500">Comece adicionando seu primeiro produto à loja.</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-sm">
                <thead>
                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                        <th className="px-6 py-4 font-medium">Produto</th>
                        <th className="px-6 py-4 font-medium">Status</th>
                        <th className="px-6 py-4 font-medium">Preço</th>
                        <th className="px-6 py-4 font-medium text-right">Ações</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                        <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-100 rounded-[5px] border border-slate-200 overflow-hidden flex-shrink-0">
                                        {(() => {
                                            const images = Array.isArray(product.images) ? product.images : (typeof product.images === 'string' ? JSON.parse(product.images) : []);
                                            const firstImage = images?.[0];
                                            return firstImage ? (
                                                <img src={normalizeImageUrl(firstImage)} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <ImageIcon className="w-4 h-4 text-slate-400" />
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    <span className="font-medium text-slate-700">{product.title}</span>
                                </div>
                            </td>
                            <td className="px-6 py-4">
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${product.status === 'active' ? 'bg-green-100 text-green-700' :
                                    product.status === 'draft' ? 'bg-slate-100 text-slate-600' : 'bg-red-100 text-red-700'
                                    }`}>
                                    {product.status === 'active' ? 'Ativo' : product.status === 'draft' ? 'Rascunho' : 'Arquivado'}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-slate-600 font-medium">
                                {product.price_on_request ? (
                                    <span className="text-slate-400 italic">Oculto</span>
                                ) : (
                                    (product.price > 0) ? formatMoney(product.price) : <span className="text-slate-400 italic text-xs">Não Informado</span>
                                )}
                            </td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => onEdit(product)}
                                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors"
                                        title="Editar"
                                    >
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={async () => {
                                            if (!confirm('Deseja clonar este produto?')) return;
                                            try {
                                                const { id, created_at, ...rest } = product;
                                                const newProduct = { ...rest, title: `${product.title} (Cópia)`, status: 'draft' };
                                                const { data, error } = await api.from('products').insert(newProduct).select().single();
                                                if (error) throw error;
                                                setProducts([data, ...products]);
                                            } catch (err) {
                                                alert('Erro ao clonar: ' + err.message);
                                            }
                                        }}
                                        className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-[5px] transition-colors"
                                        title="Clonar"
                                    >
                                        <Copy className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => setItemToDelete(product)}
                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                                        title="Excluir"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <ConfirmationModal
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                onConfirm={confirmDelete}
                title="Excluir Produto"
                message={`Tem certeza que deseja excluir o produto "${itemToDelete?.title}"? Esta ação não pode ser desfeita.`}
                confirmText="Excluir"
                cancelText="Cancelar"
                type="danger"
            />
        </div>
    );
};

export default ProductList;
