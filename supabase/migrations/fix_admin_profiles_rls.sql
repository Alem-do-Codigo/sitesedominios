-- Correção da política de RLS para perfis
-- A política anterior "Admins can view all profiles" usava "USING (role = 'admin')"
-- O que significava "apenas mostrar os perfis onde a coluna role é igual a 'admin'".
-- Isso escondia todos os usuários comuns (clientes) do painel!

-- Primeiro, criar uma função segura para checar se o usuário atual é admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
DECLARE
  status boolean;
BEGIN
  SELECT (role = 'admin') INTO status FROM public.profiles WHERE id = auth.uid();
  RETURN coalesce(status, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Excluir a política bugada
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

-- Criar a nova política correta: "Se quem está pedindo for admin, mostra tudo"
CREATE POLICY "Admins can view all profiles"
ON profiles FOR SELECT
USING ( public.is_admin() OR auth.uid() = id );
