-- Add type column to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS type text DEFAULT 'landing_page';

-- Update existing rows if necessary (optional - ensures no nulls)
UPDATE projects SET type = 'landing_page' WHERE type IS NULL;

-- Remove constraint if it exists to avoid errors on cleanup
ALTER TABLE projects DROP CONSTRAINT IF EXISTS valid_project_type;

-- Add check constraint to ensure valid types
ALTER TABLE projects ADD CONSTRAINT valid_project_type CHECK (type IN ('landing_page', 'intermediate_site'));
