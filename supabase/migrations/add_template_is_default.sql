-- Lets a project have multiple "single_post"/"single_product" templates and mark one
-- of each as the default actually used when publishing (see TemplateManager.jsx).
alter table templates add column if not exists is_default boolean default false;

-- Backfill: anyone who already has exactly one single_post/single_product template
-- needs it to keep being picked up automatically — mark the oldest template per
-- type/project as default so publishing keeps working exactly as before.
update templates t
set is_default = true
where t.type in ('single_post', 'single_product')
  and t.id = (
    select t2.id from templates t2
    where t2.type = t.type and t2.project_id = t.project_id
    order by t2.created_at asc
    limit 1
  );
