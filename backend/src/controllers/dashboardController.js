const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const {asyncRoute,bad,validId,userView} = require('../utils/http');
const {jwtSecret,cookieName,cookieOptions} = require('../config/security');
const {getCourses,canManage} = require('../models/courseModel');

const dashboard = asyncRoute(async (req,res)=>{
  const courses=await getCourses(req.user);
  if(req.user.role==='estudiante') {
    const mine=courses.filter(c=>c.enrolled);
    const {rows}=await pool.query(`SELECT ROUND(AVG(g.score/g.max_score*100))::int AS avg_grade,
      COUNT(*)::int AS grades_count FROM grades g
      JOIN enrollments e ON e.id=g.enrollment_id WHERE e.user_id=$1`,[req.user.id]);
    res.json({stats:{courses:mine.length,completed:mine.reduce((a,c)=>a+c.completed_lessons,0),
      lessons:mine.reduce((a,c)=>a+c.lessons_count,0),average:rows[0].avg_grade??0,
      grades:rows[0].grades_count},highlight:mine.slice(0,3),recommendations:courses.filter(c=>!c.enrolled).slice(0,3)});
  } else {
    const own=req.user.role==='admin'?courses:courses.filter(c=>Number(c.teacher_id)===req.user.id);
    res.json({stats:{courses:own.length,students:own.reduce((a,c)=>a+c.students_count,0),
      lessons:own.reduce((a,c)=>a+c.lessons_count,0)},highlight:own.slice(0,4),recommendations:courses.slice(0,3)});
  }
});
module.exports={ dashboard };
