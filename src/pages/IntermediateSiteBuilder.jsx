import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Pencil, Save, X, ChevronRight, Check, Star, Menu, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

const IntermediateSiteBuilder = () => {
    const { projectId } = useParams();
    const [loading, setLoading] = useState(true);
    const [posts, setPosts] = useState([]);

    // Default stats if none exist
    const defaultContent = {
        hero: {
            title: "Soluções de Crédito Adaptadas ao seu Perfil Financeiro.",
            subtitle: "Analisamos as propostas de diversos parceiros bancários para encontrar uma solução ajustada às suas necessidades. Serviço de consultoria e acompanhamento personalizado.",
            cta: "Solicitar Análise Gratuita",
            secondaryCta: "Ver Serviços"
        },
        features: [
            { id: 1, title: "Profissionais na Gestão de Expectativas", description: "O nosso papel é simplificar o processo de procura de financiamento, apresentando-lhe as opções de mercado que melhor se adequam à sua capacidade financeira." },
            { id: 2, title: "Equipa Especialista", description: "Contamos com profissionais certificados e dedicados a encontrar a melhor solução para os seus objetivos financeiros." },
            { id: 3, title: "Diversidade de Ofertas", description: "Analisamos o mercado junto dos principais parceiros bancários para lhe apresentar as propostas mais competitivas." },
            { id: 4, title: "Processo Simples e Rápido", description: "Tratamos de toda a burocracia e análise documental por si. Simplificamos o acesso ao crédito." },
            { id: 5, title: "Transparência e Rigor", description: "Garantindo as melhores condições de mercado, com clareza total e sem asteriscos." },
            { id: 6, title: "Isenção de Custos", description: "Nos créditos à habitação, não cobramos qualquer valor pelo serviço de intermediação." }
        ],
        services: [
            { id: 1, title: "Crédito Habitação", description: "Apoio na contratação de crédito para aquisição ou transferência." },
            { id: 2, title: "Crédito Consolidado", description: "Análise da viabilidade para junção de vários créditos." },
            { id: 3, title: "Crédito Pessoal", description: "Encaminhamento de pedidos de financiamento para projetos específicos." },
            { id: 4, title: "Crédito Automóvel", description: "Soluções de financiamento para a compra de viaturas novas ou usadas." }
        ],
        process: [
            { id: 1, title: "Recolha", description: "Submissão dos dados e documentação necessária." },
            { id: 2, title: "Comparação", description: "Apresentamos as simulações obtidas junto dos parceiros." },
            { id: 3, title: "Formalização", description: "Acompanhamos o processo até à assinatura do contrato." }
        ],
        testimonials: [
            { id: 1, name: "Maria Silva", text: "O acompanhamento da Gurus do Crédito foi essencial para entendermos todas as taxas." },
            { id: 2, name: "João Santos", text: "Explicaram-nos tudo de forma clara e célere. Sentimo-nos seguros." }
        ]
    };

    const [content, setContent] = useState(defaultContent);

    // Fetch Project Data and Posts
    useEffect(() => {
        if (projectId) {
            fetchProjectData();
            fetchPosts();
        }
    }, [projectId]);

    const fetchProjectData = async () => {
        try {
            const { data, error } = await api
                .from('projects')
                .select('content')
                .eq('id', projectId)
                .single();

            if (error) throw error;

            if (data.content && Object.keys(data.content).length > 0) {
                // Merge with default to ensure all keys exist if schema changes
                setContent({ ...defaultContent, ...data.content });
            }
        } catch (error) {
            console.error('Error loading project:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPosts = async () => {
        try {
            const { data, error } = await api
                .from('posts')
                .select('*')
                .eq('project_id', projectId)
                .eq('status', 'published')
                .order('created_at', { ascending: false })
                .limit(3);

            if (error) throw error;
            setPosts(data || []);
        } catch (error) {
            console.error('Error loading posts:', error);
        }
    };

    const saveContent = async (newContent) => {
        try {
            await api
                .from('projects')
                .update({ content: newContent })
                .eq('id', projectId);
        } catch (error) {
            console.error('Error saving content:', error);
        }
    };

    const [editing, setEditing] = useState(null); // { section, field, index (optional) }
    const [tempValue, setTempValue] = useState("");

    const startEditing = (section, field, value, index = null) => {
        setEditing({ section, field, index });
        setTempValue(value);
    };

    const saveEdit = () => {
        if (!editing) return;
        const { section, field, index } = editing;

        const newContent = { ...content };
        if (index !== null) {
            newContent[section][index][field] = tempValue;
        } else {
            newContent[section][field] = tempValue;
        }

        setContent(newContent);
        saveContent(newContent); // Persist to DB
        setEditing(null);
    };

    const cancelEdit = () => {
        setEditing(null);
        setTempValue("");
    };

    // Generic Editable Component
    const Editable = ({ text, section, field, index = null, className = "", tag: Tag = "div" }) => {
        const isEditingThis = editing?.section === section && editing?.field === field && editing?.index === index;

        if (isEditingThis) {
            return (
                <div className="flex items-center gap-2 animate-in fade-in duration-200">
                    <input
                        autoFocus
                        type="text"
                        value={tempValue}
                        onChange={(e) => setTempValue(e.target.value)}
                        className="border-2 border-blue-500 rounded-lg px-2 py-1 text-slate-800 w-full min-w-[200px]"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit();
                            if (e.key === 'Escape') cancelEdit();
                        }}
                    />
                    <button onClick={saveEdit} className="bg-green-500 p-1 rounded-lg text-white hover:bg-green-600"><Check size={16} /></button>
                    <button onClick={cancelEdit} className="bg-red-500 p-1 rounded-lg text-white hover:bg-red-600"><X size={16} /></button>
                </div>
            );
        }

        return (
            <div className="group relative w-fit max-w-full">
                <Tag className={className}>{text}</Tag>
                <button
                    onClick={() => startEditing(section, field, text, index)}
                    className="absolute -right-8 top-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-blue-500 hover:text-blue-700 bg-white/80 rounded-full shadow-sm"
                    title="Editar texto"
                >
                    <Pencil size={14} />
                </button>
            </div>
        );
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;

    return (
        <div className="flex min-h-screen bg-slate-50">
            {/* Main Preview Area */}
            <div className="flex-1 bg-white shadow-2xl m-4 rounded-lg overflow-hidden border border-slate-200 flex flex-col relative">

                {/* Simulated URL Bar */}
                <div className="bg-slate-100 border-b p-3 flex items-center justify-between gap-4">
                    <div className="flex gap-2">
                        <div className="flex gap-2 items-center">
                            <div className="w-3 h-3 rounded-full bg-red-400"></div>
                            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                            <div className="w-3 h-3 rounded-full bg-green-400"></div>
                        </div>
                    </div>

                    <div className="flex-1 bg-white px-4 py-1.5 rounded-lg text-sm text-slate-500 flex items-center justify-between shadow-sm max-w-xl mx-auto">
                        <span>gurusdocredito.pt</span>
                        <Star size={14} className="text-slate-300" />
                    </div>

                    <div className="flex items-center gap-2">
                        <Link to={`/project/${projectId}`} className="text-sm text-slate-500 hover:text-blue-600 font-medium">
                            Voltar ao Painel
                        </Link>
                    </div>
                </div>

                {/* Site Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">

                    {/* Header */}
                    <header className="bg-white sticky top-0 z-50 border-b border-gray-100/50 backdrop-blur-md bg-white/90">
                        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
                            <div className="font-bold text-2xl tracking-tighter text-blue-900 flex items-center gap-2">
                                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">G</div>
                                Gurus
                            </div>
                            <nav className="hidden md:flex gap-8 text-sm font-medium text-slate-600">
                                <a href="#solucoes" className="hover:text-blue-600 transition-colors">Soluções</a>
                                <a href="#servicos" className="hover:text-blue-600 transition-colors">Serviços</a>
                                <a href="#processo" className="hover:text-blue-600 transition-colors">Processo</a>
                            </nav>
                            <button className="md:hidden text-slate-800"><Menu /></button>
                            <button className="hidden md:block bg-blue-600 text-white px-5 py-2.5 rounded-full font-medium hover:bg-blue-700 transition-all hover:shadow-lg hover:shadow-blue-200 text-sm">
                                Fale Connosco
                            </button>
                        </div>
                    </header>

                    {/* Hero Section */}
                    <section className="relative pt-20 pb-32 overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 -z-10" />
                        <div className="absolute top-0 right-0 w-1/3 h-full bg-blue-100/30 blur-3xl rounded-bl-[100px]" />

                        <div className="container mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
                            <div className="space-y-8 animate-in slide-in-from-left duration-700">
                                <span className="inline-block px-4 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold tracking-wide">
                                    Blokix
                                </span>
                                <div className="space-y-4">
                                    <Editable
                                        tag="h1"
                                        text={content.hero.title}
                                        section="hero"
                                        field="title"
                                        className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight tracking-tight"
                                    />
                                    <Editable
                                        tag="p"
                                        text={content.hero.subtitle}
                                        section="hero"
                                        field="subtitle"
                                        className="text-lg md:text-xl text-slate-600 leading-relaxed max-w-lg"
                                    />
                                </div>
                                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                    <button className="bg-blue-600 text-white px-8 py-4 rounded-full font-bold hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-500/30 flex items-center justify-center gap-2 group">
                                        <Editable tag="span" text={content.hero.cta} section="hero" field="cta" />
                                        <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                                    </button>
                                    <button className="bg-white text-slate-700 border border-slate-200 px-8 py-4 rounded-full font-bold hover:bg-slate-50 transition-all hover:border-slate-300">
                                        <Editable tag="span" text={content.hero.secondaryCta} section="hero" field="secondaryCta" />
                                    </button>
                                </div>
                            </div>
                            <div className="relative animate-in slide-in-from-right duration-700 delay-200">
                                <div className="aspect-square rounded-full bg-gradient-to-tr from-blue-200 to-indigo-200 opacity-20 absolute -top-10 -right-10 w-full" />
                                <img
                                    src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80"
                                    alt="Consultoria Financeira"
                                    className="rounded-lg shadow-2xl relative z-10 w-full object-cover aspect-[4/3]"
                                />
                                <div className="absolute -bottom-10 -left-10 w-64 bg-white p-6 rounded-lg shadow-xl z-20 border border-slate-100 hidden md:block">
                                    <div className="flex items-center gap-4 mb-3">
                                        <div className="bg-green-100 p-2 rounded-full">
                                            <Check className="text-green-600 w-6 h-6" />
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-800">Aprovado</div>
                                            <div className="text-xs text-slate-500">Crédito Habitação</div>
                                        </div>
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-green-500 w-full animate-[shimmer_2s_infinite]"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Grid */}
                    <section id="solucoes" className="py-24 bg-white">
                        <div className="container mx-auto px-6">
                            <div className="text-center max-w-3xl mx-auto mb-16">
                                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Porquê escolher os Gurus?</h2>
                                <p className="text-slate-600 text-lg">Transparência, rapidez e as melhores condições do mercado.</p>
                            </div>

                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                                {content.features.map((feature, index) => (
                                    <div key={feature.id} className="p-8 rounded-lg bg-slate-50 border border-slate-100 hover:shadow-xl transition-all hover:-translate-y-1 duration-300 group">
                                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 mb-6 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                            <Star size={24} />
                                        </div>
                                        <Editable
                                            tag="h3"
                                            text={feature.title}
                                            section="features"
                                            field="title"
                                            index={index}
                                            className="text-xl font-bold text-slate-800 mb-3"
                                        />
                                        <Editable
                                            tag="p"
                                            text={feature.description}
                                            section="features"
                                            field="description"
                                            index={index}
                                            className="text-slate-600 leading-relaxed"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Services Section */}
                    <section id="servicos" className="py-24 bg-slate-900 text-white relative overflow-hidden">
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                        <div className="container mx-auto px-6 relative z-10">
                            <div className="mb-16">
                                <span className="text-blue-400 font-bold tracking-wider uppercase text-sm">Nossos Serviços</span>
                                <h2 className="text-3xl md:text-4xl font-bold mt-2">Soluções Financeiras Completas</h2>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                {content.services.map((service, index) => (
                                    <div key={service.id} className="bg-slate-800/50 backdrop-blur border border-slate-700 p-8 rounded-lg hover:bg-slate-800 transition-colors">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <Editable
                                                    tag="h3"
                                                    text={service.title}
                                                    section="services"
                                                    field="title"
                                                    index={index}
                                                    className="text-xl font-bold text-white mb-2"
                                                />
                                                <Editable
                                                    tag="p"
                                                    text={service.description}
                                                    section="services"
                                                    field="description"
                                                    index={index}
                                                    className="text-slate-400"
                                                />
                                            </div>
                                            <div className="bg-slate-700 w-10 h-10 rounded-full flex items-center justify-center">
                                                <ChevronRight className="text-slate-300" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Process Section */}
                    <section id="processo" className="py-24 bg-gradient-to-b from-blue-50 to-white">
                        <div className="container mx-auto px-6">
                            <div className="text-center mb-16">
                                <h2 className="text-3xl md:text-4xl font-bold text-slate-900">Como funciona?</h2>
                            </div>

                            <div className="grid md:grid-cols-3 gap-12 relative">
                                {content.process.map((step, index) => (
                                    <div key={step.id} className="text-center relative">
                                        <div className="w-20 h-20 bg-white rounded-full shadow-xl flex items-center justify-center text-2xl font-bold text-blue-600 mx-auto mb-6 relative z-10 border-4 border-blue-50">
                                            {index + 1}
                                        </div>
                                        {index < content.process.length - 1 && (
                                            <div className="hidden md:block absolute top-10 left-1/2 w-full h-0.5 bg-blue-200 -z-0"></div>
                                        )}
                                        <Editable
                                            tag="h3"
                                            text={step.title}
                                            section="process"
                                            field="title"
                                            index={index}
                                            className="text-xl font-bold text-slate-800 mb-3"
                                        />
                                        <Editable
                                            tag="p"
                                            text={step.description}
                                            section="process"
                                            field="description"
                                            index={index}
                                            className="text-slate-600"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Blog Section (NEW) */}
                    {posts.length > 0 && (
                        <section className="py-24 bg-white border-t border-slate-100">
                            <div className="container mx-auto px-6">
                                <div className="text-center mb-16">
                                    <h2 className="text-3xl font-bold text-slate-900 mb-4">Últimas Notícias</h2>
                                    <p className="text-slate-600">Acompanhe as novidades e artigos do nosso blog.</p>
                                </div>

                                <div className="grid md:grid-cols-3 gap-8">
                                    {posts.map(post => (
                                        <div key={post.id} className="group cursor-pointer">
                                            <div className="aspect-video bg-slate-100 rounded-lg mb-4 overflow-hidden relative">
                                                {post.featured_image ? (
                                                    <img src={post.featured_image} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                        <Star size={48} />
                                                    </div>
                                                )}
                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                                            </div>
                                            <div className="text-sm text-blue-600 font-medium mb-2">
                                                {new Date(post.published_at || post.created_at).toLocaleDateString()}
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                                                {post.title}
                                            </h3>
                                            <p className="text-slate-500 line-clamp-2">
                                                {post.excerpt || "Leia mais sobre este assunto em nosso blog."}
                                            </p>
                                            <div className="mt-4 flex items-center gap-2 text-blue-600 font-medium text-sm group-hover:gap-3 transition-all">
                                                Ler Artigo <ArrowRight size={16} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* CTA Footer */}
                    <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
                        <div className="container mx-auto px-6 grid md:grid-cols-4 gap-8">
                            <div className="col-span-2">
                                <div className="text-white font-bold text-2xl mb-4 flex items-center gap-2">
                                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">G</div>
                                    Gurus
                                </div>
                                <p className="max-w-xs">Ajudamos você a encontrar o melhor crédito com a menor taxa. Simples, rápido e transparente.</p>
                            </div>
                            <div>
                                <h4 className="text-white font-bold mb-4">Links</h4>
                                <ul className="space-y-2">
                                    <li><a href="#" className="hover:text-white transition-colors">Sobre</a></li>
                                    <li><a href="#" className="hover:text-white transition-colors">Serviços</a></li>
                                    <li><a href="#" className="hover:text-white transition-colors">Contactos</a></li>
                                </ul>
                            </div>
                            <div>
                                <h4 className="text-white font-bold mb-4">Legal</h4>
                                <ul className="space-y-2">
                                    <li><a href="#" className="hover:text-white transition-colors">Termos</a></li>
                                    <li><a href="#" className="hover:text-white transition-colors">Privacidade</a></li>
                                    <li><a href="#" className="hover:text-white transition-colors">Livro de Reclamações</a></li>
                                </ul>
                            </div>
                        </div>
                        <div className="container mx-auto px-6 mt-12 pt-8 border-t border-slate-800 text-center text-sm">
                            © {new Date().getFullYear()} Gurus do Crédito. Todos os direitos reservados.
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    );
};

export default IntermediateSiteBuilder;
