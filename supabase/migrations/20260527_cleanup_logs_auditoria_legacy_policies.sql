-- Cleanup duplicate legacy policies on logs_auditoria
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON logs_auditoria;
DROP POLICY IF EXISTS "Allow read for authenticated users" ON logs_auditoria;
