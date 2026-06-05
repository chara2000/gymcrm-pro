'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { crearClienteSupabase } from '@/lib/supabase/cliente';

const supabase = crearClienteSupabase();

// ══════════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════════
const fmt  = (n: any) => {
  const num = typeof n === 'string' ? parseFloat(n) : (Number(n) || 0);
  return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(isNaN(num) ? 0 : num);
};
const pct  = (a: number, b: number) => Math.round((a/(b || 1))*100);
const S    = (obj: any) => ({ style: obj }); // shorthand

// ══════════════════════════════════════════════════════════════════
// DESIGN TOKENS (inline styles object)
// ══════════════════════════════════════════════════════════════════
const T: any = {
  card:   { background:'#111',border:'1px solid #1e1e1e',borderRadius:14,padding:'20px 22px', position: 'relative' },
  cardSm: { background:'#111',border:'1px solid #1e1e1e',borderRadius:12,padding:'14px 16px' },
  row:    { display:'flex',alignItems:'center' },
  col:    { display:'flex',flexDirection:'column' },
  grid2:  { display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 },
  grid3:  { display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14 },
  grid4:  { display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14 },
  h1:     { fontSize:28,fontWeight:700,color:'#f5f5f5',margin:0 },
  h2:     { fontSize:18,fontWeight:700,color:'#f5f5f5',margin:0 },
  h3:     { fontSize:14,fontWeight:600,color:'#f5f5f5',marginBottom:14 },
  sub:    { margin:'4px 0 0',color:'#555',fontSize:13 },
  label:  { fontSize:10,color:'#555',textTransform:'uppercase',letterSpacing:'0.08em' },
  muted:  { fontSize:12,color:'#666' },
  sep:    { borderTop:'1px solid #1a1a1a',margin:'12px 0' },
  btnPrimary: { padding:'8px 18px',background:'#E8FF00',border:'none',borderRadius:10,color:'#000',fontSize:13,fontWeight:700,cursor:'pointer' },
  btnSec:     { padding:'8px 14px',background:'#1a1a1a',border:'1px solid #2a2a2a',borderRadius:10,color:'#888',fontSize:13,cursor:'pointer' },
  input:      { width:'100%',padding:'9px 14px',background:'#111',border:'1px solid #2a2a2a',borderRadius:10,color:'#f5f5f5',fontSize:13,outline:'none',boxSizing:'border-box' },
};

// ══════════════════════════════════════════════════════════════════
// MOCK DATA
// ══════════════════════════════════════════════════════════════════
const MEMBERS = [
  { id: 1, name: 'Andrés Castillo', email: 'andres@email.com', plan: 'Plan VIP', status: 'active', tier: 'elite', avatar: 'AC', color: '#E8FF00', visits: 124, lastVisit: 'Hoy', churn: 5, points: 2850, trainer: 'Carlos Entrenador', phone: '+57 300 123 4567' },
  { id: 2, name: 'Valentina Rojas', email: 'vale@email.com', plan: 'Plan Completo', status: 'active', tier: 'gold', avatar: 'VR', color: '#00FFC2', visits: 82, lastVisit: 'Ayer', churn: 12, points: 1420, trainer: 'Sin asignar', phone: '+57 311 222 3344' },
  { id: 3, name: 'Felipe Mendoza', email: 'felipe@email.com', plan: 'Plan Básico', status: 'inactive', tier: 'silver', avatar: 'FM', color: '#3b82f6', visits: 45, lastVisit: 'hace 15 días', churn: 78, points: 640, trainer: 'Carlos Entrenador', phone: '+57 320 555 0011' }
];

const PAYMENTS = [
  { member: 'Andrés Castillo', amount: 280000, method: 'transferencia', status: 'completed', date: '12/05/2026', plan: 'Mensual VIP' },
  { member: 'Valentina Rojas', amount: 150000, method: 'efectivo', status: 'completed', date: '10/05/2026', plan: 'Mensual Completo' },
  { member: 'Felipe Mendoza', amount: 80000, method: 'tarjeta', status: 'pending', date: '15/05/2026', plan: 'Mensual Básico' }
];

const CAMPAIGNS = [
  { id: 1, name: 'Promo Mayo', status: 'sent', date: '01/05/2026', channel: 'whatsapp', audience: 1284, conversions: 45 },
  { id: 2, name: 'Reto 21 días', status: 'scheduled', date: '20/05/2026', channel: 'email', audience: 850, conversions: 0 }
];

const ACHIEVEMENTS = [
  { id: 1, name: 'Madrugador', desc: 'Asistir antes de las 7:00 AM 10 veces', points: 100, icon: '🌅', earned: 312 },
  { id: 2, name: 'Inmortal', desc: 'Mantener la membresía activa por 12 meses', points: 500, icon: '♾️', earned: 45 },
  { id: 3, name: 'Guerrero', desc: 'Completar 5 clases de HIIT en una semana', points: 250, icon: '⚔️', earned: 128 }
];

const CLASSES_TODAY = [
  { id: 1, time: '06:00', name: 'Yoga Flow', instructor: 'Lucía Paz', room: 'Sala A', intensity: 'low', booked: 18, capacity: 20, color: '#00FFC2' },
  { id: 2, time: '08:00', name: 'HIIT Power', instructor: 'Andrés Ferro', room: 'Sala B', intensity: 'high', booked: 24, capacity: 25, color: '#FF4D00' },
  { id: 3, time: '18:00', name: 'CrossFit', instructor: 'Carlos King', room: 'Sala Principal', intensity: 'elite', booked: 30, capacity: 30, color: '#a855f7' }
];

const STAFF = [
  { id: 1, name: 'Admin Root', role: 'admin', avatar: 'AR', color: '#a855f7', specialties: ['Management'], phone: '+57 300 000 0000', status: 'active', salary: 5000000, commission: 0, classes: 0, clients: 0 },
  { id: 2, name: 'Carlos Entrenador', role: 'trainer', avatar: 'CE', color: '#E8FF00', specialties: ['Powerlifting', 'CrossFit'], phone: '+57 300 111 2222', status: 'active', salary: 2500000, commission: 450000, classes: 12, clients: 8 },
  { id: 3, name: 'Lucía Recepción', role: 'receptionist', avatar: 'LR', color: '#3b82f6', specialties: ['Customer Service'], phone: '+57 300 333 4444', status: 'active', salary: 1800000, commission: 90000, classes: 0, clients: 0 }
];

const PRODUCTS = [
  { id: 1, nombre: 'Proteína Whey 2kg', categoria: 'Suplementos', precio_venta: 240000, stock_actual: 15, stock_minimo: 5 },
  { id: 2, nombre: 'Creatina Monohidratada', categoria: 'Suplementos', precio_venta: 120000, stock_actual: 22, stock_minimo: 8 },
  { id: 3, nombre: 'Toalla PowerFit', categoria: 'Accesorios', precio_venta: 25000, stock_actual: 45, stock_minimo: 10 }
];

const EXERCISES = [
  { id: 1, name: 'Sentadilla Libre', target: 'Cuádriceps', difficulty: 'intermediate', icon: '🦵' },
  { id: 2, name: 'Press de Banca', target: 'Pecho', difficulty: 'intermediate', icon: '💪' },
  { id: 3, name: 'Peso Muerto', target: 'Espalda/Piernas', difficulty: 'advanced', icon: '🔥' }
];

// ══════════════════════════════════════════════════════════════════
// SHARED COMPONENTS
// ══════════════════════════════════════════════════════════════════
function Avatar({ initials, color, size=36 }: any) {
  return <div style={{ width:size,height:size,borderRadius:'50%',background:color+'22',border:`1.5px solid ${color}44`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:size*0.34,fontWeight:700,color,flexShrink:0 }}>{initials}</div>;
}

function Badge({ children, type='default', small=false }: any) {
  const map: any = {
    active:    ['#00FFC222','#00FFC2','#00FFC244'],
    inactive:  ['#FF4D0022','#FF4D00','#FF4D0044'],
    pending:   ['#f59e0b22','#f59e0b','#f59e0b44'],
    completed: ['#00FFC222','#00FFC2','#00FFC244'],
    failed:    ['#FF3B3022','#FF3B30','#FF3B3044'],
    sent:      ['#00FFC222','#00FFC2','#00FFC244'],
    scheduled: ['#3b82f622','#3b82f6','#3b82f644'],
    draft:     ['#ffffff10','#666','#ffffff20'],
    high:      ['#FF4D0022','#FF4D00','#FF4D0044'],
    extreme:   ['#FF3B3022','#FF3B30','#FF3B3044'],
    medium:    ['#f59e0b22','#f59e0b','#f59e0b44'],
    low:       ['#00FFC222','#00FFC2','#00FFC244'],
    ok:        ['#00FFC222','#00FFC2','#00FFC244'],
    out:       ['#FF3B3022','#FF3B30','#FF3B3044'],
    gold:      ['#E8FF0022','#E8FF00','#E8FF0044'],
    silver:    ['#ffffff18','#aaa','#ffffff30'],
    bronze:    ['#f59e0b22','#f59e0b','#f59e0b44'],
    elite:     ['#a855f722','#a855f7','#a855f744'],
    trainer:   ['#E8FF0022','#E8FF00','#E8FF0044'],
    admin:     ['#a855f722','#a855f7','#a855f744'],
    receptionist:['#3b82f622','#3b82f6','#3b82f644'],
    whatsapp:  ['#00FFC222','#00FFC2','#00FFC244'],
    email:     ['#3b82f622','#3b82f6','#3b82f644'],
    sms:       ['#f59e0b22','#f59e0b','#f59e0b44'],
    push:      ['#a855f722','#a855f7','#a855f744'],
    beginner:  ['#00FFC222','#00FFC2','#00FFC244'],
    intermediate:['#f59e0b22','#f59e0b','#f59e0b44'],
    advanced:  ['#a855f722','#a855f7','#a855f744'],
    default:   ['#ffffff10','#888','#ffffff20'],
  };
  const [bg,color,border] = map[type]||map.default;
  return <span style={{ display:'inline-flex',alignItems:'center',padding:small?'1px 6px':'2px 9px',borderRadius:20,fontSize:small?10:11,fontWeight:600,background:bg,color,border:`1px solid ${border}`,letterSpacing:'0.04em',whiteSpace:'nowrap' }}>{children}</span>;
}

function SparkLine({ data, color='#E8FF00', height=36 }: any) {
  const max=Math.max(...data), min=Math.min(...data), w=80, h=height;
  const pts=data.map((v: number,i: number)=>`${(i/(data.length-1))*w},${h-((v-min)/(max-min+1))*(h-4)-2}`);
  const area=`M${pts[0]} ${pts.slice(1).map((p: string)=>`L${p}`).join(' ')} L${w},${h} L0,${h} Z`;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{overflow:'visible'}}><path d={area} fill={color+'18'}/><polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round"/><circle cx={pts[pts.length-1].split(',')[0]} cy={pts[pts.length-1].split(',')[1]} r="3" fill={color}/></svg>;
}

function BarChart({ data, labels, color='#E8FF00', height=90 }: any) {
  const max=Math.max(...data);
  return <div style={{display:'flex',alignItems:'flex-end',gap:6,height}}>{data.map((v: number,i: number)=><div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}><div style={{width:'100%',height:Math.round((v/max)*(height-20)),background:i===data.length-1?color:color+'44',borderRadius:'3px 3px 0 0'}}/><span style={{fontSize:10,color:'#555'}}>{labels[i]}</span></div>)}</div>;
}

function CircleProgress({ pct:p, size=44, color='#E8FF00', label }: any) {
  const r=(size-6)/2, circ=2*Math.PI*r, dash=(p/100)*circ;
  return <div style={{position:'relative',width:size,height:size}}><svg width={size} height={size} style={{transform:'rotate(-90deg)'}}><circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#ffffff10" strokeWidth={4}/><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={4} strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"/></svg><div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,color,fontFamily:'monospace'}}>{label??`${p}%`}</div></div>;
}

function ChurnBar({ score }: any) {
  const color=score<30?'#00FFC2':score<60?'#f59e0b':'#FF3B30';
  return <div style={{display:'flex',alignItems:'center',gap:8}}><div style={{flex:1,height:4,background:'#ffffff10',borderRadius:2,overflow:'hidden'}}><div style={{width:`${score}%`,height:'100%',background:color,borderRadius:2}}/></div><span style={{fontSize:11,color,fontWeight:600,minWidth:28,fontFamily:'monospace'}}>{score}%</span></div>;
}

function KpiCard({ label, value, delta, deltaUp, sparkData, color='#E8FF00', prefix='' }: any) {
  const [disp,setDisp]=useState(0);
  useEffect(()=>{
    const num=parseFloat(String(value).replace(/[^0-9.]/g,''));
    let s=0; const step=num/40;
    const t=setInterval(()=>{ s+=step; if(s>=num){setDisp(num);clearInterval(t);}else setDisp(Math.round(s)); },20);
    return ()=>clearInterval(t);
  },[value]);
  const display=prefix==='$'?fmt(disp).replace('COP','').trim():disp.toLocaleString('es-CO');
  return <div style={{...T.card,display:'flex',flexDirection:'column',gap:12,position:'relative',overflow:'hidden'}}>
    <div style={{position:'absolute',top:0,right:0,width:70,height:70,background:color+'08',borderRadius:'0 14px 0 70px'}}/>
    <span style={T.label}>{label}</span>
    <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between'}}>
      <div>
        <div style={{fontSize:26,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace',lineHeight:1}}>{display}</div>
        {delta&&<div style={{fontSize:12,marginTop:4,color:deltaUp?'#00FFC2':'#FF3B30'}}>{deltaUp?'↑':'↓'} {delta}</div>}
      </div>
      {sparkData&&<SparkLine data={sparkData} color={color}/>}
    </div>
  </div>;
}

function PageHeader({ title, subtitle, actions }: any) {
  return <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:20}}>
    <div><h1 style={T.h1}>{title}</h1>{subtitle&&<p style={T.sub}>{subtitle}</p>}</div>
    {actions&&<div style={{display:'flex',gap:10}}>{actions}</div>}
  </div>;
}

function SectionCard({ title, children, style={} }: any) {
  return <div style={{...T.card,...style}}><div style={T.h3}>{title}</div>{children}</div>;
}

function EmptyState({ icon, title, subtitle }: any) {
  return <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px 20px',gap:12}}>
    <div style={{fontSize:48}}>{icon}</div>
    <div style={{fontSize:16,fontWeight:600,color:'#888'}}>{title}</div>
    {subtitle&&<div style={{fontSize:13,color:'#444',textAlign:'center',maxWidth:280}}>{subtitle}</div>}
  </div>;
}

function Pill({ label, active, color='#E8FF00', onClick }: any) {
  return <button onClick={onClick} style={{padding:'5px 14px',background:active?color+'20':'transparent',border:`1px solid ${active?color+'60':'#2a2a2a'}`,borderRadius:20,color:active?color:'#666',fontSize:12,cursor:'pointer',fontWeight:active?700:400}}>{label}</button>;
}

function Modal({ open, onClose, title, children, width=520 }: any) {
  if(!open) return null;
  return <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',zIndex:100,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={onClose}>
    <div style={{width,background:'#111',borderRadius:16,border:'1px solid #2a2a2a',overflow:'hidden',maxHeight:'90vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 20px',borderBottom:'1px solid #1e1e1e'}}>
        <div style={{fontSize:16,fontWeight:700,color:'#f5f5f5'}}>{title}</div>
        <button onClick={onClose} style={{...T.btnSec,padding:'4px 10px',fontSize:12}}>✕ Cerrar</button>
      </div>
      <div style={{padding:'20px'}}>{children}</div>
    </div>
  </div>;
}

