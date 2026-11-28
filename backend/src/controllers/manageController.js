const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const {asyncRoute,bad,validId,userView} = require('../utils/http');
const {jwtSecret,cookieName,cookieOptions} = require('../config/security');
const {getCourses,canManage} = require('../models/courseModel');

const list = asyncRoute(async(req,res)=>{
  const courses=await getCourses(req.user);
  res.json({courses:req.user.role==='admin'?courses:courses.filter(c=>Number(c.teacher_id)===req.user.id)});
});

const create = asyncRoute(async(req,res)=>{
  const {title,description,category,level,duration_hours,capacity,emoji}=req.body||{};
  const normalized=String(title||'').trim();
  if(normalized.length<5||normalized.length>160) return bad(res,'El título debe tener entre 5 y 160 caracteres.');
  if(String(description||'').length>2000) return bad(res,'La descripción es demasiado larga.');
  const hours=Number(duration_hours||12),cap=Number(capacity||40);
  if(!Number.isInteger(hours)||hours<1||hours>500||!Number.isInteger(cap)||cap<1||cap>1000) return bad(res,'Duración o cupos no válidos.');
  const allowed=['Tecnología','Desarrollo','Diseño','Negocios','General'];
  const selected=allowed.includes(category)?category:'General';
  const safeLevel=['Principiante','Intermedio','Avanzado'].includes(level)?level:'Principiante';
  const slug=normalized.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,115)+'-'+crypto.randomBytes(3).toString('hex');
  const {rows}=await pool.query(`INSERT INTO courses
    (title,slug,description,category,level,duration_hours,capacity,teacher_id,color,emoji)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
  [normalized,slug,String(description||'').trim(),selected,safeLevel,hours,cap,req.user.id,
    ({Tecnología:'#6753db',Desarrollo:'#ec9166',Diseño:'#d77e9e',Negocios:'#d5a145',General:'#3eaa9c'})[selected],
    /^.{1,4}$/u.test(String(emoji||''))?String(emoji):'📚']);
  res.status(201).json({id:rows[0].id,message:'Curso creado exitosamente.'});
});

const createLesson = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)||!(await canManage(req.user,req.params.id))) return bad(res,'No puedes modificar ese curso.',403);
  const title=String(req.body?.title||'').trim(),description=String(req.body?.description||'').trim();
  if(title.length<3||title.length>180||description.length>2000) return bad(res,'Título o descripción no válidos.');
  const minutes=Number(req.body?.duration_minutes||25);
  if(!Number.isInteger(minutes)||minutes<1||minutes>360) return bad(res,'Duración no válida.');
  const {rows}=await pool.query(`INSERT INTO lessons(course_id,title,description,position,duration_minutes)
    SELECT $1,$2,$3,COALESCE(MAX(position),0)+1,$4 FROM lessons WHERE course_id=$1 RETURNING id`,
    [req.params.id,title,description,minutes]);
  res.status(201).json({id:rows[0].id,message:'Lección agregada.'});
});

const students = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)||!(await canManage(req.user,req.params.id))) return bad(res,'No tienes acceso a ese curso.',403);
  const {rows}=await pool.query(`SELECT e.id AS enrollment_id,u.name,u.email,u.id AS user_id,
    (SELECT COUNT(*)::int FROM lesson_progress p JOIN lessons l ON l.id=p.lesson_id
       WHERE l.course_id=e.course_id AND p.user_id=e.user_id) AS completed_lessons,
    (SELECT COUNT(*)::int FROM lessons l WHERE l.course_id=e.course_id) AS total_lessons,
    COALESCE((SELECT json_agg(json_build_object('title',g.title,'score',g.score,'max_score',g.max_score))
      FROM grades g WHERE g.enrollment_id=e.id),'[]'::json) AS grades
    FROM enrollments e JOIN users u ON u.id=e.user_id WHERE e.course_id=$1 ORDER BY u.name`,[req.params.id]);
  res.json({students:rows});
});

const saveGrade = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id)||!(await canManage(req.user,req.params.id))) return bad(res,'No tienes acceso a ese curso.',403);
  const {enrollment_id,title,score,max_score}=req.body||{};
  const name=String(title||'').trim(),s=Number(score),m=Number(max_score);
  if(!validId(enrollment_id)||name.length<3||name.length>100||!Number.isFinite(s)||!Number.isFinite(m)||s<0||m<=0||s>m||m>10000) return bad(res,'Revisa los datos de la calificación.');
  const {rows}=await pool.query('SELECT id FROM enrollments WHERE id=$1 AND course_id=$2',[enrollment_id,req.params.id]);
  if(!rows.length) return bad(res,'La matrícula no pertenece al curso.',404);
  await pool.query(`INSERT INTO grades (enrollment_id,title,score,max_score) VALUES($1,$2,$3,$4)
    ON CONFLICT (enrollment_id,title) DO UPDATE SET score=EXCLUDED.score,max_score=EXCLUDED.max_score,updated_at=NOW()`,
    [enrollment_id,name,s,m]);
  res.json({message:'Calificación guardada correctamente.'});
});

const listLessons = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id) || !(await canManage(req.user,req.params.id))) {
    return bad(res,'No tienes permiso para gestionar este curso.',403);
  }
  const {rows}=await pool.query(
    'SELECT id,course_id,title,description,position,duration_minutes FROM lessons WHERE course_id=$1 ORDER BY position',
    [req.params.id]
  );
  res.json({lessons:rows});
});

const updateLesson = asyncRoute(async(req,res)=>{
  if(!validId(req.params.id) || !validId(req.params.lessonId) || !(await canManage(req.user,req.params.id))) {
    return bad(res,'No tienes permiso para modificar esta lección.',403);
  }
  const title=String(req.body?.title||'').trim();
  const description=String(req.body?.description||'').trim();
  const minutes=Number(req.body?.duration_minutes);
  if(title.length<3 || title.length>180 || description.length>2000) return bad(res,'Título o descripción no válidos.');
  if(!Number.isInteger(minutes) || minutes<1 || minutes>360) return bad(res,'La duración debe estar entre 1 y 360 minutos.');
  const {rows}=await pool.query(
    'UPDATE lessons SET title=$1,description=$2,duration_minutes=$3 WHERE id=$4 AND course_id=$5 RETURNING id,course_id,title,description,position,duration_minutes',
    [title,description,minutes,req.params.lessonId,req.params.id]
  );
  if(!rows.length) return bad(res,'La lección no existe en ese curso.',404);
  res.json({message:'Lección actualizada correctamente.',lesson:rows[0]});
});

module.exports={ list, create, createLesson, listLessons, updateLesson, students, saveGrade };
