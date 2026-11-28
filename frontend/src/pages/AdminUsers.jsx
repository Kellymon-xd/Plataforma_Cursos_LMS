import React, {useState} from 'react';
import {Plus,Users,X,Loader2} from 'lucide-react';
import {post,initials} from '../api';
import {useToast} from '../contexts/AppContexts';
import {PageHeading,Loading,ErrorState,useResource} from '../components/ui';

const initialForm={name:'',email:'',role:'estudiante',password:'',confirm:''};

export default function AdminUsers(){
  const notify=useToast();
  const [refresh,setRefresh]=useState(0);
  const {data,loading,error}=useResource('/admin/users',refresh);
  const [showForm,setShowForm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [form,setForm]=useState({...initialForm});

  async function createUser(event){
    event.preventDefault();
    if(form.password!==form.confirm){notify('Las contraseñas no coinciden.','error');return;}
    setBusy(true);
    try{
      const result=await post('/admin/users',{name:form.name,email:form.email,role:form.role,password:form.password});
      notify(result.message);
      setForm({...initialForm});
      setShowForm(false);
      setRefresh(v=>v+1);
    }catch(err){notify(err.message,'error');}
    finally{setBusy(false);}
  }

  return <>
    <PageHeading eyebrow="ADMINISTRACIÓN ✦" title="Usuarios de la plataforma"
      description="Consulta los perfiles y crea cuentas para estudiantes, docentes y administradores."
      action={<button className="btn primary" onClick={()=>setShowForm(v=>!v)} type="button">
        {showForm?<X size={17}/>:<Plus size={17}/>} {showForm?'Cerrar formulario':'Nuevo usuario'}
      </button>}/>

    {showForm&&<form className="create-form panel" onSubmit={createUser}>
      <div className="panel-heading"><h2>Registrar nuevo usuario</h2><p>Solo los administradores pueden crear cuentas.</p></div>
      <div className="form-grid">
        <label>Nombre completo<input required minLength={3} maxLength={120} autoComplete="name"
          value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej. Laura Pérez"/></label>
        <label>Correo electrónico<input type="email" required maxLength={180} autoComplete="off"
          value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="usuario@ejemplo.com"/></label>
        <label>Rol<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
          <option value="estudiante">Estudiante</option><option value="docente">Docente</option><option value="admin">Administrador</option>
        </select></label>
        <label>Contraseña inicial<input type="password" required minLength={10} maxLength={72} autoComplete="new-password"
          value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Mínimo 10 caracteres"/></label>
        <label>Confirmar contraseña<input type="password" required minLength={10} maxLength={72} autoComplete="new-password"
          value={form.confirm} onChange={e=>setForm({...form,confirm:e.target.value})} placeholder="Repetir contraseña"/></label>
      </div>
      <div className="form-actions"><button type="submit" className="btn primary" disabled={busy}>
        {busy?<Loader2 size={17} className="spin"/>:<Plus size={17}/>} Crear usuario
      </button></div>
    </form>}

    {loading?<Loading/>:error?<ErrorState message={error}/>:
      <div className="user-list">
        {(data?.users||[]).map(u=><div className="user-row" key={u.id}>
          <div className="tiny-avatar">{initials(u.name)}</div>
          <div><strong>{u.name}</strong><span>{u.email}</span></div>
          <span className={'role-tag role-'+u.role}>{u.role}</span>
        </div>)}
        {!data?.users?.length&&<div className="mini-note">Todavía no hay usuarios.</div>}
      </div>}
  </>;
}
