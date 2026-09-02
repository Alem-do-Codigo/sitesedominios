-- Allow admins to create a project on behalf of another user
-- (needed so the admin panel can pre-configure a domain when creating/editing a user)
CREATE POLICY "Admins can insert any project"
ON projects FOR INSERT
WITH CHECK (
  auth.uid() IN (SELECT id FROM profiles WHERE role = 'admin')
);
