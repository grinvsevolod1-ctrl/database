-- Добавление колонки "Профессиональный учет" в таблицу prisoners
ALTER TABLE prisoners
ADD COLUMN prof_uchet TEXT;

-- Комментарий к колонке
COMMENT ON COLUMN prisoners.prof_uchet IS 'Профессиональный учет осужденного';
