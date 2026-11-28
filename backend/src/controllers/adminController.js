const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const {asyncRoute,bad} = require('../utils/http');

const users = asyncRoute(async (_req,res) => {
  const {rows}=await pool.query('SELECT id,name,email,role,created_at FROM users ORDER BY id');
  res.json({users:rows});
});

// Solo los administradores tienen acceso a esta ruta (ver adminRoutes.js).
const createUser = asyncRoute(async (req,res) => {
  const name=String(req.body?.name||'').trim();
  const email=String(req.body?.email||'').trim().toLowerCase();
  const password=String(req.body?.password||'');
  const role=String(req.body?.role||'');
  if(name.length<3 || name.length>120) return bad(res,'El nombre debe tener entre 3 y 120 caracteres.');
  if(email.length>180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res,'Correo electrónico no válido.');
  if(password.length<10 || Buffer.byteLength(password,'utf8')>72) return bad(res,'La contraseña debe tener al menos 10 caracteres y máximo 72 bytes.');
  if(!['estudiante','docente','admin'].includes(role)) return bad(res,'Selecciona un rol permitido.');
  const hash=await bcrypt.hash(password,12);
  try {
    const {rows}=await pool.query(
      'INSERT INTO users(name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,email,role,created_at',
      [name,email,hash,role]
    );
    return res.status(201).json({message:'Usuario creado correctamente.',user:rows[0]});
  } catch(error) {
    if(error.code==='23505') return bad(res,'Ya existe un usuario con ese correo.',409);
    throw error;
  }
});

module.exports={users,createUser};
