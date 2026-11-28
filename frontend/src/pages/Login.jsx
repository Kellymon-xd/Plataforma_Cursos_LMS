import {useState} from 'react';
import {Sparkles, Loader2, ArrowRight, ShieldCheck, GraduationCap, BookOpen} from 'lucide-react';
import Brand from '../components/Brand';

export default function Login({login}){
  const [email,setEmail]=useState('estudiante@lms.local');
  const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function submit(event){event.preventDefault();setBusy(true);setError('');try{await login(email,password);}catch(err){setError(err.message);}finally{setBusy(false);}}
  return <div className="login-layout">
    <section className="login-art"><div className="login-art-inner">
      <Brand/>
      <div className="login-hero"><div className="hero-kicker"><Sparkles size={16}/> Tu espacio para aprender</div>
        <h1>Un mundo de<br/><em>conocimiento</em><br/>te espera.</h1>
        <p>Descubre cursos, aprende a tu ritmo y sigue tus logros. Todo en un mismo lugar.</p>
        <div className="login-illustration"><div className="illus-card a"><span>📘</span><strong>Mis cursos</strong><small>Aprendizaje activo</small><span className="illbar"><i/></span></div>
          <div className="illus-card b"><span>🏆</span><strong>¡Gran avance!</strong><small>Tu dedicación cuenta</small></div><div className="illus-orb">✦</div></div>
      </div><div className="login-art-footer">PLATAFORMA ACADÉMICA · REDES DE COMPUTADORAS</div>
    </div></section>
    <section className="login-form-side"><div className="login-mobile-brand"><Brand small/></div><div className="login-form-wrap">
      <div className="eyebrow"><span className="eyebrow-dot"/> Plataforma educativa</div>
      <h2>¡Qué gusto verte de nuevo!</h2><p className="muted intro">Ingresa con tu cuenta para continuar aprendiendo.</p>
      <form onSubmit={submit} className="login-form">
        <label>Correo electrónico<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu.correo@ejemplo.com"/></label>
        <label>Contraseña<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Introduce tu contraseña"/></label>
        {error&&<div className="form-error">{error}</div>}
        <button type="submit" className="btn primary full" disabled={busy}>{busy?<Loader2 className="spin" size={18}/>:<>Ingresar a mi cuenta <ArrowRight size={18}/></>}</button>
      </form>
      <div className="demo-box"><div className="demo-head"><ShieldCheck size={17}/> Acceso de demostración</div><p>Elige un perfil y utiliza la contraseña generada al instalar la aplicación.</p>
        <div className="demo-grid"><button onClick={()=>setEmail('estudiante@lms.local')} className={email==='estudiante@lms.local'?'selected':''}><GraduationCap size={16}/> Estudiante</button><button onClick={()=>setEmail('docente@lms.local')} className={email==='docente@lms.local'?'selected':''}><BookOpen size={16}/> Docente</button><button onClick={()=>setEmail('admin@lms.local')} className={email==='admin@lms.local'?'selected':''}><ShieldCheck size={16}/> Admin</button></div>
        <small>En Ubuntu: <code>cat secrets/demo_password.txt</code></small></div>
      <div className="login-footer">AulaNexo · Proyecto Semestral 8410 · 2026</div>
    </div></section>
  </div>;
}

