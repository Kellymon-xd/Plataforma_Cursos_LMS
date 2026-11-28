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

export default function CourseDetail(){const {id}=useParams();const {user}=useAuth();const notify=useToast();const [refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false);const {data,loading,error}=useResource('/courses/'+id,refresh);
  const reload=()=>setRefresh(v=>v+1);
  const enroll=async()=>{setBusy(true);try{const d=await post('/courses/'+id+'/enroll');notify(d.message);reload();}catch(e){notify(e.message,'error')}finally{setBusy(false)}};
  const mark=async(lid)=>{setBusy(true);try{const d=await post('/lessons/'+lid+'/complete');notify(d.message);reload();}catch(e){notify(e.message,'error')}finally{setBusy(false)}};
  if(loading)return <Loading/>;if(error)return <ErrorState message={error}/>;
  const {course,lessons,grades}=data;
  return <><Link to={user.role==='estudiante'?'/mis-cursos':'/gestion'} className="back-link"><ArrowLeft size={17}/> Volver a los cursos</Link>
    <div className="detail-hero" style={{'--detail-color':course.color}}><div><div className="detail-chips"><span>{course.category}</span><span>{course.level}</span></div><h1>{course.title}</h1><p>{course.description}</p><div className="detail-meta"><span><Users size={16}/> {course.teacher_name}</span><span><Clock3 size={16}/> {course.duration_hours} horas</span><span><BookOpen size={16}/> {lessons.length} lecciones</span></div></div><div className="detail-hero-art">{course.emoji}</div></div>
    <div className="detail-layout"><section className="detail-main"><div className="panel-heading"><div><h2>Contenido del curso</h2><p>Avanza a tu ritmo, lección por lección.</p></div><span className="lesson-count">{lessons.length} lecciones</span></div>
      {lessons.length?<div className="lesson-list">{lessons.map((lesson,i)=><div key={lesson.id} className={'lesson-row '+(lesson.completed?'done':'')}><div className="lesson-num">{lesson.completed?<Check size={18}/>:String(i+1).padStart(2,'0')}</div><div className="lesson-info"><strong>{lesson.title}</strong><span><Clock3 size={14}/> {lesson.duration_minutes} min · {lesson.description}</span></div>{user.role==='estudiante'&&course.enrolled?<button disabled={busy||lesson.completed} className={'lesson-action '+(lesson.completed?'completed':'')} onClick={()=>mark(lesson.id)}>{lesson.completed?'Completada':'Marcar completada'}</button>:<span className="lesson-badge">Módulo {i+1}</span>}</div>)}</div>:<div className="empty-state small"><BookOpen size={28}/><h3>Próximamente</h3><p>El docente todavía está preparando las lecciones de este curso.</p></div>}
      {grades?.length>0&&<div className="course-grade-panel"><h3>Mis calificaciones</h3>{grades.map((g,i)=><div className="mini-grade" key={i}><span>{g.title}</span><strong>{formatGrade(g.score,g.max_score)}%</strong></div>)}</div>}
    </section><aside className="detail-aside"><div className="enroll-panel"><div className="enroll-illustration">🎓</div><h3>{course.enrolled?'¡Vas por buen camino!':'¡Este puede ser tu próximo logro!'}</h3><p>{course.enrolled?'Continúa completando lecciones para terminar tu formación.':'Matricúlate y comienza a desarrollar nuevas habilidades.'}</p>{course.enrolled?<><div className="side-progress-label"><span>Progreso actual</span><strong>{course.progress}%</strong></div><Progress value={course.progress}/><div className="enrolled-mark"><CheckCircle2 size={17}/> Ya estás matriculado</div></>:user.role==='estudiante'?<button className="btn primary full" onClick={enroll} disabled={busy}>{busy?<Loader2 className="spin" size={17}/>:<>Matricularme gratis <ArrowRight size={17}/></>}</button>:<div className="enrolled-mark"><BookOpen size={17}/> Vista de docente</div>}<div className="side-facts"><div><Clock3 size={16}/> Acceso a tu ritmo</div><div><BookOpenCheck size={16}/> {lessons.length} lecciones disponibles</div><div><ShieldCheck size={16}/> Progreso guardado</div></div></div></aside></div>
  </>;
}

