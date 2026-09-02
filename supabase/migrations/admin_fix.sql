-- Allow admins to view all projects (needed for the dashboard list)
CREATE POLICY "Admins can view all projects" 
ON projects FOR SELECT 
USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Allow admins to delete any project (needed for deleting users)
CREATE POLICY "Admins can delete any project" 
ON projects FOR DELETE 
USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Allow admins to update any project (needed for FTP config)
CREATE POLICY "Admins can update any project" 
ON projects FOR UPDATE 
USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);

-- Note: We are using a subquery to check the role because 'role' is on the profiles table, not auth.jwt() by default.
-- Ensure the profiles table has the 'role' column as added in the previous migration.
