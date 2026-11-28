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

export default function Catalog(){const {data,loading,error}=useResource('/courses');const [q,setQ]=useState(''),[cat,setCat]=useState('Todos');
  const categories=['Todos','Tecnología','Desarrollo','Diseño','Negocios','General'];
  const filtered=(data?.courses||[]).filter(c=>(cat==='Todos'||c.category===cat)&&(c.title+' '+c.description+' '+c.teacher_name).toLowerCase().includes(q.toLowerCase()));
  return <><PageHeading eyebrow="DESCUBRE Y APRENDE ✦" title="Explora nuevos horizontes" description="Encuentra el próximo curso que te hará crecer. Cada habilidad cuenta."/>
    <div className="catalog-bar"><div className="search-field"><Search size={19}/><input placeholder="Busca cursos, temas o docentes…" value={q} onChange={e=>setQ(e.target.value)}/></div><span className="result-count">{filtered.length} cursos disponibles</span></div>
    <div className="filter-chips">{categories.map(c=><button key={c} onClick={()=>setCat(c)} className={'filter-chip '+(c===cat?'selected':'')}>{c}</button>)}</div>
    {loading?<Loading/>:error?<ErrorState message={error}/>:filtered.length?<div className="course-grid">{filtered.map(c=><CourseCard key={c.id} course={c}/>)}</div>:<div className="empty-state"><Search size={34}/><h3>No encontramos cursos</h3><p>Prueba con otra búsqueda o selecciona otra categoría.</p></div>}
  </>;
}

