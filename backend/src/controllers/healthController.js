const {pool} = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('node:crypto');
const {asyncRoute,bad,validId,userView} = require('../utils/http');
const {jwtSecret,cookieName,cookieOptions} = require('../config/security');
const {getCourses,canManage} = require('../models/courseModel');

const health = asyncRoute(async (_req,res) => {
  await pool.query('SELECT 1');
  res.json({ok:true,service:'aulanexo-api',db:'connected'});
});
module.exports={ health };
