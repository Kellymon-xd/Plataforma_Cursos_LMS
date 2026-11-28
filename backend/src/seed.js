/* Datos de demostración: se cargan una sola vez, sin credenciales en el repositorio. */
const bcrypt = require('bcryptjs');
const { pool, readSecret } = require('./db');

const courses = [
  {
    title: 'Fundamentos de Redes', slug: 'fundamentos-de-redes', category: 'Tecnología', level: 'Principiante',
    description: 'Conoce TCP/IP, modelos de red, direccionamiento IPv4 y cómo viajan los datos.',
    hours: 24, color: '#6753db', emoji: '🌐', teacher: 'docente@lms.local',
    lessons: ['Introducción al modelo OSI', 'TCP/IP y protocolos', 'Direcciones IPv4 y subneteo', 'VLSM en la práctica', 'Redes Docker y seguridad']
  },
  {
    title: 'Desarrollo Web Moderno', slug: 'desarrollo-web-moderno', category: 'Desarrollo', level: 'Intermedio',
    description: 'Construye experiencias web con HTML, CSS, JavaScript y buenas prácticas.',
    hours: 36, color: '#ec9166', emoji: '💻', teacher: 'docente@lms.local',
    lessons: ['HTML semántico', 'CSS y diseño responsive', 'JavaScript esencial', 'Introducción a React', 'Proyecto práctico']
  },
  {
    title: 'Bases de Datos SQL', slug: 'bases-de-datos-sql', category: 'Tecnología', level: 'Principiante',
    description: 'Modela información, crea relaciones y consulta PostgreSQL con SQL.',
    hours: 30, color: '#3eaa9c', emoji: '🗃️', teacher: 'docente2@lms.local',
    lessons: ['Modelo entidad-relación', 'Tablas y claves', 'SELECT y filtros', 'JOIN y agregaciones', 'Transacciones y seguridad']
  },
  {
    title: 'Diseño UX/UI', slug: 'diseno-ux-ui', category: 'Diseño', level: 'Principiante',
    description: 'Aprende a diseñar interfaces intuitivas con prototipos y diseño centrado en usuarios.',
    hours: 20, color: '#d77e9e', emoji: '🎨', teacher: 'docente2@lms.local',
    lessons: ['Investigación de usuarios', 'Arquitectura de información', 'Wireframes', 'Prototipos', 'Pruebas de usabilidad']
  },
  {
    title: 'Seguridad Informática', slug: 'seguridad-informatica', category: 'Tecnología', level: 'Intermedio',
    description: 'Protege sistemas utilizando control de acceso, redes segmentadas y monitoreo.',
    hours: 28, color: '#5390d8', emoji: '🔐', teacher: 'docente@lms.local',
    lessons: ['Principios de seguridad', 'Autenticación y autorización', 'SSH y llaves', 'Segmentación de redes', 'Análisis de tráfico']
  },
  {
    title: 'Gestión de Proyectos Ágiles', slug: 'gestion-proyectos-agiles', category: 'Negocios', level: 'Principiante',
    description: 'Organiza equipos, planifica entregas y comprende Scrum y Kanban.',
    hours: 18, color: '#d5a145', emoji: '📋', teacher: 'docente2@lms.local',
    lessons: ['Introducción a Agile', 'Roles de Scrum', 'Sprints y backlog', 'Tableros Kanban', 'Retrospectivas']
  }
];

(async () => {
  const password = readSecret('DEMO_PASSWORD');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(841001)');
    const { rows: existing } = await client.query('SELECT id FROM users WHERE email=$1', ['admin@lms.local']);
    if (existing.length) {
      await client.query('COMMIT');
      console.log('Datos de demostración ya cargados');
      return;
    }
    const hashed = await bcrypt.hash(password, 12);
    const demo = [
      ['Administración LMS', 'admin@lms.local', 'admin'],
      ['Andrea Torres', 'docente@lms.local', 'docente'],
      ['Mario Vega', 'docente2@lms.local', 'docente'],
      ['Valeria Gómez', 'estudiante@lms.local', 'estudiante'],
      ['Daniel Castillo', 'estudiante2@lms.local', 'estudiante']
    ];
    const users = {};
    for (const [name,email,role] of demo) {
      const { rows } = await client.query(
        'INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id',
        [name,email,hashed,role]
      );
      users[email] = rows[0].id;
    }
    for (const [index,c] of courses.entries()) {
      const { rows } = await client.query(
        `INSERT INTO courses (title,slug,description,category,level,duration_hours,capacity,teacher_id,color,emoji)
         VALUES ($1,$2,$3,$4,$5,$6,40,$7,$8,$9) RETURNING id`,
        [c.title,c.slug,c.description,c.category,c.level,c.hours,users[c.teacher],c.color,c.emoji]
      );
      const courseId = rows[0].id;
      const lessonIds = [];
      for (const [p,title] of c.lessons.entries()) {
        const { rows: lesson } = await client.query(
          `INSERT INTO lessons (course_id,title,description,position,duration_minutes)
           VALUES ($1,$2,$3,$4,$5) RETURNING id`,
          [courseId,title,`Contenido del módulo ${p+1}: ${title}.`,p+1,25+p*5]
        );
        lessonIds.push(lesson[0].id);
      }
      if ([0,1,2].includes(index)) {
        const { rows: enrolled } = await client.query(
          'INSERT INTO enrollments (course_id,user_id) VALUES ($1,$2) RETURNING id',
          [courseId,users['estudiante@lms.local']]
        );
        const done = index === 0 ? 3 : index === 1 ? 2 : 1;
        for (const lessonId of lessonIds.slice(0,done)) {
          await client.query('INSERT INTO lesson_progress (lesson_id,user_id) VALUES ($1,$2)',
            [lessonId,users['estudiante@lms.local']]);
        }
        await client.query('INSERT INTO grades(enrollment_id,title,score,max_score) VALUES ($1,$2,$3,100)',
          [enrolled[0].id,'Evaluación parcial',index===0 ? 92 : index===1 ? 87 : 95]);
      }
      if ([0,3].includes(index)) {
        await client.query('INSERT INTO enrollments(course_id,user_id) VALUES($1,$2)',
          [courseId,users['estudiante2@lms.local']]);
      }
    }
    await client.query('COMMIT');
    console.log('Datos iniciales del LMS creados: 5 usuarios, 6 cursos');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
})().catch(error => { console.error('Error al inicializar demo:', error.message); process.exit(1); });
