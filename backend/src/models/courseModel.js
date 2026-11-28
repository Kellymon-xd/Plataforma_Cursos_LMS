const {pool}=require('../db');
async function getCourses(user) {
  const {rows}=await pool.query(`
    SELECT c.id,c.title,c.slug,c.description,c.category,c.level,c.duration_hours,
      c.capacity,c.color,c.emoji,c.status,c.teacher_id,u.name AS teacher_name,
      (SELECT COUNT(*)::int FROM lessons l WHERE l.course_id=c.id) AS lessons_count,
      (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id=c.id) AS students_count,
      EXISTS(SELECT 1 FROM enrollments e WHERE e.course_id=c.id AND e.user_id=$1) AS enrolled,
      (SELECT COUNT(*)::int FROM lesson_progress p JOIN lessons l ON l.id=p.lesson_id
       WHERE l.course_id=c.id AND p.user_id=$1) AS completed_lessons
    FROM courses c JOIN users u ON u.id=c.teacher_id
    WHERE c.status='activo' OR c.teacher_id=$1 OR $2='admin'
    ORDER BY c.id`,[user.id,user.role]);
  return rows.map(c=>({...c,progress:c.lessons_count ? Math.round(100*c.completed_lessons/c.lessons_count):0}));
}

async function canManage(user,courseId){
  const {rows}=await pool.query('SELECT teacher_id FROM courses WHERE id=$1',[courseId]);
  return rows.length && (user.role==='admin'||Number(rows[0].teacher_id)===user.id);
}
module.exports={getCourses,canManage};