function Tab({ tabs, active, onChange }: any) {
  return <div style={{display:'flex',gap:2,borderBottom:'1px solid #1e1e1e',marginBottom:20}}>
    {tabs.map((t: string)=><button key={t} onClick={()=>onChange(t.toLowerCase())} style={{padding:'10px 16px',background:'none',border:'none',borderBottom:`2px solid ${active===t.toLowerCase()?'#E8FF00':'transparent'}`,color:active===t.toLowerCase()?'#E8FF00':'#555',fontSize:13,cursor:'pointer',fontWeight:active===t.toLowerCase()?700:400,transition:'all 0.15s'}}>{t}</button>)}
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: DASHBOARD
// ══════════════════════════════════════════════════════════════════
function Dashboard({ onMemberClick, data }: any) {
  const { stats, payments } = data;
  return <div style={{...T.col,gap:24}}>
    <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
      <div><h1 style={{...T.h1,fontSize:32,letterSpacing:'-0.02em'}}>Buenos días, Admin 💪</h1><p style={T.sub}>Lunes, 12 de mayo · PowerFit Gym Sede Norte</p></div>
      <div style={{display:'flex',gap:10}}>
        <button style={T.btnSec}>Exportar reporte</button>
        <button style={T.btnPrimary} onClick={()=>onMemberClick({isNew:true})}>+ Nuevo miembro</button>
      </div>
    </div>
    <div style={T.grid4}>
      <KpiCard label="Miembros activos"  value={stats.activeMembers}     delta="3.2% vs mes ant." deltaUp sparkData={[1180,1210,1195,1230,1245,1260,stats.activeMembers]} color="#E8FF00"/>
      <KpiCard label="Ingresos del mes"  value={stats.monthlyRevenue} delta="7.1% vs mes ant." deltaUp sparkData={[14200000, 15800000, 13900000, 16400000, 17100000, 15600000, 18400000]}                      color="#00FFC2" prefix="$"/>
      <KpiCard label="Asistencia hoy"    value={stats.dailyAttendance}                                       sparkData={[168, 210, 187, 245, 229, 158, 72]}                     color="#a855f7"/>
      <KpiCard label="Riesgo abandono"   value={stats.churnRisk}       delta="5 nuevos esta sem."        sparkData={[22,18,25,28,31,33,stats.churnRisk]}               color="#FF4D00"/>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 340px',gap:14}}>
      <div style={T.card}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
          <div><div style={T.h3}>Asistencia semanal</div><div style={T.muted}>Últimos 7 días</div></div>
          <div style={{display:'flex',gap:6}}>{['7D','30D','3M'].map((p: string)=><Pill key={p} label={p} active={p==='7D'}/>)}</div>
        </div>
        <BarChart data={[168, 210, 187, 245, 229, 158, 72]} labels={['L','M','X','J','V','S','D']} color="#E8FF00" height={110}/>
      </div>
      <div style={{...T.card,display:'flex',flexDirection:'column',gap:0}}>
        <div style={{...T.h3,marginBottom:14}}>Clases de hoy</div>
        <div style={{display:'flex',flexDirection:'column',gap:8,overflowY:'auto',maxHeight:190}}>
          {/* Using a few placeholders for classes since we haven't integrated the full classes fetch yet */}
          {[1,2,3].map((i: any)=><div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 10px',background:'#161616',borderRadius:10,border:'1px solid #1e1e1e'}}>
            <div style={{width:3,height:32,borderRadius:2,background:'#E8FF00',flexShrink:0}}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:'flex',alignItems:'center',gap:6}}><span style={{fontSize:12,fontWeight:700,color:'#f5f5f5'}}>{7+i}:00</span><span style={{fontSize:12,color:'#888',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>Clase de Ejemplo</span></div>
              <div style={{display:'flex',alignItems:'center',gap:6,marginTop:3}}><div style={{flex:1,height:3,background:'#ffffff10',borderRadius:2,overflow:'hidden'}}><div style={{width:`60%`,height:'100%',background:'#E8FF0088',borderRadius:2}}/></div><span style={{fontSize:10,color:'#555',fontFamily:'monospace'}}>12/20</span></div>
            </div>
          </div>)}
        </div>
      </div>
    </div>
    <div style={T.grid2}>
      <div style={T.card}>
        <div style={{...T.h3,marginBottom:14}}>Alertas inteligentes</div>
        <div style={{...T.col,gap:10}}>
          {[['🔴','Churn',`${stats.churnRisk} miembros sin asistir +15 días`,'Activar','#FF3B30'],['💳','Pago','12 membresías vencen esta semana','Gestionar','#f59e0b'],['🎂','Cumple','3 miembros cumplen años hoy','Enviar','#a855f7']].map(([icon,type,msg,action,color]: any,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',background:'#161616',borderRadius:10,border:`1px solid ${color}22`}}>
              <span style={{fontSize:16}}>{icon}</span>
              <div style={{flex:1,minWidth:0}}><div style={{...T.label,color,marginBottom:2}}>{type}</div><div style={T.muted}>{msg}</div></div>
              <button style={{padding:'4px 10px',background:color+'20',border:`1px solid ${color}40`,borderRadius:8,color,fontSize:11,cursor:'pointer',whiteSpace:'nowrap'}}>{action}</button>
            </div>
          ))}
        </div>
      </div>
      <div style={T.card}>
        <div style={{...T.h3,marginBottom:14}}>Últimos pagos</div>
        <div style={{...T.col,gap:10}}>
          {payments.slice(0,4).map((p: any, idx: number)=><div key={p.id || idx} style={{display:'flex',alignItems:'center',gap:10}}>
            <Avatar initials="??" color={p.color} size={30}/>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:12,fontWeight:600,color:'#e5e5e5',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.member}</div><div style={T.muted}>{p.plan || 'Plan'} · {p.date}</div></div>
            <div style={{...T.col,alignItems:'flex-end',gap:3}}><span style={{fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{fmt(p.amount).replace('COP','').trim()}</span><Badge type={p.status}>{p.status==='completed'?'Pagado':p.status==='pending'?'Pendiente':'Fallido'}</Badge></div>
          </div>)}
        </div>
      </div>
    </div>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: MEMBERS
// ══════════════════════════════════════════════════════════════════
function MembersList({ onMemberClick, members }: any) {
  const [search,setSearch]=useState(''), [view,setView]=useState('cards');
  const filtered=(members || []).filter((m: any)=>m.name.toLowerCase().includes(search.toLowerCase())||m.plan.toLowerCase().includes(search.toLowerCase()));
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Miembros" subtitle={`${members?.length || 0} miembros registrados`} actions={[<button key="i" style={T.btnSec}>Importar CSV</button>,<button key="n" style={T.btnPrimary} onClick={()=>onMemberClick({isNew:true})}>+ Nuevo miembro</button>]}/>
    <div style={{display:'flex',gap:10,alignItems:'center'}}>
      <div style={{flex:1,position:'relative'}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nombre, plan, código..." style={{...T.input,paddingLeft:36}}/>
        <span style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'#555'}}>🔍</span>
      </div>
      {['Todos','Activos','Riesgo','VIP'].map(f=><Pill key={f} label={f} active={f==='Todos'}/>)}
      <div style={{display:'flex',background:'#111',border:'1px solid #2a2a2a',borderRadius:10,overflow:'hidden'}}>
        {['cards','list'].map(v=><button key={v} onClick={()=>setView(v)} style={{padding:'8px 12px',background:view===v?'#2a2a2a':'transparent',border:'none',color:view===v?'#f5f5f5':'#555',cursor:'pointer',fontSize:14}}>{v==='cards'?'⊞':'☰'}</button>)}
      </div>
    </div>
    {view==='cards'
      ? <div style={T.grid3}>{filtered.map((m: any)=><div key={m.id} onClick={()=>onMemberClick(m)} style={{...T.card,cursor:'pointer',position:'relative',overflow:'hidden'}} onMouseEnter={e=>e.currentTarget.style.borderColor=m.color+'50'} onMouseLeave={e=>e.currentTarget.style.borderColor='#1e1e1e'}>
          <div style={{position:'absolute',top:0,right:0,width:60,height:60,background:m.color+'08',borderRadius:'0 14px 0 60px'}}/>
          <div style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:14}}>
            <Avatar initials={m.avatar} color={m.color} size={42}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:14,fontWeight:700,color:'#f5f5f5',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{m.name}</div>
              <div style={{...T.muted,fontSize:11,marginTop:2}}>{m.email}</div>
              <div style={{display:'flex',gap:6,marginTop:6}}><Badge type={m.tier}>{m.tier.charAt(0).toUpperCase()+m.tier.slice(1)}</Badge><Badge type={m.status}>{m.status==='active' || m.status==='activo' ?'Activo':'Inactivo'}</Badge></div>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:12}}>
            {[['Visitas',m.visits],['Plan',m.plan],['Última',m.lastVisit]].map(([l,v])=><div key={l} style={{background:'#161616',borderRadius:8,padding:'6px 8px',textAlign:'center'}}><div style={{...T.label,marginBottom:2}}>{l}</div><div style={{fontSize:12,fontWeight:600,color:'#ccc'}}>{v}</div></div>)}
          </div>
          <div><div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={T.muted}>Riesgo abandono</span><span style={T.muted}>{m.daysLeft || 0}d restantes</span></div><ChurnBar score={m.churn}/></div>
        </div>)}</div>
      : <div style={{...T.card,padding:0,overflow:'hidden'}}>
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead><tr style={{borderBottom:'1px solid #1e1e1e'}}>{['Miembro','Plan','Estado','Tier','Última visita','Churn',''].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
            <tbody>{filtered.map((m: any)=><tr key={m.id} onClick={()=>onMemberClick(m)} style={{borderBottom:'1px solid #1a1a1a',cursor:'pointer'}} onMouseEnter={e=>e.currentTarget.style.background='#161616'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              <td style={{padding:'12px 16px'}}><div style={{display:'flex',alignItems:'center',gap:10}}><Avatar initials={m.avatar} color={m.color} size={32}/><div><div style={{fontSize:13,fontWeight:600,color:'#e5e5e5'}}>{m.name}</div><div style={T.muted}>{m.email}</div></div></div></td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#ccc'}}>{m.plan}</td>
              <td style={{padding:'12px 16px'}}><Badge type={m.status}>{m.status==='active' || m.status==='activo' ?'Activo':'Inactivo'}</Badge></td>
              <td style={{padding:'12px 16px'}}><Badge type={m.tier}>{m.tier.charAt(0).toUpperCase()+m.tier.slice(1)}</Badge></td>
              <td style={{padding:'12px 16px',fontSize:12,color:'#888'}}>{m.lastVisit}</td>
              <td style={{padding:'12px 16px',width:120}}><ChurnBar score={m.churn}/></td>
              <td style={{padding:'12px 16px'}}><button style={{...T.btnSec,padding:'4px 12px',fontSize:11}}>Ver perfil</button></td>
            </tr>)}</tbody>
          </table>
        </div>}
  </div>;
}

function NewMemberForm({ onBack, onSave }: any) {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', id_number: '', plan: 'Básico' });
  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSave({
      ...formData,
      id: Date.now(),
      status: 'active',
      tier: 'silver',
      avatar: formData.name.split(' ').map(n=>n[0]).join('').toUpperCase(),
      color: '#3b82f6',
      visits: 0,
      lastVisit: 'Recién unido',
      churn: 0,
      joined: 'Hoy'
    });
  };
  return <div style={{...T.col,gap:20}}>
    <button onClick={onBack} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'#555',cursor:'pointer',fontSize:13,padding:0}}>← Volver</button>
    <div style={T.card}>
      <h2 style={{...T.h2,marginBottom:20}}>Registrar nuevo miembro</h2>
      <form onSubmit={handleSubmit} style={{...T.col,gap:16}}>
        <div style={T.grid2}>
          <div><label style={{...T.label,display:'block',marginBottom:6}}>Nombre completo</label><input required value={formData.name} onChange={e=>setFormData({...formData,name:e.target.value})} style={T.input} placeholder="Andrés Castillo"/></div>
          <div><label style={{...T.label,display:'block',marginBottom:6}}>Email</label><input required type="email" value={formData.email} onChange={e=>setFormData({...formData,email:e.target.value})} style={T.input} placeholder="andres@email.com"/></div>
        </div>
        <div style={T.grid2}>
          <div><label style={{...T.label,display:'block',marginBottom:6}}>Teléfono</label><input required value={formData.phone} onChange={e=>setFormData({...formData,phone:e.target.value})} style={T.input} placeholder="+57 300..."/></div>
          <div><label style={{...T.label,display:'block',marginBottom:6}}>Identificación (C.C.)</label><input required value={formData.id_number} onChange={e=>setFormData({...formData,id_number:e.target.value})} style={T.input} placeholder="12345678"/></div>
        </div>
        <div>
          <label style={{...T.label,display:'block',marginBottom:6}}>Plan de membresía</label>
          <select value={formData.plan} onChange={e=>setFormData({...formData,plan:e.target.value})} style={T.input}>
            <option>Básico</option>
            <option>Completo</option>
            <option>VIP</option>
            <option>Anual</option>
          </select>
        </div>
        <div style={{display:'flex',justifyContent:'flex-end',gap:12,marginTop:10}}>
          <button type="button" onClick={onBack} style={T.btnSec}>Cancelar</button>
          <button type="submit" style={T.btnPrimary}>Guardar miembro</button>
        </div>
      </form>
    </div>
  </div>;
}

