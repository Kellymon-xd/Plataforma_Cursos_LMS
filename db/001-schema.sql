-- Plataforma de Cursos LMS · PostgreSQL 16
CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(12) NOT NULL CHECK (role IN ('admin','docente','estudiante')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  slug VARCHAR(190) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  category VARCHAR(60) NOT NULL DEFAULT 'General',
  level VARCHAR(30) NOT NULL DEFAULT 'Principiante',
  duration_hours INT NOT NULL DEFAULT 12 CHECK (duration_hours > 0),
  capacity INT NOT NULL DEFAULT 40 CHECK (capacity > 0),
  teacher_id BIGINT NOT NULL REFERENCES users(id),
  color VARCHAR(20) NOT NULL DEFAULT '#4f46e5',
  emoji VARCHAR(8) NOT NULL DEFAULT '📚',
  status VARCHAR(12) NOT NULL DEFAULT 'activo' CHECK (status IN ('activo','borrador')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lessons (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  position INT NOT NULL CHECK (position > 0),
  duration_minutes INT NOT NULL DEFAULT 25 CHECK (duration_minutes > 0),
  UNIQUE (course_id, position)
);

CREATE TABLE IF NOT EXISTS enrollments (
  id BIGSERIAL PRIMARY KEY,
  course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, user_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  lesson_id BIGINT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (lesson_id, user_id)
);

CREATE TABLE IF NOT EXISTS grades (
  id BIGSERIAL PRIMARY KEY,
  enrollment_id BIGINT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  score NUMERIC(7,2) NOT NULL CHECK (score >= 0),
  max_score NUMERIC(7,2) NOT NULL CHECK (max_score > 0 AND score <= max_score),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (enrollment_id, title)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_courses_teacher ON courses(teacher_id);
CREATE INDEX IF NOT EXISTS idx_progress_user ON lesson_progress(user_id);
