import React, {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {
  Activity,ArrowLeft,ArrowRight,BarChart3,BookOpen,BookOpenCheck,CalendarDays,Check,CheckCircle2,
  ChevronDown,ChevronRight,Clock3,Compass,FileText,GraduationCap,LayoutDashboard,Layers3,
  ListChecks,Loader2,LogOut,Menu,Plus,Search,ShieldCheck,Sparkles,Star,Users,Wifi,X
} from 'lucide-react';
import {api,post,initials,formatGrade} from '../api';

export function PageHeading({eyebrow,title,description,action}){return <div className="page-heading"><div><div className="section-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action&&<div className="page-heading-action">{action}</div>}</div>;}
export function Loading(){return <div className="content-loading"><Loader2 className="spin"/><span>Cargando información…</span></div>;}
export function ErrorState({message,onRetry}){return <div className="empty-state"><Wifi size={35}/><h3>No pudimos cargar los datos</h3><p>{message}</p>{onRetry&&<button className="btn outline" onClick={onRetry}>Volver a intentar</button>}</div>;}
export function useResource(path,refreshKey=0){const [data,setData]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');useEffect(()=>{let cancelled=false;setLoading(true);setError('');api(path).then(d=>!cancelled&&setData(d)).catch(e=>!cancelled&&setError(e.message)).finally(()=>!cancelled&&setLoading(false));return()=>{cancelled=true};},[path,refreshKey]);return {data,loading,error};}
export function Progress({value,label=false}){const n=Math.max(0,Math.min(100,Number(value)||0));return <div className="progress-wrap"><div className="progress-track"><div className="progress-fill" style={{width:n+'%'}}/></div>{label&&<span>{n}%</span>}</div>;}
export function StatCard({icon:Icon,value,label,sub,tone='purple'}){return <div className="stat-card"><div className={'stat-icon tone-'+tone}><Icon size={22}/></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-sub">{sub}</div></div>}
export function CourseCard({course,compact=false}){return <Link className={'course-card '+(compact?'course-card-compact':'')} to={'/cursos/'+course.id}><div className="course-cover" style={{'--cover-color':course.color||'#6753db'}}><div className="course-cover-decor"/><span className="course-category">{course.category}</span><span className="course-emoji">{course.emoji||'📚'}</span></div><div className="course-card-body"><div className="course-level">{course.level} <span>·</span> {course.duration_hours} horas</div><h3>{course.title}</h3><p>{course.description}</p><div className="course-card-foot"><span className="course-teacher"><span className="tiny-avatar">{initials(course.teacher_name)}</span>{course.teacher_name}</span><span className="course-arrow"><ArrowRight size={18}/></span></div>{course.enrolled&&<div className="course-progress"><div className="progress-label"><span>Tu progreso</span><strong>{course.progress}%</strong></div><Progress value={course.progress}/></div>}</div></Link>}

