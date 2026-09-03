create extension if not exists supabase_vault with schema vault;

select cron.schedule(
  'publish-scheduled-every-minute',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/publish-scheduled',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'edge_cron_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
