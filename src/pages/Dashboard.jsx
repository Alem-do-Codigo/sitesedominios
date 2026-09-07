import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import PanelLayout from '../components/PanelLayout';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const requestProjects = () => api
    .from('projects')
    .select('id,title,description,created_at')
    .order('created_at', { ascending: false });

export default function Dashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const applyProjects = useCallback(({ data, error: requestError }) => {
        if (requestError) setError(requestError.message || 'Não foi possível carregar os projetos.');
        else setProjects(data || []);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (user) requestProjects().then(applyProjects);
    }, [applyProjects, user]);

    const retry = () => {
        setLoading(true);
        setError('');
        requestProjects().then(applyProjects);
    };

    return (
        <PanelLayout>
            <div className="mx-auto max-w-6xl">
                <header className="panel-page-header">
                    <div>
                        <h1 className="panel-title">Os meus projetos</h1>
                        <p className="panel-subtitle mt-1">Selecione um projeto para gerir o respetivo conteúdo.</p>
                    </div>
                </header>

                {loading ? (
                    <div className="panel-card grid min-h-48 place-items-center" aria-label="A carregar projetos">
                        <LoadingSpinner />
                    </div>
                ) : error ? (
                    <div className="panel-card p-6" role="alert">
                        <h2 className="font-semibold text-slate-900 dark:text-white">Não foi possível carregar os projetos</h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{error}</p>
                        <button type="button" onClick={retry} className="panel-button panel-button-primary mt-4">Tentar novamente</button>
                    </div>
                ) : projects.length ? (
                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Projetos">
                        {projects.map(project => (
                            <button
                                key={project.id}
                                type="button"
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="panel-card group flex min-h-44 flex-col p-5 text-left transition-colors hover:border-[#1b98e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b98e0] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                            >
                                <FolderOpen aria-hidden="true" className="mb-5 h-5 w-5 text-[#1b98e0]" />
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{project.title}</h2>
                                <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{project.description || 'Sem descrição'}</p>
                                <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-[#1b98e0]">
                                    Abrir projeto
                                    <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                </span>
                            </button>
                        ))}
                    </section>
                ) : (
                    <div className="panel-card p-8 text-center">
                        <FolderOpen aria-hidden="true" className="mx-auto h-8 w-8 text-slate-400" />
                        <h2 className="mt-3 font-semibold text-slate-900 dark:text-white">Ainda não existem projetos associados</h2>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Quando tiver acesso a um projeto, este ficará disponível aqui.</p>
                    </div>
                )}
            </div>
        </PanelLayout>
    );
}
