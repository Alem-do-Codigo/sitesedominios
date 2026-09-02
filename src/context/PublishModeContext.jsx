import { createContext, useContext } from 'react';

export const PublishModeContext = createContext(false);

export const usePublishMode = () => useContext(PublishModeContext);
