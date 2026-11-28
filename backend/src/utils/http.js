const asyncRoute = handler => (req,res,next) => Promise.resolve(handler(req,res,next)).catch(next);
const bad = (res,message,status=400) => res.status(status).json({error:message});
const validId = value => /^\d+$/.test(String(value)) && Number(value) > 0;

const userView = row => ({id:row.id,name:row.name,email:row.email,role:row.role});

module.exports={asyncRoute,bad,validId,userView};
