const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const {asyncRoute,bad,validId,userView} = require('../utils/http');
const {jwtSecret,cookieName,cookieOptions} = require('../config/security');
const {getCourses,canManage} = require('../models/courseModel');

const login = asyncRoute(async (req,res) => {
  const email = String(req.body?.email||'').trim().toLowerCase();
  const password = String(req.body?.password||'');
  if (!email || !password || email.length>180 || password.length>250) return bad(res,'Completa tu correo y contraseña.');
  const {rows} = await pool.query('SELECT id,name,email,role,password_hash FROM users WHERE email=$1',[email]);
  const user = rows[0];
  // Evita distinciones visibles entre correo desconocido y contraseña incorrecta.
  if (!user || !(await bcrypt.compare(password,user.password_hash))) return bad(res,'Correo o contraseña incorrectos.',401);
  const token=jwt.sign({sub:String(user.id),role:user.role,email:user.email,name:user.name},jwtSecret,{algorithm:'HS256',expiresIn:'8h'});
  res.cookie(cookieName,token,cookieOptions).json({user:userView(user)});
});

const logout = (_req,res) => {
  res.clearCookie(cookieName,{path:'/',sameSite:'strict',secure:cookieOptions.secure,httpOnly:true});
  res.json({ok:true});
};

const me = asyncRoute(async (req,res) => {
  const {rows}=await pool.query('SELECT id,name,email,role FROM users WHERE id=$1',[req.user.id]);
  if(!rows.length) return bad(res,'Usuario no encontrado.',401);
  res.json({user:userView(rows[0])});
});
module.exports={ login, logout, me };