function MemberProfile({ member, onBack }: any) {
  const [tab,setTab]=useState('resumen');
  const heatmap=Array.from({length:35},(_,i)=>({count:Math.random()>0.5?Math.floor(Math.random()*4):0}));
  return <div style={{...T.col,gap:20}}>
    <button onClick={onBack} style={{display:'flex',alignItems:'center',gap:8,background:'none',border:'none',color:'#555',cursor:'pointer',fontSize:13,padding:0}}>← Volver a miembros</button>
    <div style={{...T.card,position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',top:0,right:0,width:200,height:200,background:member.color+'06',borderRadius:'0 14px 0 200px'}}/>
      <div style={{display:'grid',gridTemplateColumns:'auto 1fr auto',gap:20,alignItems:'start'}}>
        <Avatar initials={member.avatar} color={member.color} size={72}/>
        <div>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
            <h2 style={{...T.h2,fontSize:22}}>{member.name}</h2>
            <Badge type={member.tier}>{member.tier.charAt(0).toUpperCase()+member.tier.slice(1)}</Badge>
            <Badge type={member.status}>{member.status==='active'?'Activo':'Inactivo'}</Badge>
          </div>
          <div style={{display:'flex',gap:16,fontSize:12,color:'#666'}}><span>📧 {member.email}</span><span>📱 {member.phone}</span><span>🏋️ {member.trainer}</span></div>
          <div style={{display:'flex',gap:8,marginTop:10}}>
            {['Registrar visita','Enviar mensaje','Nueva venta','Editar'].map((a,i)=><button key={a} style={i===0?T.btnPrimary:{...T.btnSec,fontSize:12}}>{a}</button>)}
          </div>
        </div>
        <div style={{background:'#161616',borderRadius:12,padding:'16px 20px',border:`1px solid ${member.color}30`,minWidth:180}}>
          <div style={{...T.label,marginBottom:4}}>Plan activo</div>
          <div style={{fontSize:18,fontWeight:700,color:member.color,marginBottom:4}}>{member.plan}</div>
          <div style={{fontSize:12,color:'#666',marginBottom:12}}>{member.daysLeft} días restantes</div>
          <div style={{width:'100%',height:4,background:'#ffffff10',borderRadius:2,overflow:'hidden',marginBottom:12}}><div style={{width:`${pct(member.daysLeft,30)}%`,height:'100%',background:member.color,borderRadius:2}}/></div>
          <button style={{...T.btnPrimary,width:'100%',fontSize:12}}>Renovar plan</button>
        </div>
      </div>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10}}>
      {[['🏃 Visitas totales',member.visits*8,''],['📅 Este mes',member.visits,'visitas'],['🎯 Puntos',member.points.toLocaleString('es-CO'),'pts'],['⚡ Objetivo',member.goal,''],['📆 Miembro desde',member.joined,'']].map(([l,v,u])=><div key={l} style={T.cardSm}><div style={{...T.label,marginBottom:6}}>{l}</div><div style={{fontSize:18,fontWeight:700,color:'#f5f5f5'}}>{v} <span style={{fontSize:11,color:'#555',fontWeight:400}}>{u}</span></div></div>)}
    </div>
    <div>
      <Tab tabs={['Resumen','Asistencia','Rutinas','Medidas','Pagos','Notas']} active={tab} onChange={setTab}/>
      {tab==='resumen'&&<div style={T.grid2}>
        <div style={T.card}><div style={T.h3}>Actividad reciente</div><div style={{...T.col,gap:0}}>
          {[['✅','Asistió a CrossFit','hoy 07:15','#00FFC2'],['📋','Nueva rutina asignada','ayer','#E8FF00'],['💳','Pago recibido $280,000','hace 3 días','#00FFC2'],['🏆','Logro: 30 visitas desbloqueado','hace 5 días','#a855f7'],['📏','Medidas actualizadas','hace 1 semana','#3b82f6']].map(([icon,msg,time,color]: any,i)=>(
            <div key={i} style={{display:'flex',gap:10,paddingBottom:12,marginBottom:12,borderBottom:i<4?'1px solid #1a1a1a':'none'}}>
              <div style={{width:28,height:28,borderRadius:'50%',background:color+'20',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}}>{icon}</div>
              <div><div style={{fontSize:12,color:'#ccc'}}>{msg}</div><div style={{...T.muted,fontSize:11,marginTop:2}}>{time}</div></div>
            </div>
          ))}
        </div></div>
        <div style={T.card}><div style={T.h3}>Heatmap de asistencia</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4}}>
            {heatmap.map((d: any,i: number)=><div key={i} style={{aspectRatio:'1',borderRadius:3,background:d.count===0?'#1e1e1e':d.count===1?'#E8FF0030':d.count===2?'#E8FF0070':'#E8FF00'}}/>)}
          </div>
          <div style={{display:'flex',gap:6,marginTop:10,alignItems:'center'}}><span style={{fontSize:10,color:'#555'}}>Menos</span>{['#1e1e1e','#E8FF0030','#E8FF0070','#E8FF00'].map((c,i)=><div key={i} style={{width:12,height:12,borderRadius:2,background:c}}/>)}<span style={{fontSize:10,color:'#555'}}>Más</span></div>
        </div>
      </div>}
      {tab==='medidas'&&<div style={T.grid3}>
        {[['Peso','78.4','kg','#00FFC2','-3.6kg'],['Grasa corporal','18.2','%','#E8FF00','-3.9%'],['Masa muscular','62.1','kg','#a855f7','+3.7kg'],['IMC','24.1','','#3b82f6','-1.2'],['Cintura','82','cm','#f59e0b','-6cm'],['Bíceps','37','cm','#FF4D00','+3cm']].map(([l,v,u,c,d]: any)=>(
          <div key={l} style={{...T.cardSm,display:'flex',alignItems:'center',gap:14}}><CircleProgress pct={75} size={52} color={c} label={v}/><div><div style={{...T.label,marginBottom:2}}>{l}</div><div style={{fontSize:20,fontWeight:700,color:'#f5f5f5'}}>{v}<span style={{fontSize:12,color:'#555',fontWeight:400}}>{u}</span></div><div style={{fontSize:11,color:d.startsWith('+')?'#a855f7':'#00FFC2',marginTop:2}}>{d} vs inicio</div></div></div>
        ))}
      </div>}
      {tab==='pagos'&&<div style={{...T.card,padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid #1e1e1e'}}>{['Plan','Monto','Método','Estado','Fecha',''].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
          <tbody>{PAYMENTS.filter(p=>p.member===member.name).concat(PAYMENTS).slice(0,5).map((p,i)=><tr key={i} style={{borderBottom:'1px solid #1a1a1a'}}>
            <td style={{padding:'10px 16px',fontSize:12,color:'#ccc'}}>{p.plan}</td>
            <td style={{padding:'10px 16px',fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{fmt(p.amount).replace('COP','').trim()}</td>
            <td style={{padding:'10px 16px'}}><Badge>{p.method}</Badge></td>
            <td style={{padding:'10px 16px'}}><Badge type={p.status}>{p.status==='completed'?'Pagado':p.status==='pending'?'Pendiente':'Fallido'}</Badge></td>
            <td style={{padding:'10px 16px',fontSize:11,color:'#555'}}>{p.date}</td>
            <td style={{padding:'10px 16px'}}><button style={{...T.btnSec,padding:'4px 8px',fontSize:10}}>📄 Factura</button></td>
          </tr>)}</tbody>
        </table>
      </div>}
      {tab==='rutinas'&&<div style={{...T.col,gap:14}}>
        <div style={{display:'flex',justifyContent:'flex-end'}}><button style={T.btnPrimary}>+ Nueva rutina</button></div>
        {[{name:'Hipertrofia Semana 3',trainer:'Carlos M.',weeks:4,status:'active',exercises:8},{name:'Cardio Progresivo',trainer:'Carlos M.',weeks:6,status:'completed',exercises:5}].map((r,i)=><div key={i} style={{...T.card,display:'flex',alignItems:'center',gap:16}}>
          <div style={{width:44,height:44,background:'#E8FF0020',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>💪</div>
          <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:'#f5f5f5'}}>{r.name}</div><div style={T.muted}>{r.trainer} · {r.weeks} semanas · {r.exercises} ejercicios</div></div>
          <Badge type={r.status==='active'?'active':'default'}>{r.status==='active'?'Activo':'Completado'}</Badge>
          <button style={T.btnSec}>Ver detalle</button>
        </div>)}
      </div>}
      {tab==='notas'&&<div style={T.card}>
        <textarea defaultValue="Miembro muy comprometido. Prefiere sesiones de la mañana. Tiene leve molestia en rodilla derecha, evitar sentadillas profundas por 2 semanas. Siguiente evaluación: 1 jun 2025." style={{...T.input,height:120,resize:'vertical',lineHeight:1.6}}/>
        <div style={{display:'flex',justifyContent:'flex-end',marginTop:12}}><button style={T.btnPrimary}>Guardar nota</button></div>
      </div>}
      {tab==='asistencia'&&<div style={T.card}><BarChart data={[12,18,15,22,19,24,17,20,22,25,18,28]} labels={['E','F','M','A','M','J','J','A','S','O','N','D']} color="#E8FF00" height={130}/><div style={{...T.muted,marginTop:12,textAlign:'center'}}>Asistencias mensuales 2025</div></div>}
    </div>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: CLASSES
// ══════════════════════════════════════════════════════════════════
function ClassesView() {
  const [sel,setSel]=useState<any>(null), [view,setView]=useState('week');
  const weekDays=['Lun 12','Mar 13','Mié 14','Jue 15','Vie 16','Sáb 17','Dom 18'];
  const hours=['06:00','07:00','08:00','09:00','10:00','11:00','12:00','17:00','18:00','19:00','20:00'];
  const classMap: any={'07:00-0':{name:'Spinning',color:'#E8FF00',instructor:'Carlos M.',booked:18,cap:20,intensity:'high'},'09:00-1':{name:'Yoga',color:'#00FFC2',instructor:'Laura P.',booked:12,cap:15,intensity:'low'},'11:00-2':{name:'CrossFit',color:'#FF4D00',instructor:'Marco D.',booked:12,cap:12,intensity:'extreme'},'11:00-3':{name:'Pilates',color:'#3b82f6',instructor:'Laura P.',booked:8,cap:12,intensity:'medium'},'17:00-4':{name:'Zumba',color:'#a855f7',instructor:'Sofía R.',booked:8,cap:25,intensity:'medium'},'18:00-0':{name:'Spinning',color:'#E8FF00',instructor:'Carlos M.',booked:20,cap:20,intensity:'high'},'18:00-4':{name:'Boxing',color:'#f59e0b',instructor:'Marco D.',booked:10,cap:10,intensity:'high'},'19:00-1':{name:'Yoga',color:'#00FFC2',instructor:'Laura P.',booked:9,cap:15,intensity:'low'},'19:00-3':{name:'Pilates',color:'#3b82f6',instructor:'Sofía R.',booked:5,cap:12,intensity:'medium'}};
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Clases" subtitle="Semana 12–18 de mayo" actions={[
      <div key="v" style={{display:'flex',background:'#111',border:'1px solid #2a2a2a',borderRadius:10,overflow:'hidden'}}>{['week','list'].map(v=><button key={v} onClick={()=>setView(v)} style={{padding:'8px 14px',background:view===v?'#2a2a2a':'transparent',border:'none',color:view===v?'#f5f5f5':'#555',cursor:'pointer',fontSize:12}}>{v==='week'?'Semana':'Lista'}</button>)}</div>,
      <button key="p" style={T.btnSec}>← Anterior</button>,
      <button key="n" style={T.btnSec}>Siguiente →</button>,
      <button key="add" style={T.btnPrimary}>+ Nueva clase</button>
    ]}/>
    {view==='week'
      ? <div style={{...T.card,padding:0,overflow:'hidden'}}>
          <div style={{display:'grid',gridTemplateColumns:'64px repeat(7,1fr)',borderBottom:'1px solid #1e1e1e'}}>
            <div style={{padding:'12px 8px',borderRight:'1px solid #1e1e1e'}}/>
            {weekDays.map((d,i)=><div key={d} style={{padding:'12px 8px',textAlign:'center',borderRight:i<6?'1px solid #1e1e1e':'none'}}><div style={{...T.label,marginBottom:2}}>{d.split(' ')[0].toUpperCase()}</div><div style={{fontSize:16,fontWeight:i===0?700:400,color:i===0?'#E8FF00':'#888'}}>{d.split(' ')[1]}</div></div>)}
          </div>
          {hours.map(h=><div key={h} style={{display:'grid',gridTemplateColumns:'64px repeat(7,1fr)',borderBottom:'1px solid #0a0a0a',minHeight:52}}>
            <div style={{padding:'8px',borderRight:'1px solid #1e1e1e',display:'flex',alignItems:'flex-start'}}><span style={{fontSize:10,color:'#444',fontFamily:'monospace'}}>{h}</span></div>
            {[0,1,2,3,4,5,6].map(d=>{const key=`${h}-${d}`; const cls=classMap[key];return <div key={d} onClick={()=>cls&&setSel(cls)} style={{borderRight:d<6?'1px solid #0a0a0a':'none',padding:4,cursor:cls?'pointer':'default'}}>
              {cls&&<div style={{background:cls.color+'18',border:`1px solid ${cls.color}40`,borderLeft:`3px solid ${cls.color}`,borderRadius:6,padding:'4px 6px',height:'100%'}} onMouseEnter={e=>e.currentTarget.style.background=cls.color+'28'} onMouseLeave={e=>e.currentTarget.style.background=cls.color+'18'}>
                <div style={{fontSize:11,fontWeight:700,color:cls.color,lineHeight:1.2}}>{cls.name}</div>
                <div style={{fontSize:10,color:'#666',marginTop:1}}>{cls.booked}/{cls.cap}</div>
              </div>}
            </div>;})}
          </div>)}
        </div>
      : <div style={{...T.col,gap:10}}>
          {CLASSES_TODAY.map((c: any)=><div key={c.id} style={{...T.card,display:'flex',alignItems:'center',gap:16}}>
            <div style={{width:4,height:50,borderRadius:2,background:c.color,flexShrink:0}}/>
            <div style={{width:60,textAlign:'center'}}><div style={{fontSize:18,fontWeight:700,color:'#f5f5f5'}}>{c.time}</div></div>
            <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:'#f5f5f5'}}>{c.name}</div><div style={T.muted}>{c.instructor} · {c.room}</div></div>
            <Badge type={c.intensity}>{c.intensity}</Badge>
            <div style={{...T.col,alignItems:'flex-end',gap:4}}><span style={{fontSize:14,fontWeight:700,color:c.color,fontFamily:'monospace'}}>{c.booked}/{c.capacity}</span><div style={{width:80,height:4,background:'#ffffff10',borderRadius:2,overflow:'hidden'}}><div style={{width:`${pct(c.booked,c.capacity)}%`,height:'100%',background:c.color}}/></div></div>
            <button style={T.btnSec}>Check-in</button>
          </div>)}
        </div>}
    {sel&&<div style={{...T.card,border:`1px solid ${sel.color}40`}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}><div style={{width:4,height:40,background:sel.color,borderRadius:2}}/><div><div style={{fontSize:18,fontWeight:700,color:'#f5f5f5'}}>{sel.name}</div><div style={T.muted}>{sel.instructor} · <Badge type={sel.intensity}>{sel.intensity}</Badge></div></div></div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}><CircleProgress pct={pct(sel.booked,sel.cap)} size={48} color={sel.color}/><div style={{textAlign:'right'}}><div style={{fontSize:18,fontWeight:700,color:sel.color,fontFamily:'monospace'}}>{sel.booked}/{sel.cap}</div><div style={{...T.label}}>inscritos</div></div><button onClick={()=>setSel(null)} style={T.btnSec}>Cerrar</button></div>
      </div>
    </div>}
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: PAYMENTS
// ══════════════════════════════════════════════════════════════════
function PaymentsView({ payments }: any) {
  const [filter,setFilter]=useState('todos');
  const filtered=(payments || []).filter((p: any)=>filter==='todos'||p.status===filter||p.status.includes(filter));
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Pagos" subtitle="Resumen financiero · Mayo 2025" actions={[<button key="e" style={T.btnSec}>Exportar</button>,<button key="n" style={T.btnPrimary}>+ Registrar pago</button>]}/>
    <div style={T.grid4}>
      <KpiCard label="Ingresos hoy"      value={1430000}  color="#00FFC2" prefix="$" sparkData={[980000,1200000,1100000,1350000,1430000,1200000,1430000]}/>
      <KpiCard label="Ingresos del mes"  value={18400000} color="#E8FF00" prefix="$" delta="7.1% vs abril" deltaUp sparkData={[14200000, 15800000, 13900000, 16400000, 17100000, 15600000, 18400000]}/>
      <KpiCard label="Pagos pendientes"  value={12}       color="#f59e0b" sparkData={[8,11,9,14,10,13,12]}/>
      <KpiCard label="Morosos 30+ días"  value={7}        color="#FF4D00" sparkData={[3,4,5,6,6,7,7]}/>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:14}}>
      <div style={{...T.card,padding:0,overflow:'hidden'}}>
        <div style={{padding:'16px 20px',borderBottom:'1px solid #1e1e1e',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={T.h3}>Historial de pagos</div>
          <div style={{display:'flex',gap:6}}>{[['todos','Todos'],['completed','Completados'],['pending','Pendientes'],['failed','Fallidos']].map(([v,l])=><Pill key={v} label={l} active={filter===v} onClick={()=>setFilter(v)}/>)}</div>
        </div>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid #1a1a1a'}}>{['Miembro','Plan','Monto','Método','Estado','Fecha',''].map(h=><th key={h} style={{padding:'10px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
          <tbody>{filtered.map((p: any)=><tr key={p.id} style={{borderBottom:'1px solid #0e0e0e'}} onMouseEnter={e=>e.currentTarget.style.background='#161616'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
            <td style={{padding:'12px 16px'}}><div style={{display:'flex',alignItems:'center',gap:8}}><Avatar initials={p.avatar} color={p.color} size={28}/><span style={{fontSize:12,fontWeight:600,color:'#e5e5e5'}}>{p.member}</span></div></td>
            <td style={{padding:'12px 16px',fontSize:12,color:'#888'}}>{p.plan}</td>
            <td style={{padding:'12px 16px',fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{fmt(p.amount).replace('COP','').trim()}</td>
            <td style={{padding:'12px 16px'}}><Badge>{p.method}</Badge></td>
            <td style={{padding:'12px 16px'}}><Badge type={p.status}>{p.status==='completed'?'Completado':p.status==='pending'?'Pendiente':'Fallido'}</Badge></td>
            <td style={{padding:'12px 16px',fontSize:11,color:'#555'}}>{p.date}</td>
            <td style={{padding:'12px 16px'}}><button style={{...T.btnSec,padding:'4px 8px',fontSize:10}}>📄</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div style={{...T.col,gap:14}}>
        <div style={T.card}><div style={T.h3}>Por método de pago</div>
          {[['Nequi',38,6990000,'#a855f7'],['Tarjeta',30,5520000,'#3b82f6'],['Efectivo',18,3310000,'#E8FF00'],['Wompi',9,1650000,'#00FFC2'],['Transferencia',5,920000,'#f59e0b']].map(([m,p,a,c]: any)=><div key={m} style={{marginBottom:12}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={{fontSize:12,color:'#ccc'}}>{m}</span><span style={{fontSize:12,color:'#888',fontFamily:'monospace'}}>{fmt(a).replace('COP','').trim()}</span></div>
            <div style={{width:'100%',height:6,background:'#1e1e1e',borderRadius:3,overflow:'hidden'}}><div style={{width:`${p*2}%`,height:'100%',background:c,borderRadius:3}}/></div>
            <div style={{fontSize:10,color:'#444',marginTop:2}}>{p}%</div>
          </div>)}
        </div>
        <div style={T.card}><div style={T.h3}>Planes activos</div>
          {[['VIP',312,'#FF4D00'],['Completo',489,'#E8FF00'],['Básico',347,'#3b82f6'],['Anual',136,'#00FFC2']].map(([pl,n,c]: any)=><div key={pl} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #1a1a1a'}}><div style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:8,height:8,borderRadius:2,background:c}}/><span style={{fontSize:12,color:'#ccc'}}>{pl}</span></div><span style={{fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{n}</span></div>)}
        </div>
      </div>
    </div>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: TRAINING (Entrenamiento)
// ══════════════════════════════════════════════════════════════════
function TrainingView({ exercises, members }: any) {
  const [tab,setTab]=useState('rutinas'), [selEx,setSelEx]=useState<any>(null), [showBuilder,setShowBuilder]=useState(false);
  const ROUTINES=[{id:1,member:'Valentina Ríos',avatar:'VR',color:'#E8FF00',name:'Hipertrofia Fase 2',weeks:6,week:3,exercises:9,status:'active',trainer:'Carlos M.'},{id:2,member:'Andrés Castillo',avatar:'AC',color:'#a855f7',name:'Fuerza Máxima',weeks:8,week:6,exercises:7,status:'active',trainer:'Carlos M.'},{id:3,member:'Felipe Vargas',avatar:'FV',color:'#f59e0b',name:'Pérdida de Grasa',weeks:4,week:4,exercises:11,status:'active',trainer:'Marco D.'},{id:4,member:'Sebastián Torres',avatar:'ST',color:'#00FFC2',name:'Resistencia Cardio',weeks:6,week:1,exercises:8,status:'active',trainer:'Laura P.'}];
  const diffColor: any={beginner:'beginner',intermediate:'medium',advanced:'high'};
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Entrenamiento" subtitle="Rutinas y seguimiento de miembros" actions={[<button key="n" style={T.btnPrimary} onClick={()=>setShowBuilder(true)}>+ Nueva rutina</button>]}/>
    <Tab tabs={['Rutinas','Ejercicios','Progreso','Nutrición']} active={tab} onChange={setTab}/>
    {tab==='rutinas'&&<div style={{...T.col,gap:14}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:14}}>
        {ROUTINES.map(r=><div key={r.id} style={T.card}>
          <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:14}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}><Avatar initials={r.avatar} color={r.color} size={36}/><div><div style={{fontSize:13,fontWeight:700,color:'#f5f5f5'}}>{r.member}</div><div style={T.muted}>{r.name}</div></div></div>
            <Badge type="active">Activa</Badge>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:14}}>
            {[['Semana',`${r.week}/${r.weeks}`],['Ejercicios',r.exercises],['Entrenador',r.trainer]].map(([l,v])=><div key={l} style={{background:'#161616',borderRadius:8,padding:'6px 8px',textAlign:'center'}}><div style={T.label}>{l}</div><div style={{fontSize:12,fontWeight:600,color:'#ccc',marginTop:2}}>{v}</div></div>)}
          </div>
          <div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={T.muted}>Progreso</span><span style={T.muted}>{pct(r.week,r.weeks)}%</span></div>
            <div style={{height:6,background:'#1e1e1e',borderRadius:3,overflow:'hidden'}}><div style={{width:`${pct(r.week,r.weeks)}%`,height:'100%',background:r.color,borderRadius:3}}/></div>
          </div>
          <div style={{display:'flex',gap:8,marginTop:14}}><button style={{...T.btnSec,flex:1,fontSize:12}}>Ver rutina</button><button style={{...T.btnSec,fontSize:12}}>📋 Registrar sesión</button></div>
        </div>)}
      </div>
    </div>}
    {tab==='ejercicios'&&<div style={{...T.col,gap:14}}>
      <div style={{display:'flex',gap:10}}>
        <div style={{flex:1,position:'relative'}}><input placeholder="Buscar ejercicios..." style={{...T.input,paddingLeft:36}}/><span style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'#555'}}>🔍</span></div>
        {['Todos','Pecho','Espalda','Piernas','Hombros','Core'].map(g=><Pill key={g} label={g} active={g==='Todos'}/>)}
        <button style={T.btnPrimary}>+ Agregar ejercicio</button>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:14}}>
        {(exercises || []).map((ex: any)=><div key={ex.id} onClick={()=>setSelEx(ex)} style={{...T.card,cursor:'pointer',display:'flex',alignItems:'center',gap:14}} onMouseEnter={e=>e.currentTarget.style.borderColor='#E8FF0030'} onMouseLeave={e=>e.currentTarget.style.borderColor='#1e1e1e'}>
          <div style={{width:44,height:44,background:'#E8FF0015',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>🏋️</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,fontWeight:600,color:'#f5f5f5',marginBottom:4}}>{ex.nombre}</div>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              {(ex.grupo_muscular || []).map((m: any)=><Badge key={m} small>{m}</Badge>)}
              <Badge type={diffColor[ex.dificultad]||'medium'} small>{ex.dificultad}</Badge>
            </div>
          </div>
          <div style={{...T.col,alignItems:'flex-end',gap:4}}><div style={{fontSize:10,color:'#555'}}>{ex.equipamiento?.join(', ')}</div>{ex.url_video&&<span style={{fontSize:10,color:'#3b82f6'}}>▶ Video</span>}</div>
        </div>)}
      </div>
      {selEx&&<div style={{...T.card,border:'1px solid #E8FF0040'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
          <div style={{fontSize:16,fontWeight:700,color:'#f5f5f5'}}>{selEx.nombre}</div>
          <button onClick={()=>setSelEx(null)} style={T.btnSec}>✕</button>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14}}>
          {[['Músculo',selEx.grupo_muscular?.join(', ')],['Equipamiento',selEx.equipamiento?.join(', ')],['Dificultad',selEx.dificultad]].map(([l,v]: any)=><div key={l}><div style={T.label}>{l}</div><div style={{fontSize:13,color:'#ccc',marginTop:4}}>{v}</div></div>)}
        </div>
      </div>}
    </div>}
    {tab==='progreso'&&<div style={T.grid2}>
      <div style={T.card}><div style={T.h3}>Progreso de fuerza — Valentina Ríos</div>
        {[['Sentadilla',80,95,'#E8FF00'],['Press banca',50,62,'#00FFC2'],['Peso muerto',90,110,'#a855f7'],['Dominadas',8,12,'#FF4D00']].map(([ex,ini,cur,c]: any)=><div key={ex} style={{marginBottom:14}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span style={{fontSize:12,color:'#ccc'}}>{ex}</span><span style={{fontSize:13,fontWeight:700,color:c,fontFamily:'monospace'}}>{ini}→{cur} kg</span></div>
          <div style={{position:'relative',height:6,background:'#1e1e1e',borderRadius:3,overflow:'hidden'}}><div style={{position:'absolute',top:0,left:0,width:`${pct(ini,120)*100/100}%`,height:'100%',background:'#333',borderRadius:3}}/><div style={{position:'absolute',top:0,left:0,width:`${pct(cur,120)*100/100}%`,height:'100%',background:c,borderRadius:3}}/></div>
          <div style={{display:'flex',justifyContent:'space-between',marginTop:3}}><span style={{fontSize:10,color:'#444'}}>Inicio: {ini}kg</span><span style={{fontSize:10,color:c}}>+{cur-ini}kg ↑</span></div>
        </div>)}
      </div>
      <div style={T.card}><div style={T.h3}>Sesiones registradas — Mayo</div><BarChart data={[4,5,3,6,5,4,6,5,4,5,6,4,5,6,3,5,4,6,5,4,5,6,4,5,6,4,5,6,3,5,4]} labels={Array.from({length:31},(_,i)=>`${i+1}`)} color="#00FFC2" height={130}/></div>
      <div style={{...T.card,...T.grid2,gap:10}}>
        {[['Sesiones este mes','18','⚡','#E8FF00'],['Tiempo promedio','52 min','⏱','#00FFC2'],['RPE promedio','7.2/10','💪','#a855f7'],['Racha actual','6 días','🔥','#FF4D00']].map(([l,v,icon,c])=><div key={l} style={T.cardSm}><div style={{fontSize:20,marginBottom:6}}>{icon}</div><div style={T.label}>{l}</div><div style={{fontSize:20,fontWeight:700,color:c,marginTop:4,fontFamily:'monospace'}}>{v}</div></div>)}
      </div>
    </div>}
    {tab==='nutrición'&&<div style={T.grid2}>
      <div style={T.card}><div style={T.h3}>Plan nutricional (Próximamente)</div></div>
    </div>}
  </div>;
}


function InventoryView({ products }: any) {
  const [tab,setTab]=useState('inventario'), [cart,setCart]=useState<any[]>([]), [showPos,setShowPos]=useState(false);
  const addToCart=(p: any)=>setCart(c=>{
    const ex=c.find(i=>i.id===p.id);
    return ex?c.map(i=>i.id===p.id?{...i,qty:i.qty+1}:i):[...c,{...p,qty:1}];
  });
  const removeFromCart=(id: any)=>setCart(c=>c.filter(i=>i.id!==id));
  const total=cart.reduce((s,i)=>s+(i.precio_venta || 0)*i.qty,0);
  const lowStock=(products || []).filter((p:any)=>(p.stock_actual || 0)<=(p.stock_minimo || 0)&&(p.stock_actual || 0)>0);
  const outStock=(products || []).filter((p:any)=>(p.stock_actual || 0)===0);
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Inventario & POS" subtitle="Gestión de productos y ventas" actions={[<button key="pos" style={{...T.btnPrimary}} onClick={()=>setShowPos(true)}>🛒 Punto de venta</button>,<button key="n" style={T.btnSec}>+ Nuevo producto</button>]}/>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14}}>
      <KpiCard label="Productos activos" value={(products || []).filter((p:any)=>(p.stock_actual || 0)>0).length} color="#E8FF00" sparkData={[28,30,29,31,30,28,30]}/>
      <KpiCard label="Ventas hoy"         value={485000}  color="#00FFC2" prefix="$" sparkData={[320000,410000,380000,450000,420000,390000,485000]}/>
      <KpiCard label="Stock bajo"         value={lowStock.length} color="#f59e0b" sparkData={[1,2,1,3,2,3,2]}/>
      <KpiCard label="Sin stock"          value={outStock.length} color="#FF4D00" sparkData={[0,0,1,0,1,1,1]}/>
    </div>
    <Tab tabs={['Inventario','Ventas','Categorías']} active={tab} onChange={setTab}/>
    {tab==='inventario'&&<div>
      {(lowStock.length>0||outStock.length>0)&&<div style={{display:'flex',gap:10,marginBottom:14}}>
        {outStock.length>0&&<div style={{flex:1,padding:'12px 16px',background:'#FF3B3015',border:'1px solid #FF3B3040',borderRadius:10,display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:16}}>🔴</span><span style={{fontSize:12,color:'#FF3B30'}}>Sin stock: {outStock.map((p:any)=>p.nombre).join(', ')}</span></div>}
        {lowStock.length>0&&<div style={{flex:1,padding:'12px 16px',background:'#f59e0b15',border:'1px solid #f59e0b40',borderRadius:10,display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:16}}>⚠️</span><span style={{fontSize:12,color:'#f59e0b'}}>Stock bajo: {lowStock.map((p:any)=>p.nombre).join(', ')}</span></div>}
      </div>}
      <div style={{...T.card,padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid #1e1e1e'}}>{['Producto','Categoría','Precio','Costo','Stock','Margen','Estado',''].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
          <tbody>{(products || []).map((p:any)=><tr key={p.id} style={{borderBottom:'1px solid #0e0e0e'}} onMouseEnter={e=>e.currentTarget.style.background='#161616'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
            <td style={{padding:'12px 16px'}}><div style={{display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:22}}>{p.url_imagen || '📦'}</span><div><div style={{fontSize:13,fontWeight:600,color:'#e5e5e5'}}>{p.nombre}</div><div style={{...T.muted,fontSize:11}}>{p.sku}</div></div></div></td>
            <td style={{padding:'12px 16px'}}><Badge>{p.categoria}</Badge></td>
            <td style={{padding:'12px 16px',fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{fmt(p.precio_venta).replace('COP','').trim()}</td>
            <td style={{padding:'12px 16px',fontSize:12,color:'#888',fontFamily:'monospace'}}>{fmt(p.precio_costo).replace('COP','').trim()}</td>
            <td style={{padding:'12px 16px'}}><span style={{fontSize:14,fontWeight:700,color:(p.stock_actual || 0)===0?'#FF3B30':(p.stock_actual || 0)<=(p.stock_minimo || 0)?'#f59e0b':'#f5f5f5',fontFamily:'monospace'}}>{p.stock_actual}</span></td>
            <td style={{padding:'12px 16px',fontSize:12,color:'#00FFC2',fontFamily:'monospace'}}>{Math.round(((p.precio_venta-p.precio_costo)/(p.precio_venta || 1))*100)}%</td>
            <td style={{padding:'12px 16px'}}><Badge type={(p.stock_actual || 0)===0?'out':(p.stock_actual || 0)<=(p.stock_minimo || 0)?'low':'ok'}>{(p.stock_actual || 0)===0?'Sin stock':(p.stock_actual || 0)<=(p.stock_minimo || 0)?'Stock bajo':'OK'}</Badge></td>
            <td style={{padding:'12px 16px'}}><button onClick={()=>addToCart(p)} style={{...T.btnSec,padding:'4px 10px',fontSize:11}}>+ Agregar</button></td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>}
    {tab==='ventas'&&<div style={T.col}><div style={T.grid2}>
      <div style={T.card}><div style={T.h3}>Ventas del mes</div><BarChart data={[210000,340000,280000,420000,380000,450000,320000]} labels={['L','M','X','J','V','S','D']} color="#00FFC2" height={100}/></div>
      <div style={T.card}><div style={T.h3}>Más vendidos</div><div style={{...T.col,gap:8}}>{(products || []).slice(0,5).map((p:any,i:number)=><div key={p.id} style={{display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:20,width:28,textAlign:'center'}}>{p.url_imagen || '📦'}</span><div style={{flex:1}}><div style={{fontSize:12,fontWeight:600,color:'#e5e5e5'}}>{p.nombre}</div><div style={{width:'100%',height:3,background:'#1e1e1e',borderRadius:2,marginTop:4,overflow:'hidden'}}><div style={{width:`${(5-i)*20}%`,height:'100%',background:'#00FFC2',borderRadius:2}}/></div></div><span style={{fontSize:11,color:'#888',fontFamily:'monospace'}}>{(5-i)*8} uds</span></div>)}</div></div>
    </div></div>}
    <Modal open={showPos} onClose={()=>setShowPos(false)} title="🛒 Punto de venta" width={700}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:16}}>
        <div>
          <div style={{marginBottom:12}}><input placeholder="Buscar producto..." style={T.input}/></div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,maxHeight:350,overflowY:'auto'}}>
            {(products || []).map((p:any)=><div key={p.id} onClick={()=>p.stock_actual>0&&addToCart(p)} style={{...T.cardSm,cursor:p.stock_actual>0?'pointer':'not-allowed',opacity:p.stock_actual===0?0.5:1,display:'flex',alignItems:'center',gap:10}} onMouseEnter={e=>p.stock_actual>0&&(e.currentTarget.style.borderColor='#E8FF0040')} onMouseLeave={e=>e.currentTarget.style.borderColor='#1e1e1e'}>
              <span style={{fontSize:24}}>{p.url_imagen || '📦'}</span>
              <div style={{flex:1,minWidth:0}}><div style={{fontSize:12,fontWeight:600,color:'#f5f5f5',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.nombre}</div><div style={{fontSize:13,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>{fmt(p.precio_venta).replace('COP','').trim()}</div><div style={{fontSize:10,color:p.stock_actual===0?'#FF3B30':'#555'}}>Stock: {p.stock_actual}</div></div>
            </div>)}
          </div>
        </div>
        <div style={{...T.col,gap:10}}>
          <div style={{fontWeight:600,fontSize:14,color:'#f5f5f5'}}>Carrito</div>
          {cart.length===0&&<div style={{textAlign:'center',color:'#444',fontSize:13,padding:'20px 0'}}>Sin productos agregados</div>}
          <div style={{...T.col,gap:6,flex:1,overflowY:'auto',maxHeight:250}}>
            {cart.map(item=><div key={item.id} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 10px',background:'#161616',borderRadius:8}}>
              <span style={{fontSize:16}}>{item.url_imagen || '📦'}</span>
              <div style={{flex:1,minWidth:0}}><div style={{fontSize:11,fontWeight:600,color:'#ccc',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{item.nombre}</div><div style={{fontSize:11,color:'#888'}}>{item.qty} × {fmt(item.precio_venta).replace('COP','').trim()}</div></div>
              <button onClick={()=>removeFromCart(item.id)} style={{color:'#FF3B30',background:'none',border:'none',cursor:'pointer',fontSize:14}}>✕</button>
            </div>)}
          </div>
          <div style={{borderTop:'1px solid #1e1e1e',paddingTop:12}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={{fontSize:12,color:'#888'}}>Subtotal</span><span style={{fontSize:13,color:'#ccc',fontFamily:'monospace'}}>{fmt(total).replace('COP','').trim()}</span></div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:12}}><span style={{fontSize:12,color:'#888'}}>IVA 0%</span><span style={{fontSize:12,color:'#888',fontFamily:'monospace'}}>$0</span></div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}><span style={{fontSize:14,fontWeight:700,color:'#f5f5f5'}}>Total</span><span style={{fontSize:16,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>{fmt(total).replace('COP','').trim()}</span></div>
            <select style={{...T.input,marginBottom:10}}><option>Efectivo</option><option>Tarjeta</option><option>Nequi</option><option>Wompi</option></select>
            <button style={{...T.btnPrimary,width:'100%',opacity:cart.length===0?0.5:1}} disabled={cart.length===0}>Cobrar {fmt(total).replace('COP','').trim()}</button>
          </div>
        </div>
      </div>
    </Modal>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: COMMUNICATIONS
// ══════════════════════════════════════════════════════════════════
function CommunicationsView({ campaigns }: any) {
  const [tab,setTab]=useState('campañas'), [showNew,setShowNew]=useState(false), [chanType,setChanType]=useState('whatsapp');
  const typeIcons: any={whatsapp:'💬',email:'📧',sms:'📱',push:'🔔'};
  const typeLabels: any={whatsapp:'WhatsApp',email:'Email',sms:'SMS',push:'Push'};
  const displayCampaigns = campaigns?.length > 0 ? campaigns : CAMPAIGNS;
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Comunicaciones" subtitle="Campañas, mensajes y segmentación" actions={[<button key="n" style={T.btnPrimary} onClick={()=>setShowNew(true)}>+ Nueva campaña</button>]}/>
    <div style={T.grid4}>
      <KpiCard label="Campañas enviadas" value={47}  color="#E8FF00" sparkData={[4,6,5,7,5,8,6,7,9,8]}/>
      <KpiCard label="Tasa de apertura"  value={"62%"} color="#00FFC2" sparkData={[55,58,60,57,62,65,62]}/>
      <KpiCard label="Clics totales"     value={1284} color="#a855f7" sparkData={[890,1020,980,1100,1150,1200,1284]}/>
      <KpiCard label="Conversiones"      value={38}   color="#FF4D00" sparkData={[22,28,25,32,30,35,38]}/>
    </div>
    <Tab tabs={['Campañas','Plantillas','Segmentos','Automáticos']} active={tab} onChange={setTab}/>
    {tab==='campañas'&&<div style={{...T.col,gap:14}}>
      <div style={{display:'flex',gap:8}}>{['Todos','WhatsApp','Email','SMS','Push'].map((f,i)=><Pill key={f} label={f} active={i===0}/>)}</div>
      <div style={{...T.card,padding:0,overflow:'hidden'}}>
        <table style={{width:'100%',borderCollapse:'collapse'}}>
          <thead><tr style={{borderBottom:'1px solid #1e1e1e'}}>{['Campaña','Canal','Estado','Enviados','Apertura','Clics','Fecha',''].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
          <tbody>{displayCampaigns.map((c: any)=><tr key={c.id} style={{borderBottom:'1px solid #0e0e0e'}} onMouseEnter={e=>e.currentTarget.style.background='#161616'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
            <td style={{padding:'12px 16px',fontSize:13,fontWeight:600,color:'#e5e5e5'}}>{c.name}</td>
            <td style={{padding:'12px 16px'}}><span style={{display:'flex',alignItems:'center',gap:6}}><span>{typeIcons[c.type]}</span><Badge type={c.type}>{typeLabels[c.type]}</Badge></span></td>
            <td style={{padding:'12px 16px'}}><Badge type={c.status}>{c.status==='sent'?'Enviada':c.status==='scheduled'?'Programada':'Borrador'}</Badge></td>
            <td style={{padding:'12px 16px',fontSize:13,color:'#ccc',fontFamily:'monospace'}}>{c.sent}</td>
            <td style={{padding:'12px 16px'}}>{c.sent>0?<div style={{display:'flex',alignItems:'center',gap:6}}><div style={{width:50,height:4,background:'#1e1e1e',borderRadius:2,overflow:'hidden'}}><div style={{width:`${pct(c.open,c.sent)}%`,height:'100%',background:'#00FFC2'}}/></div><span style={{fontSize:11,color:'#00FFC2',fontFamily:'monospace'}}>{pct(c.open,c.sent)}%</span></div>:<span style={{color:'#444'}}>—</span>}</td>
            <td style={{padding:'12px 16px'}}>{c.sent>0?<span style={{fontSize:12,color:'#3b82f6',fontFamily:'monospace'}}>{pct(c.click,c.sent)}%</span>:<span style={{color:'#444'}}>—</span>}</td>
            <td style={{padding:'12px 16px',fontSize:11,color:'#555'}}>{c.date}</td>
            <td style={{padding:'12px 16px'}}><button style={{...T.btnSec,padding:'4px 10px',fontSize:11}}>{c.status==='draft'?'Editar':'Ver'}</button></td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>}
    {tab==='plantillas'&&<div style={T.grid3}>
      {[['Bienvenida 🎉','whatsapp','Mensaje de bienvenida para nuevos miembros','Activa',1284],['Vencimiento próximo ⚠️','email','Alerta 7 días antes del vencimiento','Activa',892],['Reactivación 🔥','whatsapp','Para miembros sin asistir 15+ días','Activa',234],['Cumpleaños 🎂','push','Mensaje automático en el cumpleaños','Activa',567],['Pago recibido ✅','sms','Confirmación de pago exitoso','Activa',1892],['Recordatorio clase 📅','push','1 hora antes de clase reservada','Activa',445]].map(([name,type,desc,status,used]: any)=><div key={name} style={T.card}>
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:12}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><span style={{fontSize:20}}>{typeIcons[type]}</span><div><div style={{fontSize:13,fontWeight:600,color:'#f5f5f5'}}>{name}</div><Badge type={type}>{typeLabels[type]}</Badge></div></div>
          <Badge type="active">{status}</Badge>
        </div>
        <div style={{fontSize:12,color:'#666',marginBottom:12,lineHeight:1.5}}>{desc}</div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><span style={{fontSize:11,color:'#555'}}>Usado {used} veces</span><button style={{...T.btnSec,fontSize:11,padding:'4px 10px'}}>Editar</button></div>
      </div>)}
    </div>}
    {tab==='segmentos'&&<div style={T.grid2}>
      {[['Miembros VIP','Todos en plan VIP',312,'#E8FF00','👑'],['En riesgo churn','Sin asistir 15+ días',38,'#FF3B30','⚠️'],['Por vencer','Vencen en 7 días',12,'#f59e0b','📅'],['Nuevos (<30 días)','Ingresaron último mes',87,'#00FFC2','🆕'],['Referidores','Han referido al menos 1',89,'#a855f7','🤝'],['Inactivos','Sin asistir 30+ días',54,'#3b82f6','💤']].map(([name,desc,count,color,icon]: any)=><div key={name} style={{...T.card,display:'flex',alignItems:'center',gap:16}}>
        <div style={{width:48,height:48,background:color+'20',borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,flexShrink:0}}>{icon}</div>
        <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:'#f5f5f5'}}>{name}</div><div style={T.muted}>{desc}</div></div>
        <div style={{textAlign:'right'}}><div style={{fontSize:24,fontWeight:700,color,fontFamily:'monospace'}}>{count}</div><button style={{...T.btnSec,fontSize:11,padding:'4px 10px',marginTop:4}}>Enviar mensaje</button></div>
      </div>)}
    </div>}
    {tab==='automáticos'&&<div style={{...T.col,gap:14}}>
      {[['🎂','Feliz cumpleaños','Se activa el día del cumpleaños del miembro','WhatsApp + Push',true,'Siempre'],['📅','Renovación próxima','7 días antes del vencimiento','Email + WhatsApp',true,'Diario'],['⚠️','Riesgo de abandono','Sin asistir 10 días consecutivos','WhatsApp',true,'Diario'],['💳','Pago pendiente','Si tiene cuotas vencidas','Email + SMS',true,'Cada 3 días'],['🎉','Bienvenida nuevo miembro','Al registrarse como miembro activo','WhatsApp + Email',true,'Inmediato'],['🏆','Logro desbloqueado','Al cumplir una meta o logro','Push',false,'Inmediato']].map(([icon,name,desc,channel,active,freq]: any)=><div key={name} style={{...T.card,display:'flex',alignItems:'center',gap:16}}>
        <div style={{width:40,height:40,background:'#1e1e1e',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>{icon}</div>
        <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:'#f5f5f5'}}>{name}</div><div style={T.muted}>{desc}</div><div style={{display:'flex',gap:6,marginTop:6}}><Badge>{channel}</Badge><Badge>{freq}</Badge></div></div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><div onClick={()=>{}} style={{width:36,height:20,background:active?'#E8FF00':'#2a2a2a',borderRadius:10,cursor:'pointer',position:'relative',transition:'background 0.2s'}}><div style={{position:'absolute',top:2,left:active?18:2,width:16,height:16,background:active?'#000':'#555',borderRadius:'50%',transition:'left 0.2s'}}/></div><span style={{fontSize:11,color:active?'#E8FF00':'#555'}}>{active?'Activo':'Inactivo'}</span></div>
          <button style={{...T.btnSec,fontSize:11,padding:'4px 10px'}}>Configurar</button>
        </div>
      </div>)}
    </div>}
    <Modal open={showNew} onClose={()=>setShowNew(false)} title="Nueva campaña">
      <div style={{...T.col,gap:14}}>
        <div><label style={{...T.label,display:'block',marginBottom:6}}>Nombre de la campaña</label><input style={T.input} placeholder="Ej: Promo Día de la Madre"/></div>
        <div><label style={{...T.label,display:'block',marginBottom:6}}>Canal</label>
          <div style={{display:'flex',gap:8}}>{[['whatsapp','💬 WhatsApp'],['email','📧 Email'],['sms','📱 SMS'],['push','🔔 Push']].map(([v,l])=><button key={v} onClick={()=>setChanType(v)} style={{flex:1,padding:'10px',background:chanType===v?'#E8FF0020':'#1a1a1a',border:`1px solid ${chanType===v?'#E8FF0060':'#2a2a2a'}`,borderRadius:10,color:chanType===v?'#E8FF00':'#666',fontSize:12,cursor:'pointer'}}>{l}</button>)}
          </div>
        </div>
        <div><label style={{...T.label,display:'block',marginBottom:6}}>Segmento objetivo</label><select style={T.input}><option>Todos los miembros activos</option><option>En riesgo de abandono</option><option>Plan VIP</option><option>Por vencer (7 días)</option></select></div>
        <div><label style={{...T.label,display:'block',marginBottom:6}}>Mensaje</label><textarea style={{...T.input,height:100,resize:'none'}} placeholder="Hola {nombre}, queremos recordarte que..."/></div>
        <div style={T.grid2}><div><label style={{...T.label,display:'block',marginBottom:6}}>Programar envío</label><input type="datetime-local" style={T.input}/></div><div style={{display:'flex',flexDirection:'column',justifyContent:'flex-end'}}><button style={{...T.btnSec,width:'100%'}}>Vista previa</button></div></div>
        <div style={{display:'flex',justifyContent:'flex-end',gap:10}}><button onClick={()=>setShowNew(false)} style={T.btnSec}>Cancelar</button><button style={T.btnSec}>Guardar borrador</button><button style={T.btnPrimary}>Programar envío</button></div>
      </div>
    </Modal>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: LEADS (CRM Pipeline)
// ══════════════════════════════════════════════════════════════════
function LeadsView({ leads }: any) {
  const [leadCols,setLeadCols]=useState<any>({new:(leads || []).slice(0,3),contacted:(leads || []).slice(3,5),visit:(leads || []).slice(5,6),converted:(leads || []).slice(6,7),lost:[]});
  const [drag,setDrag]=useState(null), [showAdd,setShowAdd]=useState(false);
  const cols: any=[['new','Nuevo','🆕','#3b82f6',Object.values(leadCols).flat().length],['contacted','Contactado','📞','#E8FF00',leadCols.contacted.length],['visit','Visita agendada','📅','#a855f7',leadCols.visit.length],['converted','Convertido','✅','#00FFC2',leadCols.converted.length],['lost','Perdido','❌','#FF3B30',leadCols.lost.length]];
  const srcColor: any={Instagram:'#a855f7',Referido:'#00FFC2',Google:'#3b82f6','Walk-in':'#f59e0b',Facebook:'#3b82f6',WhatsApp:'#00FFC2'};
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Leads — CRM Pipeline" subtitle="Gestión de prospectos y conversiones" actions={[<button key="n" style={T.btnPrimary} onClick={()=>setShowAdd(true)}>+ Nuevo lead</button>]}/>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14}}>
      <KpiCard label="Leads totales"     value={leads?.length || 0} color="#3b82f6" sparkData={[5,7,8,9,11,10,8]}/>
      <KpiCard label="Tasa conversión"   value={"32%"}        color="#00FFC2" sparkData={[25,28,30,27,32,31,32]}/>
      <KpiCard label="Tiempo promedio"   value={"4.2d"}       color="#E8FF00" />
      <KpiCard label="Valor pipeline"    value={2850000}      color="#a855f7" prefix="$" sparkData={[1200000,1600000,1800000,2100000,2400000,2600000,2850000]}/>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10,overflowX:'auto'}}>
      {cols.map(([key,label,icon,color,count]: any)=><div key={key} style={{...T.col,gap:0}}>
        <div style={{padding:'10px 12px',background:'#161616',borderRadius:'10px 10px 0 0',border:'1px solid #1e1e1e',borderBottom:'none',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:6}}><span>{icon}</span><span style={{fontSize:12,fontWeight:600,color:'#ccc'}}>{label}</span></div>
          <span style={{fontSize:11,background:color+'20',color,padding:'1px 7px',borderRadius:10,fontFamily:'monospace'}}>{leadCols[key].length}</span>
        </div>
        <div style={{background:'#0e0e0e',border:'1px solid #1e1e1e',borderRadius:'0 0 10px 10px',padding:'8px',minHeight:200,...T.col,gap:6,flex:1}}>
          {leadCols[key].map((l: any)=><div key={l.id} style={{background:'#161616',border:'1px solid #1e1e1e',borderRadius:10,padding:'10px 12px',cursor:'grab'}} onMouseEnter={e=>e.currentTarget.style.borderColor=color+'50'} onMouseLeave={e=>e.currentTarget.style.borderColor='#1e1e1e'}>
            <div style={{fontSize:12,fontWeight:600,color:'#f5f5f5',marginBottom:4}}>{l.nombre || l.name}</div>
            <div style={{fontSize:11,color:'#666',marginBottom:6}}>📱 {l.telefono || l.phone}</div>
            <div style={{display:'flex',gap:4,marginBottom:6,flexWrap:'wrap'}}><Badge small type={key==='converted'?'active':key==='lost'?'failed':'default'}>{l.interes || l.interest}</Badge><span style={{display:'inline-flex',alignItems:'center',padding:'1px 6px',borderRadius:10,fontSize:10,background:(srcColor[l.fuente || l.source]||'#888')+'20',color:srcColor[l.fuente || l.source]||'#888',border:`1px solid ${srcColor[l.fuente || l.source]||'#888'}30`}}>{l.fuente || l.source}</span></div>
            <div style={{fontSize:10,color:'#444',lineHeight:1.4}}>{l.notas || l.notes}</div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:8}}><span style={{fontSize:10,color:'#444'}}>Reciente</span><div style={{display:'flex',gap:4}}><button style={{...T.btnSec,padding:'2px 6px',fontSize:9}}>📞</button><button style={{...T.btnSec,padding:'2px 6px',fontSize:9}}>💬</button></div></div>
          </div>)}
          {leadCols[key].length===0&&<div style={{textAlign:'center',color:'#333',fontSize:12,padding:'20px 0'}}>Sin leads</div>}
        </div>
      </div>)}
    </div>
  </div>;
}

function StaffView({ staff }: any) {
  const [sel,setSel]=useState<any>(null), [tab,setTab]=useState('equipo');
  const roleLabel: any={trainer:'Entrenador',admin:'Administrador',receptionist:'Recepcionista',entrenador:'Entrenador',administrador:'Administrador',recepcionista:'Recepcionista'};
  const staffList = staff || [];
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Staff & RRHH" subtitle="Gestión del equipo PowerFit" actions={[<button key="n" style={T.btnPrimary}>+ Agregar empleado</button>]}/>
    <Tab tabs={['Equipo','Horarios','Nómina','Comisiones']} active={tab} onChange={setTab}/>
    {tab==='equipo'&&<div style={{...T.col,gap:14}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:14}}>
        {staffList.map((s:any)=><div key={s.id} onClick={()=>setSel(s===sel?null:s)} style={{...T.card,cursor:'pointer',position:'relative',overflow:'hidden',border:`1px solid ${sel===s?s.color+'50':'#1e1e1e'}`}} onMouseEnter={e=>e.currentTarget.style.borderColor=s.color+'40'} onMouseLeave={e=>e.currentTarget.style.borderColor=sel===s?s.color+'50':'#1e1e1e'}>
          <div style={{position:'absolute',top:0,right:0,width:60,height:60,background:s.color+'08',borderRadius:'0 14px 0 60px'}}/>
          <div style={{display:'flex',alignItems:'flex-start',gap:12,marginBottom:14}}>
            <Avatar initials={s.avatar} color={s.color} size={46}/>
            <div>
              <div style={{fontSize:14,fontWeight:700,color:'#f5f5f5'}}>{s.name}</div>
              <div style={{marginTop:4,display:'flex',gap:6}}><Badge type={s.role}>{roleLabel[s.role] || s.role}</Badge><Badge type="active">Activo</Badge></div>
            </div>
          </div>
          <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:12}}>{s.specialties?.map((sp:any)=><Badge key={sp} small>{sp}</Badge>)}</div>
          {(s.role.includes('entrenador') || s.role==='trainer') && <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:10}}>
            {[['Clases/mes',s.classes || 0],['Clientes',s.clients || 0],['Rating',s.rating>0?`${s.rating}⭐`:'—']].map(([l,v])=><div key={l} style={{background:'#161616',borderRadius:8,padding:'6px',textAlign:'center'}}><div style={T.label}>{l}</div><div style={{fontSize:12,fontWeight:600,color:'#ccc',marginTop:2}}>{v}</div></div>)}
          </div>}
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><span style={{fontSize:11,color:'#555'}}>{s.phone}</span><button style={{...T.btnSec,fontSize:11,padding:'4px 10px'}}>Ver perfil</button></div>
        </div>)}
      </div>
      {sel&&<div style={{...T.card,border:`1px solid ${sel.color}40`}}>
        <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:16}}><Avatar initials={sel.avatar} color={sel.color} size={56}/><div><div style={{fontSize:18,fontWeight:700,color:'#f5f5f5'}}>{sel.name}</div><div style={{marginTop:6,display:'flex',gap:8}}><Badge type={sel.role}>{roleLabel[sel.role] || sel.role}</Badge></div></div><button onClick={()=>setSel(null)} style={{...T.btnSec,marginLeft:'auto'}}>✕</button></div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10}}>
          {[['Salario base',fmt(sel.salary || 2000000).replace('COP','').trim(),'💰','#E8FF00'],['Comisión mes',fmt(sel.commission || 0).replace('COP','').trim(),'📈','#00FFC2'],['Clases/mes',sel.classes || 0,'🗓','#a855f7'],['Clientes',sel.clients || 0,'👥','#3b82f6']].map(([l,v,icon,c]: any)=><div key={l} style={T.cardSm}><div style={{fontSize:20,marginBottom:4}}>{icon}</div><div style={T.label}>{l}</div><div style={{fontSize:18,fontWeight:700,color:c,marginTop:4,fontFamily:'monospace'}}>{v}</div></div>)}
        </div>
      </div>}
    </div>}
    {tab==='horarios'&&<div style={{...T.col,gap:14}}>
      <div style={{...T.card,padding:0,overflow:'hidden'}}>
        <div style={{display:'grid',gridTemplateColumns:'120px repeat(7,1fr)',borderBottom:'1px solid #1e1e1e'}}>
          <div style={{padding:'12px 16px',borderRight:'1px solid #1e1e1e'}}/>
          {['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map(d=><div key={d} style={{padding:'10px 8px',textAlign:'center',borderRight:'1px solid #1e1e1e',fontSize:12,fontWeight:600,color:'#888'}}>{d}</div>)}
        </div>
        {staffList.filter((s:any)=>s.role.includes('entrenador') || s.role==='trainer').map((s:any)=><div key={s.id} style={{display:'grid',gridTemplateColumns:'120px repeat(7,1fr)',borderBottom:'1px solid #1a1a1a'}}>
          <div style={{padding:'12px 16px',borderRight:'1px solid #1a1a1a',display:'flex',alignItems:'center',gap:8}}><Avatar initials={s.avatar} color={s.color} size={24}/><span style={{fontSize:12,color:'#ccc'}}>{s.name.split(' ')[0]}</span></div>
          {[0,1,2,3,4,5,6].map((di)=><div key={di} style={{padding:'6px',borderRight:'1px solid #1a1a1a'}}>
            {Math.random()>0.5 && <div style={{background:'#E8FF0020',border:`1px solid #E8FF0040`,borderRadius:6,padding:'4px 6px',fontSize:10,fontWeight:700,color:'#E8FF00'}}>07:00–10:00</div>}
          </div>)}
        </div>)}
      </div>
    </div>}
    {tab==='nómina'&&<div style={T.col}><div style={{...T.card,padding:0,overflow:'hidden'}}>
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead><tr style={{borderBottom:'1px solid #1e1e1e'}}>{['Empleado','Cargo','Salario base','Comisión','Bonos','Total mes','Estado'].map(h=><th key={h} style={{padding:'12px 16px',textAlign:'left',...T.label}}>{h}</th>)}</tr></thead>
        <tbody>{STAFF.map(s=><tr key={s.id} style={{borderBottom:'1px solid #0e0e0e'}} onMouseEnter={e=>e.currentTarget.style.background='#161616'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
          <td style={{padding:'12px 16px'}}><div style={{display:'flex',alignItems:'center',gap:10}}><Avatar initials={s.avatar} color={s.color} size={30}/><span style={{fontSize:13,fontWeight:600,color:'#e5e5e5'}}>{s.name}</span></div></td>
          <td style={{padding:'12px 16px'}}><Badge type={s.role}>{roleLabel[s.role]}</Badge></td>
          <td style={{padding:'12px 16px',fontSize:13,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>{fmt(s.salary).replace('COP','').trim()}</td>
          <td style={{padding:'12px 16px',fontSize:13,color:'#00FFC2',fontFamily:'monospace'}}>{s.commission>0?fmt(s.commission).replace('COP','').trim():'—'}</td>
          <td style={{padding:'12px 16px',fontSize:13,color:'#888'}}>—</td>
          <td style={{padding:'12px 16px',fontSize:14,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>{fmt(s.salary+s.commission).replace('COP','').trim()}</td>
          <td style={{padding:'12px 16px'}}><Badge type="active">Pagado</Badge></td>
        </tr>)}</tbody>
      </table>
    </div></div>}
    {tab==='comisiones'&&<div style={T.grid2}>
      {STAFF.filter(s=>s.role==='trainer').map(s=><div key={s.id} style={T.card}>
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}><Avatar initials={s.avatar} color={s.color} size={40}/><div><div style={{fontSize:14,fontWeight:600,color:'#f5f5f5'}}>{s.name}</div><div style={T.muted}>{s.classes} clases · {s.clients} clientes</div></div><div style={{marginLeft:'auto',textAlign:'right'}}><div style={{fontSize:18,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>{fmt(s.commission).replace('COP','').trim()}</div><div style={T.label}>este mes</div></div></div>
        <div style={{...T.col,gap:6}}>
          {[['Clases grupales',`${s.classes} × $15,000`,s.classes*15000],['Clientes PT',`${Math.floor(s.clients/2)} × $30,000`,Math.floor(s.clients/2)*30000],['Bono asistencia','+5%',Math.round(s.commission*0.05)]].map(([l,desc,v]: any)=><div key={l} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #1a1a1a'}}><div><div style={{fontSize:12,color:'#ccc'}}>{l}</div><div style={{fontSize:10,color:'#555'}}>{desc}</div></div><span style={{fontSize:13,fontWeight:700,color:'#00FFC2',fontFamily:'monospace'}}>{fmt(v).replace('COP','').trim()}</span></div>)}
        </div>
      </div>)}
    </div>}
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: REPORTS
// ══════════════════════════════════════════════════════════════════
function ReportsView({ members }: any) {
  const [period,setPeriod]=useState('7D');
  const displayMembers = members || [];
  return <div style={{...T.col,gap:20}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
      <div><h1 style={T.h1}>Reportes & Analytics</h1><p style={T.sub}>Inteligencia del negocio en tiempo real</p></div>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <div style={{display:'flex',gap:4}}>{['7D','30D','3M','12M'].map(p=><Pill key={p} label={p} active={period===p} onClick={()=>setPeriod(p)}/>)}</div>
        <button style={T.btnSec}>Exportar PDF</button>
      </div>
    </div>
    <div style={T.grid4}>
      <KpiCard label="Ingresos período"    value={18400000} color="#00FFC2" prefix="$" delta="7.1% vs anterior" deltaUp sparkData={[14200000, 15800000, 13900000, 16400000, 17100000, 15600000, 18400000]}/>
      <KpiCard label="Nuevos miembros"     value={87}       color="#E8FF00" delta="12% vs anterior" deltaUp sparkData={[60,65,70,75,72,80,87]}/>
      <KpiCard label="Tasa de retención"   value={"87%"}    color="#a855f7" sparkData={[82,84,85,83,86,87,87]}/>
      <KpiCard label="NPS score"           value={74}       color="#3b82f6" delta="3 pts vs mes ant" deltaUp sparkData={[65,68,70,69,71,73,74]}/>
    </div>
    <div style={T.grid2}>
      <div style={T.card}><div style={{...T.h3,marginBottom:16}}>Ingresos por mes</div><BarChart data={[14, 15, 13, 16, 17, 15, 18]} labels={['Nov','Dic','Ene','Feb','Mar','Abr','May']} color="#00FFC2" height={120}/><div style={{display:'flex',justifyContent:'space-between',marginTop:14,paddingTop:14,borderTop:'1px solid #1e1e1e'}}><div><div style={T.label}>Total período</div><div style={{fontSize:18,fontWeight:700,color:'#00FFC2',fontFamily:'monospace'}}>$109.9M</div></div><div><div style={T.label}>Mejor mes</div><div style={{fontSize:18,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>$18.4M</div></div><div><div style={T.label}>Promedio</div><div style={{fontSize:18,fontWeight:700,color:'#f5f5f5',fontFamily:'monospace'}}>$15.7M</div></div></div></div>
      <div style={T.card}><div style={{...T.h3,marginBottom:16}}>Asistencia semanal</div><BarChart data={[168, 210, 187, 245, 229, 158, 72]} labels={['L','M','X','J','V','S','D']} color="#E8FF00" height={120}/></div>
      <div style={T.card}><div style={{...T.h3,marginBottom:16}}>Distribución de planes</div>
        {[['VIP',24,'#FF4D00',312],['Completo',38,'#E8FF00',489],['Básico',27,'#3b82f6',347],['Anual',11,'#00FFC2',136]].map(([pl,p,c,n]: any)=><div key={pl} style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
          <div style={{width:8,height:8,borderRadius:2,background:c,flexShrink:0}}/>
          <div style={{flex:1}}><div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}><span style={{fontSize:12,color:'#ccc'}}>{pl}</span><span style={{fontSize:12,color:'#555',fontFamily:'monospace'}}>{n} ({p}%)</span></div><div style={{height:5,background:'#1e1e1e',borderRadius:3,overflow:'hidden'}}><div style={{width:`${p*2}%`,height:'100%',background:c}}/></div></div>
        </div>)}
      </div>
      <div style={T.card}><div style={{...T.h3,marginBottom:16}}>KPIs del negocio</div>
        {[['Churn mensual','4.2%','#f59e0b',true],['ARPU mensual','$90,000','#3b82f6',true],['LTV promedio','$1.2M','#00FFC2',true],['CAC','$48,000','#FF4D00',false],['Conv. leads','32%','#a855f7',true],['Renovación','87%','#E8FF00',true]].map(([l,v,c,good]: any)=><div key={l} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 0',borderBottom:'1px solid #1a1a1a'}}>
          <span style={{fontSize:12,color:'#888'}}>{l}</span>
          <div style={{display:'flex',alignItems:'center',gap:8}}><span style={{fontSize:14,fontWeight:700,color:c,fontFamily:'monospace'}}>{v}</span><span style={{fontSize:11,color:good?'#00FFC2':'#FF3B30'}}>{good?'↑ Bien':'↑ Mejorar'}</span></div>
        </div>)}
      </div>
    </div>
    <div style={T.card}><div style={{...T.h3,marginBottom:16}}>Predicción de churn — IA</div>
      <div style={{...T.col,gap:8}}>
        {displayMembers.filter((m:any)=>m.churn>30).map((m:any)=><div key={m.id} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 12px',background:'#161616',borderRadius:10,border:`1px solid ${m.churn>70?'#FF3B3020':'#f59e0b20'}`}}>
          <Avatar initials={m.avatar} color={m.color} size={32}/>
          <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:'#f5f5f5'}}>{m.name}</div><div style={T.muted}>{m.plan} · Última visita: {m.lastVisit}</div></div>
          <div style={{minWidth:160}}><ChurnBar score={m.churn}/></div>
          <Badge type={m.churn>70?'failed':'pending'}>{m.churn>70?'Riesgo alto':'Riesgo medio'}</Badge>
          <button style={{...T.btnSec,fontSize:11,padding:'4px 10px',whiteSpace:'nowrap'}}>Contactar</button>
        </div>)}
      </div>
    </div>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: GAMIFICATION
// ══════════════════════════════════════════════════════════════════
function GamificationView({ members }: any) {
  const [tab,setTab]=useState('leaderboard');
  const displayMembers = members || [];
  const LEADERBOARD=[...displayMembers].sort((a,b)=>b.points-a.points);
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Gamificación" subtitle="Puntos, logros, retos y leaderboard" actions={[<button key="n" style={T.btnPrimary}>+ Nuevo reto</button>]}/>
    <Tab tabs={['Leaderboard','Logros','Retos','Puntos']} active={tab} onChange={setTab}/>
    {tab==='leaderboard'&&<div style={T.grid2}>
      <div style={T.card}><div style={{...T.h3,marginBottom:16}}>🏆 Top miembros — Mayo</div>
        <div style={{...T.col,gap:8}}>
          {LEADERBOARD.map((m,i)=><div key={m.id} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 12px',background:i<3?'#161616':'transparent',borderRadius:10,border:i===0?`1px solid ${m.color}40`:'1px solid transparent'}}>
            <div style={{width:28,height:28,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:i===0?'#E8FF0020':i===1?'#ffffff10':i===2?'#f59e0b20':'transparent',fontSize:i<3?16:13,fontWeight:700,color:i===0?'#E8FF00':i===1?'#aaa':i===2?'#f59e0b':'#555',flexShrink:0}}>
              {i<3?['🥇','🥈','🥉'][i]:i+1}
            </div>
            <Avatar initials={m.avatar} color={m.color} size={34}/>
            <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:'#f5f5f5'}}>{m.name}</div><div style={{...T.muted,fontSize:11}}>{m.plan}</div></div>
            <div style={{textAlign:'right'}}><div style={{fontSize:16,fontWeight:700,color:m.color,fontFamily:'monospace'}}>{(m.points || 0).toLocaleString('es-CO')}</div><div style={{...T.label,fontSize:9}}>puntos</div></div>
            <Badge type={m.tier}>{m.tier.charAt(0).toUpperCase()+m.tier.slice(1)}</Badge>
          </div>)}
        </div>
      </div>
      <div style={{...T.col,gap:14}}>
        <div style={T.card}><div style={T.h3}>Sistema de niveles</div>
          {[['bronze','Bronce','0–500 pts','#f59e0b',78],['silver','Plata','501–1,500 pts','#aaaaaa',62],['gold','Oro','1,501–3,000 pts','#E8FF00',34],['elite','Élite','3,001+ pts','#a855f7',12]].map(([tier,name,range,color,count]: any)=><div key={tier} style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
            <Badge type={tier}>{name}</Badge>
            <div style={{flex:1}}><div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}><span style={{fontSize:11,color:'#888'}}>{range}</span><span style={{fontSize:11,color:'#555'}}>{count} miembros</span></div><div style={{height:4,background:'#1e1e1e',borderRadius:2,overflow:'hidden'}}><div style={{width:`${count}%`,height:'100%',background:color}}/></div></div>
          </div>)}
        </div>
        <div style={T.card}><div style={T.h3}>Retos activos</div>
          {[['🏃 Reto de asistencia','Asistir 20 veces en mayo',500,'#E8FF00',63],['💪 Desafío de fuerza','Incrementar 10kg en sentadilla',300,'#FF4D00',28],['🥗 Reto nutrición','Registrar comidas 14 días',200,'#00FFC2',44]].map(([name,desc,pts,c,p]: any)=><div key={name} style={{marginBottom:12,padding:'10px',background:'#161616',borderRadius:10}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={{fontSize:12,fontWeight:600,color:'#f5f5f5'}}>{name}</span><span style={{fontSize:11,color:c,fontFamily:'monospace'}}>+{pts} pts</span></div>
            <div style={{fontSize:11,color:'#666',marginBottom:6}}>{desc}</div>
            <div style={{display:'flex',alignItems:'center',gap:8}}><div style={{flex:1,height:4,background:'#1e1e1e',borderRadius:2,overflow:'hidden'}}><div style={{width:`${p}%`,height:'100%',background:c}}/></div><span style={{fontSize:10,color:'#555'}}>{p}% completo</span></div>
          </div>)}
        </div>
      </div>
    </div>}
    {tab==='logros'&&<div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14}}>
      {ACHIEVEMENTS.map(a=><div key={a.id} style={{...T.card,textAlign:'center'}}>
        <div style={{fontSize:40,marginBottom:10}}>{a.icon}</div>
        <div style={{fontSize:14,fontWeight:700,color:'#f5f5f5',marginBottom:4}}>{a.name}</div>
        <div style={{fontSize:12,color:'#666',marginBottom:12,lineHeight:1.5}}>{a.desc}</div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,marginBottom:10}}><span style={{fontSize:16,fontWeight:700,color:'#E8FF00',fontFamily:'monospace'}}>+{a.points}</span><span style={T.label}>puntos</span></div>
        <div style={{fontSize:11,color:'#555'}}>{a.earned} miembros lo tienen</div>
      </div>)}
    </div>}
    {tab==='retos'&&<div style={{...T.col,gap:14}}>
      {[{name:'Reto de Mayo: 20 visitas',desc:'Asistir al menos 20 veces durante mayo',start:'1 mayo',end:'31 mayo',points:500,color:'#E8FF00',type:'Asistencia',participants:124,completed:37},{name:'Desafío Cardio Junio',desc:'Completar 10 clases de cardio en junio',start:'1 junio',end:'30 junio',points:300,color:'#00FFC2',type:'Clases',participants:0,completed:0,draft:true},{name:'Reto Fuerza: Peso muerto',desc:'Incrementar 5kg en peso muerto en 4 semanas',start:'15 mayo',end:'15 junio',points:400,color:'#FF4D00',type:'Fuerza',participants:45,completed:8}].map((r: any,i)=><div key={i} style={{...T.card}}>
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:14}}>
          <div><div style={{display:'flex',alignItems:'center',gap:10,marginBottom:4}}><div style={{width:8,height:8,borderRadius:2,background:r.color}}/><div style={{fontSize:15,fontWeight:700,color:'#f5f5f5'}}>{r.name}</div>{r.draft&&<Badge type="draft">Borrador</Badge>}</div><div style={T.muted}>{r.desc}</div></div>
          <div style={{textAlign:'right'}}><div style={{fontSize:20,fontWeight:700,color:r.color,fontFamily:'monospace'}}>+{r.points}</div><div style={T.label}>puntos</div></div>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:10,marginBottom:14}}>
          {[['Tipo',r.type],['Inicio',r.start],['Fin',r.end],['Participantes',r.participants]].map(([l,v])=><div key={l} style={{background:'#161616',borderRadius:8,padding:'6px 8px',textAlign:'center'}}><div style={T.label}>{l}</div><div style={{fontSize:12,fontWeight:600,color:'#ccc',marginTop:2}}>{v}</div></div>)}
        </div>
        {r.participants>0&&<div><div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={T.muted}>Completados: {r.completed}/{r.participants}</span><span style={T.muted}>{pct(r.completed,r.participants)}%</span></div><div style={{height:6,background:'#1e1e1e',borderRadius:3,overflow:'hidden'}}><div style={{width:`${pct(r.completed,r.participants)}%`,height:'100%',background:r.color,borderRadius:3}}/></div></div>}
        <div style={{display:'flex',gap:8,marginTop:14}}><button style={{...T.btnSec,fontSize:12}}>Editar</button><button style={{...T.btnSec,fontSize:12}}>Ver participantes</button>{r.draft&&<button style={{...T.btnPrimary,fontSize:12}}>Publicar reto</button>}</div>
      </div>)}
    </div>}
    {tab==='puntos'&&<div style={{...T.col,gap:14}}>
      <div style={T.card}><div style={T.h3}>Reglas de puntos</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:10}}>
          {[['✅','Asistencia al gym','10 pts por visita','#E8FF00'],['🗓','Asistir a clase grupal','15 pts por clase','#00FFC2'],['🤝','Referir un amigo','200 pts al convertir','#a855f7'],['💳','Renovación anticipada','100 pts extra','#3b82f6'],['🏆','Ganar un reto','Varía según reto','#FF4D00'],['📏','Actualizar medidas','25 pts por registro','#f59e0b'],['🏆','Logro desbloqueado','Varía según logro','#FF4D00'],['🎂','Cumpleaños','50 pts de regalo','#FF4D00'],['📱','Descargar la app','30 pts una vez','#00FFC2']].map(([icon,name,pts,c])=><div key={name} style={{display:'flex',gap:10,padding:'10px',background:'#161616',borderRadius:10}}>
            <span style={{fontSize:20}}>{icon}</span>
            <div style={{flex:1}}><div style={{fontSize:12,fontWeight:600,color:'#ccc'}}>{name}</div><div style={{fontSize:11,color:c,marginTop:2}}>{pts}</div></div>
          </div>)}
        </div>
      </div>
      <div style={T.card}><div style={T.h3}>Canje de puntos</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10}}>
          {[['500 pts','10% descuento próxima membresía','#E8FF00'],['300 pts','1 clase grupal gratis','#00FFC2'],['200 pts','Producto de la tienda $20,000','#f59e0b'],['1000 pts','1 sesión PT gratis','#a855f7'],['150 pts','Botella PowerFit','#3b82f6'],['750 pts','Mes de app premium','#FF4D00']].map(([pts,name,c])=><div key={name} style={{background:'#161616',borderRadius:10,padding:'14px',textAlign:'center'}}>
            <div style={{fontSize:20,fontWeight:700,color:c,fontFamily:'monospace',marginBottom:6}}>{pts}</div>
            <div style={{fontSize:12,color:'#ccc',lineHeight:1.4,marginBottom:10}}>{name}</div>
            <button style={{...T.btnSec,width:'100%',fontSize:11}}>Canjear</button>
          </div>)}
        </div>
      </div>
    </div>}
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// MODULE: SETTINGS
// ══════════════════════════════════════════════════════════════════
function SettingsView() {
  const [tab,setTab]=useState('general'), [brandColor,setBrandColor]=useState('#E8FF00');
  return <div style={{...T.col,gap:20}}>
    <PageHeader title="Configuración" subtitle="Ajustes del gimnasio y del sistema"/>
    <div style={{display:'grid',gridTemplateColumns:'200px 1fr',gap:20}}>
      <div style={{...T.col,gap:2}}>
        {[['general','⚙️ General'],['planes','💳 Planes'],['acceso','🔐 Acceso'],['notif','🔔 Notificaciones'],['integraciones','🔌 Integraciones'],['facturacion','📄 Facturación']].map(([v,l])=><button key={v} onClick={()=>setTab(v)} style={{...T.btnSec,textAlign:'left',justifyContent:'flex-start',padding:'10px 14px',background:tab===v?'#E8FF0015':'transparent',border:tab===v?'1px solid #E8FF0040':'1px solid transparent',color:tab===v?'#E8FF00':'#666',fontWeight:tab===v?600:400}}>{l}</button>)}
      </div>
      <div>
        {tab==='general'&&<div style={{...T.col,gap:16}}>
          <div style={T.card}><div style={T.h3}>Información del gimnasio</div>
            <div style={{...T.col,gap:12}}>
              <div style={T.grid2}><div><label style={{...T.label,display:'block',marginBottom:6}}>Nombre del gimnasio</label><input defaultValue="PowerFit Gym" style={T.input}/></div><div><label style={{...T.label,display:'block',marginBottom:6}}>NIT / RUT</label><input defaultValue="900.123.456-7" style={T.input}/></div></div>
              <div style={T.grid2}><div><label style={{...T.label,display:'block',marginBottom:6}}>Ciudad</label><input defaultValue="Bogotá, Colombia" style={T.input}/></div><div><label style={{...T.label,display:'block',marginBottom:6}}>Teléfono</label><input defaultValue="+57 601 234 5678" style={T.input}/></div></div>
              <div><label style={{...T.label,display:'block',marginBottom:6}}>Dirección</label><input defaultValue="Calle 100 # 15-20, Usaquén" style={T.input}/></div>
              <div><label style={{...T.label,display:'block',marginBottom:6}}>Horario de atención</label><div style={T.grid2}><input defaultValue="05:00" style={T.input} type="time"/><input defaultValue="22:00" style={T.input} type="time"/></div></div>
              <div><label style={{...T.label,display:'block',marginBottom:6}}>Aforo máximo</label><input type="number" defaultValue={350} style={{...T.input,width:150}}/></div>
              <div style={{display:'flex',justifyContent:'flex-end'}}><button style={T.btnPrimary}>Guardar cambios</button></div>
            </div>
          </div>
          <div style={T.card}><div style={T.h3}>Marca & Apariencia</div>
            <div style={{...T.col,gap:12}}>
              <div><label style={{...T.label,display:'block',marginBottom:6}}>Color principal de marca</label>
                <div style={{display:'flex',gap:10,alignItems:'center'}}>
                  {['#E8FF00','#FF4D00','#00FFC2','#a855f7','#3b82f6','#f59e0b'].map(c=><button key={c} onClick={()=>setBrandColor(c)} style={{width:36,height:36,borderRadius:'50%',background:c,border:brandColor===c?`3px solid #f5f5f5`:'3px solid transparent',cursor:'pointer'}}/>)}
                  <input type="color" value={brandColor} onChange={e=>setBrandColor(e.target.value)} style={{width:36,height:36,borderRadius:'50%',border:'none',cursor:'pointer',background:'transparent'}}/>
                  <span style={{fontSize:13,color:'#888',fontFamily:'monospace'}}>{brandColor}</span>
                </div>
              </div>
              <div style={{display:'flex',gap:12}}><div style={{width:44,height:44,background:brandColor,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>🏋️</div><div style={{width:200,height:10,background:brandColor,borderRadius:5,alignSelf:'center'}}/></div>
            </div>
          </div>
        </div>}
        {tab==='planes'&&<div style={T.card}><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}><div style={T.h3}>Planes de membresía</div><button style={T.btnPrimary}>+ Nuevo plan</button></div>
          <div style={{...T.col,gap:10}}>
            {[{name:'Básico',price:80000,days:30,color:'#888',features:['Sala de pesas','Vestuarios']},{name:'Completo',price:150000,days:30,color:'#E8FF00',features:['Todo Básico','8 clases grupales','App premium']},{name:'VIP',price:280000,days:30,color:'#FF4D00',features:['Todo Completo','Clases ilimitadas','Entrenador personal']},{name:'Anual',price:1200000,days:365,color:'#00FFC2',features:['Todo VIP','2 meses gratis','Prioridad reservas']}].map(p=><div key={p.name} style={{display:'flex',alignItems:'center',gap:16,padding:'14px 16px',background:'#161616',borderRadius:12,border:`1px solid ${p.color}20`}}>
              <div style={{width:6,height:50,borderRadius:3,background:p.color,flexShrink:0}}/>
              <div style={{flex:1}}><div style={{fontSize:14,fontWeight:700,color:'#f5f5f5',marginBottom:4}}>{p.name}</div><div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{p.features.map(f=><Badge key={f} small>{f}</Badge>)}</div></div>
              <div style={{textAlign:'right'}}><div style={{fontSize:18,fontWeight:700,color:p.color,fontFamily:'monospace'}}>{fmt(p.price).replace('COP','').trim()}</div><div style={{...T.label,marginTop:2}}>{p.days} días</div></div>
              <button style={{...T.btnSec,fontSize:11}}>Editar</button>
            </div>)}
          </div>
        </div>}
        {tab==='acceso'&&<div style={{...T.col,gap:14}}>
          <div style={T.card}><div style={T.h3}>Roles y permisos</div>
            {[['super_admin','Super Admin','Acceso total a todo el sistema','#a855f7',['Todo']],['admin','Administrador','Gestión completa sin eliminar datos','#E8FF00',['Miembros','Pagos','Reportes','Config']],['trainer','Entrenador','Solo sus clientes y clases','#00FFC2',['Mis clientes','Clases','Rutinas']],['receptionist','Recepcionista','Check-in y pagos básicos','#3b82f6',['Check-in','Pagos','Miembros (solo lectura)പ്പെടുത്തി']]].map(([role,name,desc,c,perms]: any)=><div key={role} style={{marginBottom:12,padding:'12px',background:'#161616',borderRadius:10}}>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}><Badge type={role}>{name}</Badge><span style={{fontSize:12,color:'#666'}}>{desc}</span></div>
              <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{perms.map((p: any)=><Badge key={p} small>{p}</Badge>)}</div>
            </div>)}
          </div>
        </div>}
        {tab==='notif'&&<div style={T.card}><div style={T.h3}>Configurar notificaciones</div>
          <div style={{...T.col,gap:10}}>
            {[['Nuevo miembro registrado','Email + WhatsApp',true],['Pago recibido','Email',true],['Membresía por vencer (7 días)','WhatsApp + SMS',true],['Miembro en riesgo de abandono','Email',true],['Stock bajo en inventario','Email',false],['Error en cobro automático','Email + SMS',true],['Nuevo lead recibido','WhatsApp',true],['Reporte diario automático','Email',false]].map(([name,ch,on]: any)=><div key={name} style={{display:'flex',alignItems:'center',gap:12,padding:'12px',background:'#161616',borderRadius:10}}>
              <div style={{flex:1}}><div style={{fontSize:12,fontWeight:600,color:'#ccc'}}>{name}</div><div style={{fontSize:11,color:'#555',marginTop:2}}>{ch}</div></div>
              <div style={{width:36,height:20,background:on?'#E8FF00':'#2a2a2a',borderRadius:10,cursor:'pointer',position:'relative'}}><div style={{position:'absolute',top:2,left:on?18:2,width:16,height:16,background:on?'#000':'#555',borderRadius:'50%',transition:'left 0.2s'}}/></div>
            </div>)}
          </div>
        </div>}
        {tab==='integraciones'&&<div style={T.card}><div style={T.h3}>Integraciones conectadas</div>
          <div style={{...T.col,gap:10}}>
            {[['💬','WhatsApp Business','360Dialog · Conectado','#00FFC2',true],['📧','Resend Email','API Key configurada · Activo','#3b82f6',true],['💳','Wompi Pagos','Llave pública configurada · Activo','#00FFC2',true],['📱','Nequi','Integración directa · Activo','#a855f7',true],['📊','Meta Ads','Token expirado · Reconectar','#FF3B30',false],['🗓','Google Calendar','Sin conectar','#555',false]].map(([icon,name,status,c,ok]: any)=><div key={name} style={{display:'flex',alignItems:'center',gap:12,padding:'12px',background:'#161616',borderRadius:10}}>
              <div style={{width:40,height:40,background:c+'20',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>{icon}</div>
              <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:'#f5f5f5'}}>{name}</div><div style={{fontSize:11,color:ok?'#555':'#FF3B30',marginTop:2}}>{status}</div></div>
              <button style={{...ok?T.btnSec:T.btnPrimary,fontSize:11}}>{ok?'Configurar':'Conectar'}</button>
            </div>)}
          </div>
        </div>}
        {tab==='facturacion'&&<div style={{...T.col,gap:14}}>
          <div style={T.card}><div style={T.h3}>Facturación electrónica DIAN</div><div style={{...T.col,gap:12}}>
            <div><label style={{...T.label,display:'block',marginBottom:6}}>Prefijo de factura</label><input defaultValue="PF" style={{...T.input,width:100}}/></div>
            <div><label style={{...T.label,display:'block',marginBottom:6}}>Resolución DIAN</label><input defaultValue="18764 / 2023-01-15" style={T.input}/></div>
            <div style={T.grid2}><div><label style={{...T.label,display:'block',marginBottom:6}}>Desde</label><input type="number" defaultValue={1} style={T.input}/></div><div><label style={{...T.label,display:'block',marginBottom:6}}>Hasta</label><input type="number" defaultValue={5000} style={T.input}/></div></div>
            <div style={{display:'flex',alignItems:'center',gap:8,padding:'12px',background:'#00FFC220',borderRadius:10,border:'1px solid #00FFC240'}}><span style={{fontSize:16}}>✅</span><span style={{fontSize:12,color:'#00FFC2'}}>Habilitada · Próxima factura: PF-1247</span></div>
            <div style={{display:'flex',justifyContent:'flex-end'}}><button style={T.btnPrimary}>Guardar configuración</button></div>
          </div></div>
        </div>}
      </div>
    </div>
  </div>;
}

