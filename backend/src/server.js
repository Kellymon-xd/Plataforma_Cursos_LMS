const express=require('express');
const helmet=require('helmet');
const cookieParser=require('cookie-parser');
const {bad}=require('./utils/http');

const app=express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({limit:'32kb'}));
app.use(cookieParser());
app.use((_req,res,next)=>{res.setHeader('X-LMS-API-Replica',process.env.INSTANCE_NAME||'backend');next();});

app.use('/api',require('./routes/healthRoutes'));
app.use('/api',require('./routes/authRoutes'));
app.use('/api',require('./routes/coursesRoutes'));
app.use('/api',require('./routes/dashboardRoutes'));
app.use('/api',require('./routes/manageRoutes'));
app.use('/api',require('./routes/adminRoutes'));

app.use('/api',(_req,res)=>bad(res,'Ruta no encontrada.',404));
app.use((error,_req,res,_next)=>{
  console.error('[api]',error.code||error.message);
  if(error.type==='entity.parse.failed') return bad(res,'JSON no válido.',400);
  res.status(500).json({error:'Ocurrió un error interno. Intenta nuevamente.'});
});
app.listen(5000,'0.0.0.0',()=>console.log('AulaNexo API lista en :5000'));
