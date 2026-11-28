import React, {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {
  Activity,ArrowLeft,ArrowRight,BarChart3,BookOpen,BookOpenCheck,CalendarDays,Check,CheckCircle2,
  ChevronDown,ChevronRight,Clock3,Compass,FileText,GraduationCap,LayoutDashboard,Layers3,
  ListChecks,Loader2,LogOut,Menu,Plus,Search,ShieldCheck,Sparkles,Star,Users,Wifi,X
} from 'lucide-react';
import {api,post,initials,formatGrade} from '../api';
import {useAuth} from '../contexts/AppContexts';
import Brand from './Brand';

const studentMenu=[['/dashboard',LayoutDashboard,'Mi inicio'],['/cursos',Compass,'Explorar cursos'],['/mis-cursos',BookOpenCheck,'Mis cursos'],['/notas',BarChart3,'Mis calificaciones']];
const staffMenu=[['/dashboard',LayoutDashboard,'Panel general'],['/cursos',Compass,'Catálogo de cursos'],['/gestion',FileText,'Gestión académica']];
export default function Layout({children}){
  const {user,logout}=useAuth();const [drawer,setDrawer]=useState(false);const location=useLocation();
  useEffect(()=>setDrawer(false),[location.pathname]);
  const menu=user.role==='estudiante'?studentMenu:staffMenu;
  const titleByPath={'/dashboard':user.role==='estudiante'?'Mi espacio':'Panel general','/cursos':'Explorar cursos','/mis-cursos':'Mis cursos','/notas':'Mis calificaciones','/gestion':'Gestión académica','/usuarios':'Usuarios'};
  return <div className="app-shell">
    {drawer&&<div className="mobile-scrim" onClick={()=>setDrawer(false)}/>}
    <aside className={'sidebar '+(drawer?'sidebar-open':'')}>
      <div className="sidebar-top"><Brand/><button className="sidebar-close icon-button" onClick={()=>setDrawer(false)} aria-label="Cerrar menú"><X size={18}/></button></div>
      <div className="sidebar-label">MENÚ PRINCIPAL</div>
      <nav className="sidebar-nav" aria-label="Navegación principal">{menu.map(([href,Icon,label])=><NavLink key={href} to={href} className={({isActive})=>'nav-link '+(isActive?'active':'')}><Icon size={19}/><span>{label}</span>{href==='/mis-cursos'&&<span className="nav-dot"/>}</NavLink>)}
        {user.role==='admin'&&<NavLink to="/usuarios" className={({isActive})=>'nav-link '+(isActive?'active':'')}><Users size={19}/> Usuarios</NavLink>}
      </nav>
      <div className="sidebar-grow"/>
      <div className="sidebar-promo"><div className="promo-icon">✨</div><strong>Aprender transforma.</strong><p>Da un paso más cada día. Tu futuro empieza aquí.</p></div>
      <div className="sidebar-bottom"><div className="profile-icon">{initials(user.name)}</div><div className="profile-info"><strong>{user.name}</strong><span>{user.role==='estudiante'?'Estudiante':user.role==='docente'?'Docente':'Administrador'}</span></div><button onClick={logout} className="logout icon-button" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18}/></button></div>
    </aside>
    <div className="page-column"><header className="topbar"><div className="topbar-left"><button className="hamburger icon-button" onClick={()=>setDrawer(true)} aria-label="Abrir menú"><Menu size={22}/></button><span className="breadcrumb">Plataforma / <strong>{titleByPath[location.pathname]||'Curso'}</strong></span></div><div className="topbar-right"><span className="connection"><span/> Sistema conectado</span><span className="topbar-sep"/><div className="topbar-avatar">{initials(user.name)}</div></div></header><main className="main-content">{children}</main><footer className="app-footer">© 2026 AulaNexo · Plataforma de Cursos <span>Proyecto Semestral · Redes de Computadoras</span></footer></div>
  </div>;
}

