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

export default function Grades(){const {data,loading,error}=useResource('/me/grades');const grades=data?.grades||[];const avg=grades.length?Math.round(grades.reduce((a,g)=>a+formatGrade(g.score,g.max_score),0)/grades.length):0;
  return <><PageHeading eyebrow="TUS LOGROS ✦" title="Mis calificaciones" description="Cada nota refleja tu esfuerzo y todo lo que has aprendido."/>
    <div className="grades-overview"><div className="grades-icon"><Star size={28}/></div><div><span>Promedio general</span><div className="grades-number">{avg}<small>%</small></div><p>Basado en tus {grades.length} evaluaciones registradas</p></div><div className="grades-decor">✧</div></div>
    <div className="panel-heading"><div><h2>Historial de evaluaciones</h2><p>Consulta tus resultados por asignatura.</p></div></div>
    {loading?<Loading/>:error?<ErrorState message={error}/>:grades.length?<div className="grades-list">{grades.map(g=><Link className="grade-row" to={'/cursos/'+g.course_id} key={g.id}><span className="grade-course-icon" style={{background:g.color+'22'}}>{g.emoji}</span><div><strong>{g.course_title}</strong><span>{g.title}</span></div><div className="grade-score"><strong>{formatGrade(g.score,g.max_score)}%</strong><small>{g.score} / {g.max_score} pts</small></div><ChevronRight size={19}/></Link>)}</div>:<div className="empty-state"><Star size={34}/><h3>Sin calificaciones todavía</h3><p>Tus docentes publicarán aquí los resultados de las actividades.</p></div>}
  </>;
}

