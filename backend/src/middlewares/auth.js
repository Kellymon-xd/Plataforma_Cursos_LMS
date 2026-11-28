const jwt=require('jsonwebtoken');
const {jwtSecret,cookieName}=require('../config/security');
const {bad}=require('../utils/http');
function requireAuth(req,res,next) {
  const token = req.cookies?.[cookieName];
  if (!token) return bad(res,'Inicia sesión para continuar.',401);
  try {
    const payload = jwt.verify(token,jwtSecret,{algorithms:['HS256']});
    req.user = {id:Number(payload.sub),role:payload.role,email:payload.email,name:payload.name};
    next();
  } catch { return bad(res,'Tu sesión ha vencido. Inicia sesión nuevamente.',401); }
}
const roles = (...allowed) => (req,res,next) => allowed.includes(req.user.role) ? next() : bad(res,'No tienes permisos para realizar esta acción.',403);
module.exports={requireAuth,roles};