// ══════════════════════════════════════════════════════════════════
// NAV CONFIG
// ══════════════════════════════════════════════════════════════════
const NAV=[
  {section:'Principal',items:[
    {id:'dashboard',    label:'Dashboard',        icon:'⊞',  badge:null},
    {id:'members',      label:'Miembros',         icon:'👥', badge:1284},
    {id:'classes',      label:'Clases',           icon:'🗓', badge:6},
    {id:'payments',     label:'Pagos',            icon:'💳', badge:null},
  ]},
  {section:'Operaciones',items:[
    {id:'training',     label:'Entrenamiento',    icon:'🏋️', badge:null},
    {id:'inventory',    label:'Inventario',       icon:'📦', badge:2},
    {id:'comms',        label:'Comunicaciones',   icon:'📢', badge:null},
    {id:'crm',          label:'Leads CRM',        icon:'🎯', badge:8},
    {id:'staff',        label:'Staff & RRHH',     icon:'👤', badge:null},
    {id:'gamify',       label:'Gamificación',     icon:'🏆', badge:null},
  ]},
  {section:'Análisis',items:[
    {id:'reports',      label:'Reportes',         icon:'📈', badge:null},
  ]},
  {section:'Sistema',items:[
    {id:'settings',     label:'Configuración',    icon:'⚙️', badge:null},
  ]},
];

