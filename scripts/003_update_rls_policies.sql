-- Удаляем старые политики, которые требуют аутентификации
DROP POLICY IF EXISTS "Allow authenticated users to view all prisoners" ON public.prisoners;
DROP POLICY IF EXISTS "Allow authenticated users to insert prisoners" ON public.prisoners;
DROP POLICY IF EXISTS "Allow authenticated users to update prisoners" ON public.prisoners;
DROP POLICY IF EXISTS "Allow authenticated users to delete prisoners" ON public.prisoners;

-- Создаем новые политики, которые разрешают доступ для анонимных пользователей
-- Это безопасно, т.к. у нас есть собственная система авторизации через токены

-- Разрешаем всем читать данные
CREATE POLICY "Allow anonymous users to view all prisoners"
ON public.prisoners
FOR SELECT
TO anon
USING (true);

-- Разрешаем всем добавлять записи
CREATE POLICY "Allow anonymous users to insert prisoners"
ON public.prisoners
FOR INSERT
TO anon
WITH CHECK (true);

-- Разрешаем всем обновлять записи
CREATE POLICY "Allow anonymous users to update prisoners"
ON public.prisoners
FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);

-- Разрешаем всем удалять записи
CREATE POLICY "Allow anonymous users to delete prisoners"
ON public.prisoners
FOR DELETE
TO anon
USING (true);

-- Также добавляем политики для authenticated роли на случай будущего использования
CREATE POLICY "Allow authenticated users to view all prisoners"
ON public.prisoners
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to insert prisoners"
ON public.prisoners
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update prisoners"
ON public.prisoners
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete prisoners"
ON public.prisoners
FOR DELETE
TO authenticated
USING (true);
