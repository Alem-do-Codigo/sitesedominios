-- Preferência de idioma do painel/admin do Blokix (não afeta o site publicado dos clientes).
alter table profiles add column if not exists language_preference text default 'pt-BR';
