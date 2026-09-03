import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { loadMediaPreviews } from '../utils/mediaRefs';

export const useMediaPreviews = (projectId) => {
    const [, refresh] = useState(0);

    useEffect(() => {
        let active = true;
        loadMediaPreviews(api, projectId)
            .then(() => active && refresh(value => value + 1))
            .catch(error => console.error('Erro ao carregar previews de media:', error));
        return () => { active = false; };
    }, [projectId]);
};
