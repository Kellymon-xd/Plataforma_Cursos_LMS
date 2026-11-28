import React, {createContext,useContext,useEffect,useMemo,useState} from 'react';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {
  Activity,ArrowLeft,ArrowRight,BarChart3,BookOpen,BookOpenCheck,CalendarDays,Check,CheckCircle2,
  ChevronDown,ChevronRight,Clock3,Compass,FileText,GraduationCap,LayoutDashboard,Layers3,
  ListChecks,Loader2,LogOut,Menu,Plus,Search,ShieldCheck,Sparkles,Star,Users,Wifi,X
} from 'lucide-react';
import {api,post,initials,formatGrade} from './api';
import Brand from './components/Brand';
import {AuthContext,ToastContext,useAuth,useToast} from './contexts/AppContexts';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import MyCourses from './pages/MyCourses';
import CourseDetail from './pages/CourseDetail';
import Grades from './pages/Grades';
import Manage from './pages/Manage';
import AdminUsers from './pages/AdminUsers';

function App(){
  const [user,setUser]=useState(null);
  const [checking,setChecking]=useState(true);
  const [toast,setToast]=useState(null);
  const navigate=useNavigate();
  useEffect(()=>{api('/auth/me').then(d=>setUser(d.user)).catch(()=>{}).finally(()=>setChecking(false));},[]);
  useEffect(()=>{if(!toast)return; const id=setTimeout(()=>setToast(null),4100);return()=>clearTimeout(id);},[toast]);
  const notify=(message,type='success')=>setToast({message,type,id:Date.now()});
  const login=async(email,password)=>{const d=await post('/auth/login',{email,password});setUser(d.user);navigate('/dashboard');notify('¡Bienvenido a AulaNexo!');};
  const logout=async()=>{await post('/auth/logout').catch(()=>{});setUser(null);navigate('/login');notify('Sesión cerrada correctamente.');};
  if(checking)return <div className="screen-center"><div className="loading-mark"><BookOpen size={32}/></div><Loader2 className="spin"/> <span>Preparando tu espacio de aprendizaje…</span></div>;
  return <AuthContext.Provider value={{user,login,logout}}><ToastContext.Provider value={notify}>
    {user?<Layout><Routes>
      <Route path="/dashboard" element={<Dashboard/>}/>
      <Route path="/cursos" element={<Catalog/>}/>
      <Route path="/mis-cursos" element={<MyCourses/>}/>
      <Route path="/cursos/:id" element={<CourseDetail/>}/>
      <Route path="/notas" element={user.role==='estudiante'?<Grades/>:<Navigate to="/dashboard" replace/>}/>
      <Route path="/gestion" element={user.role!=='estudiante'?<Manage/>:<Navigate to="/dashboard" replace/>}/>
      <Route path="/usuarios" element={user.role==='admin'?<AdminUsers/>:<Navigate to="/dashboard" replace/>}/>
      <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
    </Routes></Layout>:<Routes><Route path="*" element={<Login login={login}/>}/></Routes>}
    {toast&&<div role="status" className={'toast '+(toast.type==='error'?'toast-error':'')}><span>{toast.type==='error'?<X size={18}/>:<CheckCircle2 size={18}/>}</span>{toast.message}<button onClick={()=>setToast(null)} aria-label="Cerrar mensaje"><X size={15}/></button></div>}
  </ToastContext.Provider></AuthContext.Provider>;
}

export default App;
