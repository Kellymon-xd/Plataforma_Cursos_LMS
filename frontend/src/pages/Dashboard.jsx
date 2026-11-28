import React, {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {
  Activity,ArrowLeft,ArrowRight,BarChart3,BookOpen,BookOpenCheck,CalendarDays,Check,CheckCircle2,
  ChevronDown,ChevronRight,Clock3,Compass,FileText,GraduationCap,LayoutDashboard,Layers3,
  ListChecks,Loader2,LogOut,Menu,Plus,Search,ShieldCheck,Sparkles,Star,Users,Wifi,X
} from 'lucide-react';
import {api,post,initials,formatGrade} from '../api';
import {useAuth,useToast} from '../contexts/AppContexts';
import {PageHeading,Loading,ErrorState,useResource,Progress,StatCard,CourseCard} from '../components/ui';

export default function Dashboard(){const {user}=useAuth();const {data,loading,error}=useResource('/dashboard');
  if(loading)return <Loading/>;if(error)return <ErrorState message={error}/>;
  const s=data.stats, student=user.role==='estudiante';
  return <>
    <div className="hello-row"><div><div className="section-eyebrow">HOY ES UN BUEN DÍA ✦</div><h1>¡Hola, {user.name.split(' ')[0]}! <span className="wave">👋</span></h1><p>Tu espacio para seguir creciendo. ¿Qué aprenderemos hoy?</p></div><div className="today-pill"><CalendarDays size={17}/> ¡Un gran día para aprender!</div></div>
    <div className="hero-banner"><div className="hero-banner-copy"><div className="banner-chip"><Sparkles size={14}/> TU CAMINO AL ÉXITO</div><h2>{student?'Cada pequeño avance te acerca a algo grande.':'Inspirar a alguien es cambiar su futuro.'}</h2><p>{student?'Retoma tus cursos, explora nuevas ideas y celebra todo lo que ya lograste.':'Organiza tus cursos, crea contenido y acompaña el aprendizaje de tus estudiantes.'}</p><Link to={student?'/mis-cursos':'/gestion'} className="btn light">{student?'Continuar aprendiendo':'Gestionar mis cursos'} <ArrowRight size={17}/></Link></div><div className="hero-graphic" aria-hidden="true"><div className="hero-circle circle-a"/><div className="hero-circle circle-b"/><div className="hero-book">📚</div><div className="hero-star st1">✦</div><div className="hero-star st2">✦</div></div></div>
    <div className="stats-grid">{student?<>
      <StatCard icon={BookOpenCheck} value={s.courses} label="Cursos matriculados" sub="Tu ruta de aprendizaje" tone="purple"/>
      <StatCard icon={ListChecks} value={s.completed} label="Lecciones terminadas" sub={`De ${s.lessons} lecciones en total`} tone="mint"/>
      <StatCard icon={Star} value={`${s.average}%`} label="Promedio de notas" sub={`${s.grades} evaluaciones registradas`} tone="orange"/>
      <StatCard icon={Activity} value={`${s.lessons?Math.round(s.completed/s.lessons*100):0}%`} label="Progreso general" sub="¡Sigue así, vas excelente!" tone="pink"/>
    </>:<>
      <StatCard icon={BookOpen} value={s.courses} label="Cursos a tu cargo" sub="Experiencias educativas" tone="purple"/>
      <StatCard icon={Users} value={s.students} label="Matrículas registradas" sub="En todos tus cursos" tone="mint"/>
      <StatCard icon={ListChecks} value={s.lessons} label="Lecciones publicadas" sub="Recursos de aprendizaje" tone="orange"/>
      <StatCard icon={ShieldCheck} value="Activa" label="Plataforma LMS" sub="Tus servicios disponibles" tone="pink"/>
    </>}</div>
    <div className="section-heading"><div><h2>{student?'Sigue donde lo dejaste':'Tus cursos'}</h2><p>{student?'Estos cursos te están esperando.':'Administra las clases que tienes a cargo.'}</p></div><Link className="text-link" to={student?'/mis-cursos':'/gestion'}>Ver todos <ArrowRight size={17}/></Link></div>
    {data.highlight.length?<div className="course-grid">{data.highlight.map(c=><CourseCard key={c.id} course={c}/>)}</div>:<div className="empty-state small"><BookOpen size={32}/><h3>¡Tu historia está por comenzar!</h3><p>{student?'Explora el catálogo y matricúlate en tu primer curso.':'Crea tu primer curso desde Gestión académica.'}</p><Link className="btn primary" to={student?'/cursos':'/gestion'}>Comenzar ahora</Link></div>}
    <div className="dashboard-bottom"><div className="tip-card"><div className="tip-icon">💡</div><div><h3>Consejo para hoy</h3><p>Dedicar 25 minutos diarios a aprender algo nuevo puede marcar una gran diferencia. ¡Tú puedes!</p></div></div><div className="support-card"><div className="support-icon"><Wifi size={21}/></div><div><h3>Aprendizaje conectado</h3><p>Tu progreso se guarda en nuestra base de datos segura.</p></div></div></div>
  </>;
}

