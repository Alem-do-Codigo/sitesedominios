-- Adiciona a coluna active_modules na tabela profiles para gerenciar módulos adicionais
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS active_modules TEXT DEFAULT '';

-- Atualiza a função handle_new_user para incluir active_modules do metadados de signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, company_name, email, avatar_url, access_level, plan_type, role, phone, active_modules)
  VALUES (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'company_name',
    new.email,
    new.raw_user_meta_data->>'avatar_url',
    COALESCE(new.raw_user_meta_data->>'access_level', 'client'),
    COALESCE(new.raw_user_meta_data->>'plan_type', 'individual'),
    COALESCE(new.raw_user_meta_data->>'role', 'user'),
    new.raw_user_meta_data->>'phone',
    COALESCE(new.raw_user_meta_data->>'active_modules', '')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
