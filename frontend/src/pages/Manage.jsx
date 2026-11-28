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

export default function Manage(){const {user}=useAuth();const notify=useToast();const [refresh,setRefresh]=useState(0);const {data,loading,error}=useResource('/manage/courses',refresh);
  const [tab,setTab]=useState('cursos'),[selected,setSelected]=useState(null),[students,setStudents]=useState(null),[adding,setAdding]=useState(false),[busy,setBusy]=useState(false);
  const [form,setForm]=useState({title:'',description:'',category:'Tecnología',level:'Principiante',duration_hours:20,capacity:40});
  const [lesson,setLesson]=useState({title:'',description:'',duration_minutes:25});
  const [grade,setGrade]=useState({enrollment_id:'',title:'Evaluación parcial',score:'',max_score:100});
  const [lessons,setLessons]=useState([]),[editingLesson,setEditingLesson]=useState(null);
  const [editLessonForm,setEditLessonForm]=useState({title:'',description:'',duration_minutes:25});

  const courses=data?.courses||[];
  async function loadLessons(id){
    setLessons([]);
    try{const d=await api(`/manage/courses/${id}/lessons`);setLessons(d.lessons||[]);}
    catch(err){notify(err.message,'error');}
  }
  async function saveEditedLesson(event){
    event.preventDefault();
    if(!selected || !editingLesson)return;
    setBusy(true);
    try{
      const d=await api(`/manage/courses/${selected.id}/lessons/${editingLesson}`,{
        method:'PUT',body:JSON.stringify({...editLessonForm,duration_minutes:Number(editLessonForm.duration_minutes)})
      });
      notify(d.message);
      setEditingLesson(null);
      await loadLessons(selected.id);
      setRefresh(v=>v+1);
    }catch(err){notify(err.message,'error');}
    finally{setBusy(false);}
  }
  async function loadStudents(id){setStudents(null);try{const d=await api(`/manage/courses/${id}/students`);setStudents(d.students);}catch(e){notify(e.message,'error');}}
  async function createCourse(e){e.preventDefault();setBusy(true);try{const d=await post('/manage/courses',form);notify(d.message);setAdding(false);setForm({...form,title:'',description:''});setRefresh(v=>v+1);}catch(err){notify(err.message,'error');}finally{setBusy(false)}}
  async function createLesson(e){e.preventDefault();setBusy(true);try{const d=await post(`/manage/courses/${selected.id}/lessons`,lesson);notify(d.message);setLesson({title:'',description:'',duration_minutes:25});await loadLessons(selected.id);setRefresh(v=>v+1);}catch(err){notify(err.message,'error')}finally{setBusy(false)}}
  async function saveGrade(e){e.preventDefault();setBusy(true);try{const d=await post(`/manage/courses/${selected.id}/grades`,{...grade,enrollment_id:Number(grade.enrollment_id),score:Number(grade.score),max_score:Number(grade.max_score)});notify(d.message);setGrade({...grade,score:''});loadStudents(selected.id);}catch(err){notify(err.message,'error')}finally{setBusy(false)}}
  const active=courses.find(c=>c.id===selected?.id)||selected;
  return <><PageHeading eyebrow="ÁREA DE DOCENTES ✦" title="Gestión académica" description="Crea cursos, organiza lecciones y registra las calificaciones de tus estudiantes." action={<button className="btn primary" onClick={()=>{setAdding(v=>!v);setSelected(null)}}><Plus size={18}/> Nuevo curso</button>}/>
    <div className="management-welcome"><div className="management-icon"><GraduationCap size={25}/></div><div><strong>¡Hola, {user.name.split(' ')[0]}!</strong><span>Tu conocimiento inspira a quienes aprenden contigo.</span></div><span className="staff-pill">{user.role==='admin'?'ADMINISTRACIÓN':'DOCENTE'}</span></div>
    {adding&&<form className="create-form panel" onSubmit={createCourse}><div className="panel-heading"><h2>Crear un nuevo curso</h2><button type="button" className="icon-button" onClick={()=>setAdding(false)}><X size={20}/></button></div>
      <div className="form-grid"><label>Título del curso<input required minLength={5} maxLength={160} placeholder="Ej. Introducción a Python" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Categoría<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Tecnología','Desarrollo','Diseño','Negocios','General'].map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="form-full">Descripción<textarea maxLength={2000} rows={3} required placeholder="¿Qué aprenderán los estudiantes?" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <label>Nivel<select value={form.level} onChange={e=>setForm({...form,level:e.target.value})}>{['Principiante','Intermedio','Avanzado'].map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Duración (horas)<input required type="number" min="1" max="500" value={form.duration_hours} onChange={e=>setForm({...form,duration_hours:e.target.value})}/></label>
        <label>Cupos disponibles<input required type="number" min="1" max="1000" value={form.capacity} onChange={e=>setForm({...form,capacity:e.target.value})}/></label></div><div className="form-actions"><button type="submit" disabled={busy} className="btn primary"><Plus size={17}/> Crear curso</button></div></form>}
    {loading?<Loading/>:error?<ErrorState message={error}/>:<div className="manage-layout"><section><div className="panel-heading"><div><h2>Mis cursos ({courses.length})</h2><p>Selecciona un curso para gestionar sus contenidos.</p></div></div>
      <div className="manage-course-list">{courses.map(c=><button key={c.id} onClick={()=>{setSelected(c);loadStudents(c.id);loadLessons(c.id);setEditingLesson(null);setAdding(false);}} className={'manage-course '+(active?.id===c.id?'selected':'')}><span className="manage-course-emoji" style={{background:c.color+'20'}}>{c.emoji}</span><span><strong>{c.title}</strong><small>{c.students_count} estudiantes · {c.lessons_count} lecciones</small></span><ChevronRight size={20}/></button>)}</div>
      {!courses.length&&<div className="empty-state small"><BookOpen size={28}/><h3>Aún no hay cursos</h3><p>Haz clic en «Nuevo curso» para empezar.</p></div>}
    </section><section>{active?<div className="manage-detail"><div className="panel-heading"><div><div className="section-eyebrow">EDITANDO CURSO</div><h2>{active.title}</h2></div><Link to={'/cursos/'+active.id} className="text-link">Ver curso <ArrowRight size={16}/></Link></div>
      <div className="manage-tabs"><button className={tab==='cursos'?'active':''} onClick={()=>setTab('cursos')}>Agregar lección</button><button className={tab==='notas'?'active':''} onClick={()=>setTab('notas')}>Calificaciones</button></div>
      {tab==='cursos'?<div className="lesson-management"><form onSubmit={createLesson} className="inline-form"><p>Amplía el contenido de tu curso. Las lecciones aparecen automáticamente para los estudiantes.</p><label>Título de la lección<input required minLength={3} placeholder="Ej. Fundamentos de IPv4" value={lesson.title} onChange={e=>setLesson({...lesson,title:e.target.value})}/></label><label>Descripción<textarea rows={2} placeholder="Resumen del tema" value={lesson.description} onChange={e=>setLesson({...lesson,description:e.target.value})}/></label><label>Duración (minutos)<input type="number" min="1" max="360" value={lesson.duration_minutes} onChange={e=>setLesson({...lesson,duration_minutes:e.target.value})}/></label><button disabled={busy} className="btn primary full" type="submit"><Plus size={17}/> Agregar lección</button></form>
        <div className="lesson-editor-section">
          <h3>Lecciones existentes ({lessons.length})</h3>
          <p>Selecciona «Editar» para actualizar el título, la descripción o la duración.</p>
          {lessons.length===0&&<div className="mini-note">Este curso todavía no tiene lecciones.</div>}
          {lessons.map((item,index)=><div className="lesson-editor-card" key={item.id}>
            {editingLesson===item.id?
              <form onSubmit={saveEditedLesson} className="inline-form">
                <strong>Modificar lección {index+1}</strong>
                <label>Título<input required minLength={3} maxLength={180} value={editLessonForm.title}
                  onChange={e=>setEditLessonForm({...editLessonForm,title:e.target.value})}/></label>
                <label>Descripción<textarea rows={3} maxLength={2000} value={editLessonForm.description}
                  onChange={e=>setEditLessonForm({...editLessonForm,description:e.target.value})}/></label>
                <label>Duración en minutos<input required type="number" min="1" max="360" value={editLessonForm.duration_minutes}
                  onChange={e=>setEditLessonForm({...editLessonForm,duration_minutes:e.target.value})}/></label>
                <div className="lesson-editor-actions">
                  <button type="submit" disabled={busy} className="btn primary">Guardar cambios</button>
                  <button type="button" className="btn light" onClick={()=>setEditingLesson(null)}>Cancelar</button>
                </div>
              </form>:
              <div className="lesson-editor-summary">
                <div><strong>{index+1}. {item.title}</strong>
                  <p>{item.description}</p><small>{item.duration_minutes} minutos</small></div>
                <button type="button" className="btn light" onClick={()=>{
                  setEditingLesson(item.id);
                  setEditLessonForm({title:item.title,description:item.description,duration_minutes:item.duration_minutes});
                }}>Editar</button>
              </div>}
          </div>)}
        </div>
      </div>:
      <div className="inline-form"><p>Registra notas para estudiantes matriculados en este curso.</p>{students===null?<Loading/>:!students.length?<div className="mini-note">Todavía no hay estudiantes matriculados.</div>:<><div className="student-preview">{students.map(st=><div key={st.enrollment_id}><span className="tiny-avatar">{initials(st.name)}</span><span>{st.name}<small>{st.completed_lessons} de {st.total_lessons} lecciones</small></span></div>)}</div><form onSubmit={saveGrade}><label>Estudiante<select required value={grade.enrollment_id} onChange={e=>setGrade({...grade,enrollment_id:e.target.value})}><option value="">Selecciona un estudiante</option>{students.map(st=><option key={st.enrollment_id} value={st.enrollment_id}>{st.name}</option>)}</select></label><label>Actividad evaluada<input required minLength={3} value={grade.title} onChange={e=>setGrade({...grade,title:e.target.value})}/></label><div className="form-grid"><label>Nota obtenida<input required type="number" min="0" step="0.01" value={grade.score} onChange={e=>setGrade({...grade,score:e.target.value})}/></label><label>Nota máxima<input required type="number" min="1" step="0.01" value={grade.max_score} onChange={e=>setGrade({...grade,max_score:e.target.value})}/></label></div><button disabled={busy} type="submit" className="btn primary full"><CheckCircle2 size={17}/> Guardar calificación</button></form></>}</div>}
    </div>:<div className="manage-placeholder"><div>📝</div><h3>Elige un curso</h3><p>Selecciona uno de tus cursos para agregar lecciones o asignar calificaciones.</p></div>}</section></div>}
  </>;
}

