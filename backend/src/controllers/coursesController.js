const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const {asyncRoute,bad,validId,userView} = require('../utils/http');
const {jwtSecret,cookieName,cookieOptions} = require('../config/security');
const {getCourses,canManage} = require('../models/courseModel');

const list = asyncRoute(async (req,res)=>{
  const courses=await getCourses(req.user);
  res.json({courses});
});

const detail = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)) return bad(res,'Curso no válido.');
  const courses=await getCourses(req.user);
  const course=courses.find(c=>String(c.id)===String(req.params.id));
  if(!course) return bad(res,'Curso no encontrado.',404);
  const {rows:lessons}=await pool.query(`
    SELECT l.id,l.title,l.description,l.duration_minutes,l.position,
      EXISTS(SELECT 1 FROM lesson_progress p WHERE p.lesson_id=l.id AND p.user_id=$2) AS completed
    FROM lessons l WHERE l.course_id=$1 ORDER BY l.position`,[req.params.id,req.user.id]);
  let grades=[];
  if(req.user.role==='estudiante' && course.enrolled) {
    const r=await pool.query(`SELECT g.title,g.score,g.max_score,g.updated_at
      FROM grades g JOIN enrollments e ON e.id=g.enrollment_id
      WHERE e.course_id=$1 AND e.user_id=$2 ORDER BY g.updated_at DESC`,[req.params.id,req.user.id]);
    grades=r.rows;
  }
  res.json({course,lessons,grades});
});

const enroll = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)) return bad(res,'Curso no válido.');
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const {rows}=await client.query('SELECT id,capacity,status FROM courses WHERE id=$1 FOR UPDATE',[req.params.id]);
    if(!rows.length || rows[0].status!=='activo') {await client.query('ROLLBACK');return bad(res,'Curso no disponible.',404);}
    const {rows:already}=await client.query('SELECT id FROM enrollments WHERE course_id=$1 AND user_id=$2',[req.params.id,req.user.id]);
    if(already.length) {await client.query('ROLLBACK');return bad(res,'Ya estás matriculado en este curso.',409);}
    const {rows:count}=await client.query('SELECT COUNT(*)::int AS total FROM enrollments WHERE course_id=$1',[req.params.id]);
    if(count[0].total>=rows[0].capacity) {await client.query('ROLLBACK');return bad(res,'Este curso no tiene cupos disponibles.',409);}
    await client.query('INSERT INTO enrollments(course_id,user_id) VALUES($1,$2)',[req.params.id,req.user.id]);
    await client.query('COMMIT');
    res.status(201).json({message:'¡Matrícula realizada correctamente!'});
  }catch(err){await client.query('ROLLBACK');throw err;}finally{client.release();}
});

const completeLesson = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)) return bad(res,'Lección no válida.');
  const {rows}=await pool.query(`SELECT l.id FROM lessons l
    JOIN enrollments e ON e.course_id=l.course_id AND e.user_id=$2 WHERE l.id=$1`,[req.params.id,req.user.id]);
  if(!rows.length) return bad(res,'Debes estar matriculado para marcar lecciones.',403);
  await pool.query(`INSERT INTO lesson_progress(lesson_id,user_id) VALUES($1,$2)
    ON CONFLICT (lesson_id,user_id) DO NOTHING`,[req.params.id,req.user.id]);
  res.json({message:'Lección completada. ¡Buen trabajo!'});
});

const grades = asyncRoute(async(req,res)=>{
  const {rows}=await pool.query(`SELECT g.id,g.title,g.score,g.max_score,g.updated_at,c.title AS course_title,
    c.color,c.emoji,c.id AS course_id FROM grades g
    JOIN enrollments e ON e.id=g.enrollment_id JOIN courses c ON c.id=e.course_id
    WHERE e.user_id=$1 ORDER BY g.updated_at DESC`,[req.user.id]);
  res.json({grades:rows});
});
module.exports={ list, detail, enroll, completeLesson, grades };
