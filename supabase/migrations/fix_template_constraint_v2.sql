
-- Fix for Template Creation Error
-- The error "new row for relation "templates" violates check constraint "templates_type_check"" occurs 
-- because the database still thinks 'type' can only be 'header', 'footer', or 'section'.
-- This script forces the update of that rule.

ALTER TABLE templates DROP CONSTRAINT IF EXISTS templates_type_check;

ALTER TABLE templates ADD CONSTRAINT templates_type_check 
  CHECK (type IN ('header', 'footer', 'section', 'single_post'));

-- Verify the change (optional, just for confirmation)
SELECT constraint_name, check_clause 
FROM information_schema.check_constraints 
WHERE constraint_name = 'templates_type_check';
