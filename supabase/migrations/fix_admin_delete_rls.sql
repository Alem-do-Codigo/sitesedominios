-- Permite que administradores excluam perfis de outros usuários
-- Sem esta política, o Supabase bloqueia qualquer DELETE na tabela profiles

CREATE POLICY "Admins can delete profiles"
ON profiles FOR DELETE
USING ( public.is_admin() AND auth.uid() != id );
