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

export default function MyCourses(){const {user}=useAuth();const {data,loading,error}=useResource('/courses');
  if(user.role!=='estudiante')return <Navigate to="/gestion" replace/>;
  const mine=(data?.courses||[]).filter(c=>c.enrolled);
  return <><PageHeading eyebrow="MI APRENDIZAJE ✦" title="Mis cursos" description="Todo lo que estás construyendo, en un solo lugar." action={<Link to="/cursos" className="btn primary"><Plus size={18}/> Explorar cursos</Link>}/>
    {loading?<Loading/>:error?<ErrorState message={error}/>:mine.length?<><div className="info-strip"><Sparkles size={19}/><span>¡Excelente! Estás inscrito en <strong>{mine.length} cursos</strong>. Cada lección que terminas suma a tu progreso.</span></div><div className="course-grid">{mine.map(c=><CourseCard key={c.id} course={c}/>)}</div></>:<div className="empty-state"><BookOpen size={36}/><h3>Todavía no tienes cursos</h3><p>El primer paso es el más importante. ¡Encuentra algo que te inspire!</p><Link className="btn primary" to="/cursos">Explorar catálogo</Link></div>}
  </>;
}