const NOTIFS=[
  {type:'danger',  icon:'🔴', title:'38 miembros en riesgo',        body:'Sin asistir 15+ días',        time:'hace 5 min'},
  {type:'warning', icon:'💳', title:'12 pagos por vencer',          body:'Esta semana vencen membresías',time:'hace 22 min'},
  {type:'success', icon:'🎂', title:'3 cumpleaños hoy',             body:'Valentina, Andrés y Felipe',   time:'hoy'},
  {type:'info',    icon:'💰', title:'Pago $1,200,000 recibido',      body:'Andrés Castillo · Plan Anual', time:'hoy 08:52'},
];

// ══════════════════════════════════════════════════════════════════
// MAIN APP
// ══════════════════════════════════════════════════════════════════
export default function GymCRM() {
  const [page,setPage]=useState('dashboard');
  const [collapsed,setCollapsed]=useState(false);
  const [selectedMember,setSelectedMember]=useState<any>(null);
  const [notifCount,setNotifCount]=useState(4);
  const [cmdOpen,setCmdOpen]=useState(false);
  const [notifOpen,setNotifOpen]=useState(false);
  const [cmdQuery,setCmdQuery]=useState('');
  const [showNewMember,setShowNewMember]=useState(false);
  
  // Dynamic Data State
  const [data, setData] = useState<any>({
    members: [],
    staff: [],
    products: [],
    leads: [],
    campaigns: [],
    exercises: [],
    payments: [],
    stats: {
      activeMembers: 0,
      monthlyRevenue: 0,
      dailyAttendance: 0,
      churnRisk: 0
    }
  });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [
        { data: members },
        { data: staff },
        { data: products },
        { data: leads },
        { data: exercises },
        { data: payments }
      ] = await Promise.all([
        supabase.from('miembros_completos').select('*'),
        supabase.from('perfiles').select('*').neq('rol', 'miembro'),
        supabase.from('productos').select('*'),
        supabase.from('leads').select('*'),
        supabase.from('ejercicios').select('*'),
        supabase.from('pagos').select('*, miembros(nombre_completo, perfiles(url_avatar))').order('creado_en', { ascending: false }).limit(10)
      ]);

      // Simple transformation to match the UI expectations
      const transformedMembers = (members || []).map((m: any) => {
        const displayName = m.nombre_completo_display || m.nombre_completo || 'Sin nombre';
        return {
          id: m.id,
          name: displayName,
          email: m.email || '—',
        plan: m.nombre_plan || 'Sin plan',
        status: m.estado,
        tier: m.tier,
          avatar: displayName.split(' ').filter(Boolean).map((n:any)=>n[0]).join('').toUpperCase(),
          color: '#E8FF00', // Default color for demo
          visits: m.total_visitas || 0,
          churn: Math.floor(Math.random() * 40), // Placeholder logic
          joined: new Date(m.fecha_ingreso).toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }),
          lastVisit: m.ultima_visita ? 'hace poco' : 'nunca',
          memberCode: m.codigo_miembro,
          phone: m.telefono,
          goal: m.objetivos?.[0] || 'Fitness',
          points: m.puntos || 0
        };
      });

      const transformedStaff = (staff || []).map((s: any) => ({
        id: s.id,
        name: s.nombre_completo,
        role: s.rol,
        avatar: s.nombre_completo.split(' ').map((n:any)=>n[0]).join(''),
        color: '#00FFC2',
        specialties: ['Fitness'],
        phone: s.telefono,
        status: 'active',
        salary: 2000000,
        commission: 0
      }));

      const realRevenue = (payments || []).reduce((acc: number, curr: any) => acc + (Number(curr.monto) || 0), 0);

      setData({
        members: transformedMembers,
        staff: transformedStaff,
        products: products || [],
        leads: (leads || []).map((l: any) => ({
          id: l.id,
          name: l.nombre_completo,
          email: l.email,
          phone: l.telefono,
          status: l.estado,
          source: l.fuente,
          interest: l.interesado_en,
          notes: l.notas,
          date: new Date(l.creado_en).toLocaleDateString()
        })),
        campaigns: [], 
        exercises: exercises || [],
        payments: (payments || []).map((p: any) => {
          const mName = p.miembro?.perfil?.nombre_completo || p.miembros?.nombre_completo || 'Cliente';
          return {
            id: p.id,
            member: mName,
            amount: p.monto,
            method: p.metodo,
            status: p.estado === 'completado' ? 'completed' : p.estado === 'pendiente' ? 'pending' : 'failed',
            date: new Date(p.creado_en).toLocaleDateString(),
            plan: 'Mensual',
            avatar: mName.split(' ').map((n:any)=>n[0]).join(''),
            color: '#E8FF00'
          };
        }),
        stats: {
          activeMembers: transformedMembers.filter((m: any) => m.status === 'activo').length,
          monthlyRevenue: realRevenue,
          dailyAttendance: (members || []).reduce((acc: number, curr: any) => acc + (curr.total_visitas || 0), 0), // Placeholder logic for demo
          churnRisk: transformedMembers.filter((m: any) => m.churn > 25).length
        }
      });
    } catch (e) {
      console.error('Error fetching data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const h=(e: any)=>{
      if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();setCmdOpen(o=>!o);}
      if(e.key==='Escape'){setCmdOpen(false);setNotifOpen(false);}
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const renderContent = () => {
    if (showNewMember) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><div style={T.card}><h2>Nuevo Miembro</h2><button onClick={()=>setShowNewMember(false)}>Cerrar</button></div></div>;
    if (selectedMember) {
      if (selectedMember.isNew) {
        return <NewMemberForm onBack={() => setSelectedMember(null)} onSave={(m: any) => {
          setData((d: any) => ({ ...d, members: [m, ...d.members] }));
          setSelectedMember(null);
        }} />;
      }
      return <MemberProfile member={selectedMember} onBack={() => setSelectedMember(null)} />;
    }
    
    if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#E8FF00', fontSize: 24, fontWeight: 700 }}>Cargando PowerFit Pro...</div>;

    switch(page) {
      case 'dashboard': return <Dashboard onMemberClick={setSelectedMember} data={data} />;
      case 'members': return <MembersList onMemberClick={setSelectedMember} members={data.members} />;
      case 'classes': return <ClassesView />;
      case 'payments': return <PaymentsView payments={data.payments} />;
      case 'training': return <TrainingView exercises={data.exercises} members={data.members} />;
      case 'inventory': return <InventoryView products={data.products} />;
      case 'communications': return <CommunicationsView campaigns={data.campaigns} />;
      case 'leads': return <LeadsView leads={data.leads} />;
      case 'staff': return <StaffView staff={data.staff} />;
      case 'reports': return <ReportsView members={data.members} />;
      case 'gamification': return <GamificationView members={data.members} />;
      case 'settings': return <SettingsView />;
      default: return <Dashboard onMemberClick={setSelectedMember} data={data} />;
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: '#0a0a0a', color: '#f5f5f5', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* SIDEBAR */}
      <div style={{ width: collapsed ? 80 : 260, background: '#111', borderRight: '1px solid #1e1e1e', display: 'flex', flexDirection: 'column', transition: 'width 0.2s', zIndex: 10 }}>
        <div style={{ height: 60, display: 'flex', alignItems: 'center', padding: collapsed ? '0 20px' : '0 24px', borderBottom: '1px solid #1e1e1e', gap: 12 }}>
          <div style={{ width: 32, height: 32, background: '#E8FF00', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 900, fontSize: 18, flexShrink: 0 }}>P</div>
          {!collapsed && <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.03em' }}>PowerFit<span style={{ color: '#E8FF00' }}>.</span></span>}
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 12px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          {NAV.map(sec => (
            <div key={sec.section}>
              {!collapsed && <div style={{ fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 12px', marginBottom: 8 }}>{sec.section}</div>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {sec.items.map((item: any) => {
                  const active = page === item.id && !selectedMember;
                  return (
                    <button 
                      key={item.id} 
                      onClick={() => { setPage(item.id); setSelectedMember(null); }}
                      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: collapsed ? '10px 0' : '10px 12px', justifyContent: collapsed ? 'center' : 'flex-start', background: active ? '#E8FF0015' : 'transparent', border: 'none', borderRadius: 8, color: active ? '#E8FF00' : '#888', cursor: 'pointer', transition: 'all 0.15s' }}
                    >
                      <span style={{ fontSize: 18, filter: active ? 'drop-shadow(0 0 8px rgba(232,255,0,0.4))' : 'none' }}>{item.icon}</span>
                      {!collapsed && <span style={{ fontSize: 14, fontWeight: active ? 600 : 400, flex: 1, textAlign: 'left' }}>{item.label}</span>}
                      {!collapsed && item.badge && <span style={{ background: '#E8FF00', color: '#000', fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 10 }}>{item.badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '16px', borderTop: '1px solid #1e1e1e' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Avatar initials="AD" color="#00FFC2" size={36}/>
            {!collapsed && <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#f5f5f5', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Admin Root</div>
              <div style={{ fontSize: 11, color: '#666' }}>Super Admin</div>
            </div>}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* TOPBAR */}
        <div style={{ height: 60, background: '#0a0a0a', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button onClick={() => setCollapsed(!collapsed)} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 18 }}>☰</button>
            <button onClick={() => setCmdOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#111', border: '1px solid #2a2a2a', borderRadius: 8, padding: '6px 12px', color: '#666', cursor: 'pointer', width: 240 }}>
              <span style={{ fontSize: 14 }}>🔍</span>
              <span style={{ fontSize: 13, flex: 1, textAlign: 'left' }}>Buscar miembro, clase...</span>
              <span style={{ fontSize: 10, background: '#222', padding: '2px 4px', borderRadius: 4, color: '#888' }}>⌘K</span>
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button onClick={() => { setNotifOpen(!notifOpen); setNotifCount(0); }} style={{ position: 'relative', background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 20 }}>
              🔔
              {notifCount > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: '#FF3B30', color: '#fff', fontSize: 10, fontWeight: 800, width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>{notifCount}</span>}
            </button>
          </div>
        </div>

        {/* PAGE CONTENT */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            {renderContent()}
          </div>
        </div>
      </div>

      {/* COMMAND PALETTE */}
      <Modal open={cmdOpen} onClose={() => setCmdOpen(false)} title="Comandos">
        <input 
          autoFocus 
          value={cmdQuery} 
          onChange={e => setCmdQuery(e.target.value)} 
          placeholder="Buscar o escribir comando..." 
          style={{ ...T.input, fontSize: 16, padding: 14, marginBottom: 16 }}
        />
        <div style={{ ...T.col, gap: 4 }}>
          <div style={T.label}>Sugerencias</div>
          {['Ir a Dashboard', 'Nuevo miembro', 'Registrar pago', 'Crear campaña'].filter(c => c.toLowerCase().includes(cmdQuery.toLowerCase())).map((c, i) => (
            <button key={i} style={{ padding: '12px 16px', background: i === 0 ? '#1a1a1a' : 'transparent', border: 'none', borderRadius: 8, color: '#ccc', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#888' }}>⚡</span> {c}
            </button>
          ))}
        </div>
      </Modal>

      {/* NOTIFICATIONS PANEL */}
      {notifOpen && (
        <div style={{ position: 'absolute', top: 60, right: 24, width: 340, background: '#111', borderRadius: 12, border: '1px solid #2a2a2a', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', zIndex: 50, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #1e1e1e' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Notificaciones</span>
            <button style={{ background: 'none', border: 'none', color: '#00FFC2', fontSize: 11, cursor: 'pointer' }}>Marcar leídas</button>
          </div>
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {NOTIFS.map((n, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, padding: '16px 20px', borderBottom: '1px solid #1a1a1a', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.background = '#161616'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div style={{ fontSize: 20 }}>{n.icon}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#f5f5f5', marginBottom: 4 }}>{n.title}</div>
                  <div style={{ fontSize: 12, color: '#888', marginBottom: 6 }}>{n.body}</div>
                  <div style={{ fontSize: 10, color: '#555' }}>{n.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
