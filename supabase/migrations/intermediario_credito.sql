-- Tabela para dados do módulo Intermediário de Créditos
-- Armazena as informações regulatórias por utilizador (não por projeto)

CREATE TABLE IF NOT EXISTS public.intermediario_credito_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    numero_registo TEXT,
    categoria_atividade TEXT CHECK (categoria_atividade IN ('Vinculado', 'Não vinculado')),
    mutuantes_vinculacao TEXT[] DEFAULT '{}',
    regime_exclusividade TEXT CHECK (regime_exclusividade IN ('Sim', 'Não')),
    contratos_abrangidos TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);

ALTER TABLE public.intermediario_credito_data ENABLE ROW LEVEL SECURITY;

-- Cada utilizador pode ler e gerir apenas os seus próprios dados
CREATE POLICY "Users can manage their own intermediario data"
ON public.intermediario_credito_data
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.update_intermediario_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER intermediario_updated_at
BEFORE UPDATE ON public.intermediario_credito_data
FOR EACH ROW EXECUTE FUNCTION public.update_intermediario_updated_at();
