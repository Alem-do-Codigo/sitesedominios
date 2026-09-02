-- Este script atualiza todos os perfis existentes para o "Plano Inicial"
-- Como o sistema foi simplificado para apenas um tipo de plano, 
-- isso garantirá que todos os utilizadores existentes
-- reflitam o novo modelo do negócio.

UPDATE public.profiles
SET plan_type = 'Plano Inicial';
