-- Garante que administradores possam editar todos os perfis, 
-- incluindo mudar o status de pagamento (plan_status) e a função (role) de outros usuários.

-- Deleta a política antiga se existir
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- Cria a política de atualização
CREATE POLICY "Admins can update all profiles"
ON profiles FOR UPDATE
USING ( public.is_admin() OR auth.uid() = id );
