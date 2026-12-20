import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import { motion } from 'framer-motion'
import { ArrowRight, HeartHandshake, Home, LogOut, MapPin, Menu, PackageCheck, Search, Shirt, ShieldCheck, Truck, UserPlus, Users, X } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const api = axios.create({ baseURL: API })
const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [user,setUser] = useState(() => {
    const savedToken = localStorage.getItem('winteraid_token')
    const savedUser = localStorage.getItem('winteraid_user')
    if (!savedToken || !savedUser) {
      localStorage.removeItem('winteraid_token')
      localStorage.removeItem('winteraid_user')
      return null
    }
    try { return JSON.parse(savedUser) } catch {
      localStorage.removeItem('winteraid_token')
      localStorage.removeItem('winteraid_user')
      return null
    }
  })
  const [token,setToken] = useState(() => localStorage.getItem('winteraid_token'))
  useEffect(() => { api.defaults.headers.common.Authorization = token ? `Bearer ${token}` : '' }, [token])
  const login = data => { localStorage.setItem('winteraid_token',data.token); localStorage.setItem('winteraid_user',JSON.stringify(data.user)); setToken(data.token); setUser(data.user) }
  const logout = () => { localStorage.removeItem('winteraid_token'); localStorage.removeItem('winteraid_user'); setToken(null); setUser(null) }
  return <AuthContext.Provider value={{user,token,login,logout}}>{children}</AuthContext.Provider>
}
const useAuth = () => useContext(AuthContext)

function Protected({children,role}) {
  const {user}=useAuth()
  if(!user) return <Navigate to="/login" replace/>
  if(role && user.role!==role) return <Navigate to="/dashboard" replace/>
  return children
}

function Navbar() {
  const {user,logout}=useAuth(); const [open,setOpen]=useState(false); const navigate=useNavigate()
  const signOut=()=>{logout();navigate('/')}
  return <nav className="nav"><Link className="brand" to="/"><img className="nexora-logo" src="/nexora-logo.png" alt="Nexora"/></Link><button className="mobile-toggle" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button><div className={`nav-links ${open?'open':''}`}><Link to="/campaigns">Campaigns</Link>{user?<><Link to="/dashboard">Dashboard</Link><button className="btn-nav" onClick={signOut}><LogOut size={15}/> Logout</button></>:<><Link to="/login">Log in</Link><Link className="btn-nav" to="/register"><UserPlus size={15}/> Join Nexora</Link></>}</div></nav>
}

function Progress({campaign}) {
  const received=Object.values(campaign.received||{}).reduce((a,b)=>a+b,0)
  const required=campaign.requirements?.reduce((s,r)=>s+r.quantity,0)||0
  const percent=required?Math.min(100,Math.round(received/required*100)):0
  return <div><div className="progress-label"><span>{received} of {required} items received</span><b>{percent}%</b></div><div className="progress"><span style={{width:`${percent}%`}}/></div></div>
}

function CampaignCard({campaign}) {
  return <motion.article className="campaign-card" whileHover={{y:-5}}>
    <div className="card-image">
      {campaign.image?<img src={campaign.image} alt=""/>:<div className="image-fallback"><Shirt size={42}/></div>}
      <span className="status-pill">Active</span>
      {campaign.isDemo&&<span className="demo-badge"></span>}
    </div>
    <div className="card-body">
      <div className="ngo-line">
        <span className="ngo-avatar">{campaign.isDemo?'D':campaign.ngo?.name?.[0]||'N'}</span>
        <span><b>{campaign.isDemo?'':campaign.ngo?.name||'NGO Partner'}</b><small><MapPin size={12}/> {campaign.location}</small></span>
      </div>
      <h3>{campaign.title}</h3>
      <div className="item-tags">{campaign.requirements?.slice(0,3).map(r=><span key={r.itemName}>{r.itemName} <b>{r.quantity}</b></span>)}</div>
      <Progress campaign={campaign}/>
      <Link className="card-link" to={`/campaigns/${campaign._id}`}>View campaign <ArrowRight size={16}/></Link>
    </div>
  </motion.article>
}

function HomePage() {
  const [campaigns,setCampaigns]=useState([])
  useEffect(()=>{api.get('/campaigns').then(r=>setCampaigns(r.data.slice(0,3))).catch(()=>{})},[])
  return <><section className="hero"><div className="hero-copy"><motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}><span className="eyebrow"><HeartHandshake size={15}/> Community-powered relief</span><h1>Make This Winter<br/><em>Warmer</em> for Someone.</h1><p>Connect with NGOs, donate winter essentials and help deliver warmth to communities that need it.</p><div className="hero-actions"><Link className="btn-primary" to="/campaigns">Explore Campaigns <ArrowRight size={18}/></Link><Link className="btn-secondary" to="/register?role=ngo">Start a Campaign</Link><Link className="btn-text" to="/register?role=volunteer">Become a Volunteer</Link></div></motion.div></div><div className="hero-art"><div className="hero-photo"><img src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=85" alt="Community volunteers"/></div><div className="float-card float-one"><span><Users size={18}/></span><div><b>Stronger together</b><small>Community powered</small></div></div><div className="float-card float-two"><span><PackageCheck size={18}/></span><div><b>Verified relief</b><small>Tracked to delivery</small></div></div></div></section>
  <section className="how" id="how"><div className="section-heading"><span>HOW NEXORA WORKS</span><h2>From giving to delivering, in three simple steps.</h2></div><div className="steps"><article><span className="step-icon"><HeartHandshake/></span><b>01</b><h3>NGOs publish needs</h3><p>Organizations share campaigns and the winter essentials their communities require.</p></article><article><span className="step-icon orange"><Shirt/></span><b>02</b><h3>Donors pledge items</h3><p>People choose a campaign and pledge the exact supplies they can contribute.</p></article><article><span className="step-icon blue"><Truck/></span><b>03</b><h3>Volunteers deliver</h3><p>Volunteers collect, transport and complete verified relief deliveries.</p></article></div></section>
  <section className="featured"><div className="section-heading row-heading"><div><span>ACTIVE CAMPAIGNS</span><h2>Winter relief needs your help.</h2></div><Link className="text-link" to="/campaigns">View all campaigns <ArrowRight size={17}/></Link></div><div className="card-grid">{campaigns.length?campaigns.map(c=><CampaignCard key={c._id} campaign={c}/>):<div className="empty-card">No campaigns have been published yet.</div>}</div></section>
  <section className="impact" id="impact"><div><span>WHY NEXORA</span><h2>Built on transparency.<br/>Made for trust.</h2></div><div className="impact-grid"><article><ShieldCheck/><h3>Verified organizations</h3><p>Relief efforts are tied to real NGO accounts and campaign details.</p></article><article><PackageCheck/><h3>Confirmed receipts</h3><p>Only NGO-confirmed donations count toward campaign impact.</p></article><article><Truck/><h3>Tracked deliveries</h3><p>Every volunteer task is claimed and completed through the platform.</p></article></div></section>
  <section className="join"><div><span>JOIN OUR COMMUNITY</span><h2>There is a warmer future<br/>we can build together.</h2></div><Link className="btn-primary" to="/register">Join Nexora <ArrowRight size={18}/></Link></section><Footer/></>
}

function Footer() {
  return <footer><div className="footer-inner"><div><img className="footer-logo" src="/nexora-logo.png" alt="Nexora"/><p>Connecting communities with warmth, dignity and care.</p></div><div><strong>Platform</strong><Link to="/campaigns">Explore campaigns</Link><Link to="/register">Get involved</Link></div><div><strong>Community</strong><a href="#how">How it works</a><a href="#impact">Our impact</a></div></div><div className="footer-bottom">© 2026 Nexora. Built for a warmer tomorrow.</div></footer>
}

function Campaigns() {
  const [campaigns,setCampaigns]=useState([]); const [search,setSearch]=useState(''); const [location,setLocation]=useState(''); const [item,setItem]=useState('')
  const load=()=>api.get('/campaigns',{params:{search,location,item}}).then(r=>setCampaigns(r.data)).catch(()=>setCampaigns([]))
  useEffect(()=>{api.get('/campaigns').then(r=>setCampaigns(r.data)).catch(()=>setCampaigns([]))},[])
  return <main className="page"><div className="page-header"><span>COMMUNITY RELIEF</span><h1>Explore campaigns</h1><p>Find a winter-relief effort near you and pledge exactly what is needed.</p></div><div className="filters"><label><Search size={17}/><input placeholder="Search campaign" value={search} onChange={e=>setSearch(e.target.value)}/></label><label><MapPin size={17}/><input placeholder="Location" value={location} onChange={e=>setLocation(e.target.value)}/></label><select value={item} onChange={e=>setItem(e.target.value)}><option value="">All items</option><option>Blankets</option><option>Jackets</option><option>Sweaters</option><option>Socks</option></select><button className="btn-primary" onClick={load}>Apply</button></div><div className="card-grid">{campaigns.map(c=><CampaignCard key={c._id} campaign={c}/>)}{!campaigns.length&&<div className="empty-card">No campaigns match these filters.</div>}</div></main>
}

function CampaignDetails() {
  const {id}=useParams(); const {user,logout}=useAuth(); const navigate=useNavigate()
  const [campaign,setCampaign]=useState(null); const [itemName,setItemName]=useState(''); const [quantity,setQuantity]=useState(1); const [message,setMessage]=useState(null)
  const [submitting,setSubmitting]=useState(false); const submittingRef=useRef(false); const idempotencyKeyRef=useRef(null)
  useEffect(()=>{api.get(`/campaigns/${id}`).then(r=>{setCampaign(r.data);setItemName(r.data.requirements?.[0]?.itemName||'')}).catch(()=>setCampaign(null))},[id])
  const pledge=async e=>{e.preventDefault();if(submittingRef.current)return;submittingRef.current=true;setSubmitting(true);setMessage(null);const pledgeData={campaignId:id,itemName,quantity:Number(quantity)};try{const previousAttempt=idempotencyKeyRef.current;const isRetry=previousAttempt&&previousAttempt.campaignId===pledgeData.campaignId&&previousAttempt.itemName===pledgeData.itemName&&previousAttempt.quantity===pledgeData.quantity;const idempotencyKey=isRetry?previousAttempt.key:window.crypto.randomUUID();idempotencyKeyRef.current={...pledgeData,key:idempotencyKey};await api.post('/donations',pledgeData,{headers:{'Idempotency-Key':idempotencyKey}});idempotencyKeyRef.current=null;setMessage({text:'Your pledge has been submitted successfully.',error:false})}catch(err){const requiresLogin=err.response?.status===401;if(requiresLogin)logout();setMessage({text:requiresLogin?'Your session has expired. Please log in again.':err.response?.data?.message||'Unable to submit pledge',error:true})}finally{submittingRef.current=false;setSubmitting(false)}}
  if(!campaign)return <main className="page"><div className="empty-card">Campaign not found.</div></main>
  return <main className="detail-page">
    <div className="detail-hero">
      {campaign.image?<img src={campaign.image} alt=""/>:<div className="image-fallback detail-fallback"><Shirt size={64}/></div>}
      <div className="detail-overlay">
        <span className="status-pill">Active campaign</span>
        <h1>{campaign.title}</h1>
        <p><MapPin size={16}/> {campaign.location}</p>
      </div>
    </div>
    <div className="detail-layout">
      <div>
        <span className="kicker">ABOUT THIS CAMPAIGN</span>
        {campaign.isDemo&&<div className="demo-notice">DEMO DATA - This campaign is for demonstration only.</div>}
        <h2 className="campaign-description">{campaign.description}</h2>
        <div className="requirements">
          <h3>Items needed</h3>
          {campaign.requirements.map(r=>{
            const received=campaign.received?.[r.itemName]||0
            const pct=Math.min(100,Math.round(received/r.quantity*100))
            return <div className="requirement" key={r.itemName}>
              <div><b>{r.itemName}</b><span>{received} received of {r.quantity}</span></div>
              <div className="progress"><span style={{width:`${pct}%`}}/></div>
            </div>
          })}
        </div>
      </div>
      <aside className="pledge-box">
        <h3>{campaign.isDemo?'Demo campaign':'Pledge winter essentials'}</h3>
        {campaign.isDemo
          ? <div className="notice demo-notice"> - pledges are disabled.</div>
          : <>
            {message&&<div className={`notice ${message.error?'error':''}`}>{message.text}</div>}
            <form onSubmit={pledge}>
              <label>Item<select value={itemName} disabled={submitting} onChange={e=>setItemName(e.target.value)}>{campaign.requirements.map(r=><option key={r.itemName}>{r.itemName}</option>)}</select></label>
              <label>Quantity<input type="number" min="1" value={quantity} disabled={submitting} onChange={e=>setQuantity(e.target.value)}/></label>
              {user?.role==='donor'
                ? <button className="btn-primary full" disabled={submitting}>{submitting?'Submitting...':'Submit pledge'}</button>
                : user
                  ? <button className="btn-primary full" type="button" disabled>Donors only</button>
                  : <button className="btn-primary full" type="button" onClick={()=>navigate('/login',{state:{from:`/campaigns/${id}`}})}>Log in to pledge</button>}
            </form>
          </>}
      </aside>
    </div>
  </main>
}

function AuthPage({mode}) {
  const {login}=useAuth(); const navigate=useNavigate(); const location=useLocation(); const params=new URLSearchParams(window.location.search)
  const [form,setForm]=useState({name:'',email:'',password:'',role:params.get('role')||'donor',phone:'',location:''}); const [error,setError]=useState('')
  const submit=async e=>{e.preventDefault();setError('');try{const r=mode==='login'?await api.post('/auth/login',{email:form.email,password:form.password}):await api.post('/auth/register',form);login(r.data);navigate(mode==='login'&&location.state?.from?location.state.from:'/dashboard')}catch(err){setError(err.response?.data?.message||'Unable to continue')}}
  return <main className="auth-page"><div className="auth-art"><div><img className="auth-logo" src="/nexora-logo.png" alt="Nexora"/><blockquote>“Warmth becomes meaningful when it is shared.”</blockquote></div></div><div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><span className="kicker">{mode==='login'? 'WELCOME BACK':'JOIN THE COMMUNITY'}</span><h1>{mode==='login'? 'Log in to Nexora':'Create your account'}</h1>{error&&<div className="notice error">{error}</div>}<div className="field"><label>Email address</label><input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div><div className="field"><label>Password</label><input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div>  {mode==='register'&&<><div className="field"><label>Full name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div><div className="role-options">{['ngo','donor','volunteer'].map(role=><button type="button" className={form.role===role?'selected':''} onClick={()=>setForm({...form,role})} key={role}>{role}</button>)}</div><div className="field"><label>Location (city, area or state)</label><input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></div></>}<button className="btn-primary full">{mode==='login'?'Log in':'Create account'}</button>  <p className="auth-switch">{mode==='login'?<>New to Nexora? <Link to="/register">Create account</Link></>:<>Already have an account? <Link to="/login">Log in</Link></>}</p></form></div></main>
}

function DashLayout({title,subtitle,stats,children}) {
  const {user,logout}=useAuth(); const navigate=useNavigate()
  return <main className="dashboard"><aside className="dash-sidebar"><Link className="brand" to="/"><img className="nexora-logo dash-logo" src="/nexora-logo.png" alt="Nexora"/></Link><div className="dash-profile"><div>{user?.name?.[0]}</div><span><b>{user?.name}</b><small>{user?.role}</small></span></div><nav><Link className="active" to="/dashboard"><Home size={17}/> Overview</Link><button onClick={()=>{logout();navigate('/')}}><LogOut size={17}/> Log out</button></nav></aside><section className="dash-main"><header><div><span>DASHBOARD</span><h1>{title}</h1><p>{subtitle}</p></div><div className="avatar">{user?.name?.[0]}</div></header>{stats&&<div className="stat-grid">{stats.map((s,i)=><article key={i}><span className="stat-icon"><s.icon size={21}/></span><div><small>{s.label}</small><b>{s.value}</b></div></article>)}</div>}{children}</section></main>
}

function NearbyCommunity({title,people=[]}) {
  return <section className="nearby-community"><div className="dash-title"><h2>{title}</h2></div>{people.length?<div className="nearby-grid">{people.map(person=><article key={person.id}><span className="nearby-avatar">{person.name?.[0]}</span><div><b>{person.name}</b><small>{person.role}</small><span><MapPin size={12}/> {person.location}</span></div></article>)}</div>:<div className="empty-table">No matching people found near your location yet.</div>}</section>
}

function NgoDashboard({data,reload}) {
  const [form,setForm]=useState({title:'',description:'',location:'',startDate:'',endDate:''})
  const [requirements,setRequirements]=useState([{itemName:'Blankets',quantity:100}]); const [creating,setCreating]=useState(false)
  const create=async e=>{e.preventDefault();try{await api.post('/campaigns',{...form,requirements});setCreating(false);setForm({title:'',description:'',location:'',startDate:'',endDate:''});reload()}catch(err){alert(err.response?.data?.message||'Unable to create campaign')}}
  const updateDonation=async(id,status)=>{try{await api.patch(`/donations/${id}/status`,{status});reload()}catch(err){alert(err.response?.data?.message||'Unable to update donation')}}
  const stats=[{label:'Campaigns',value:data?.stats?.campaigns||0,icon:HeartHandshake},{label:'Pending pledges',value:data?.stats?.pendingDonations||0,icon:PackageCheck},{label:'Items received',value:data?.stats?.receivedItems||0,icon:Shirt},{label:'Tasks completed',value:data?.stats?.completedTasks||0,icon:Truck}]
  return <DashLayout title="NGO overview" subtitle="Manage campaigns and confirmed relief." stats={stats}><NearbyCommunity title="Nearby community" people={[...(data?.nearbyDonors||[]),...(data?.nearbyVolunteers||[])]}/><div className="dash-title"><h2>Your campaigns</h2><button className="btn-primary" onClick={()=>setCreating(!creating)}>+ New campaign</button></div>{creating&&<form className="campaign-form" onSubmit={create}><div className="form-grid"><label>Campaign name<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><label>Start date<input type="date" required value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label><label>End date<input type="date" required value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></label></div><label>Description<textarea required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><h3>Item requirements</h3>{requirements.map((r,i)=><div className="requirement-row" key={i}><input value={r.itemName} onChange={e=>setRequirements(requirements.map((x,j)=>j===i?{...x,itemName:e.target.value}:x))}/><input type="number" min="1" value={r.quantity} onChange={e=>setRequirements(requirements.map((x,j)=>j===i?{...x,quantity:Number(e.target.value)}:x))}/><button type="button" onClick={()=>setRequirements(requirements.filter((_,j)=>j!==i))}>×</button></div>)}<button type="button" className="text-link" onClick={()=>setRequirements([...requirements,{itemName:'',quantity:1}])}>+ Add item</button><button className="btn-primary" type="submit">Publish campaign</button></form>}<div className="campaign-table"><table><thead><tr><th>Campaign</th><th>Location</th><th>Status</th><th>Items needed</th></tr></thead><tbody>{data?.campaigns?.map(c=><tr key={c._id}><td><b>{c.title}</b></td><td>{c.location}</td><td><span className="table-pill">{c.status}</span></td><td>{c.requirements.reduce((s,r)=>s+r.quantity,0)}</td></tr>)}</tbody></table>{!data?.campaigns?.length&&<div className="empty-table">No campaigns yet.</div>}</div><div className="dash-title"><h2>Donation pledges</h2></div><div className="pledge-list">{data?.donations?.map(d=><article key={d._id}><div><span className="donor-dot">{d.donorId?.name?.[0]}</span><span><b>{d.donorId?.name}</b><small>{d.quantity} {d.itemName}</small></span></div><span className={`table-pill ${d.status}`}>{d.status}</span>{d.status==='pending'?<div className="row-actions"><button onClick={()=>updateDonation(d._id,'accepted')}>Accept</button><button onClick={()=>updateDonation(d._id,'rejected')}>Reject</button></div>:d.status==='accepted'?<button className="confirm" onClick={()=>updateDonation(d._id,'received')}>Confirm received</button>:null}</article>)}</div></DashLayout>
}

function DonorDashboard({data}) {
  const stats=[{label:'Total pledges',value:data?.stats?.pledges||0,icon:HeartHandshake},{label:'Received',value:data?.stats?.received||0,icon:PackageCheck},{label:'Pledged items',value:data?.stats?.pledgedItems||0,icon:Shirt}]
  return <DashLayout title="Donor overview" subtitle="Track your pledges and discover active needs near you." stats={stats}><NearbyCommunity title="Nearby NGOs & volunteers" people={[...(data?.nearbyNGOs||[]),...(data?.nearbyVolunteers||[])]}/><div className="dash-title"><h2>Your donation history</h2><Link className="text-link" to="/campaigns">Explore campaigns <ArrowRight size={16}/></Link></div><div className="pledge-list">{data?.donations?.map(d=><article key={d._id}><div><span className="donor-dot"><Shirt size={17}/></span><span><b>{d.campaignId?.title}</b><small>{d.quantity} {d.itemName}</small></span></div><span className={`table-pill ${d.status}`}>{d.status}</span></article>)}</div>{!data?.donations?.length&&<div className="empty-card compact">You have not made a pledge yet.</div>}</DashLayout>
}

function VolunteerDashboard({data,reload}) {
  const claim=async id=>{try{await api.post(`/tasks/${id}/claim`);reload()}catch(e){alert(e.response?.data?.message||'Unable to claim task')}}
  const update=async(id,status)=>{try{await api.patch(`/tasks/${id}/status`,{status});reload()}catch(e){alert(e.response?.data?.message||'Unable to update task')}}
  const stats=[{label:'Available',value:data?.stats?.available||0,icon:PackageCheck},{label:'Claimed',value:data?.stats?.claimed||0,icon:HeartHandshake},{label:'In progress',value:data?.stats?.inProgress||0,icon:Truck},{label:'Completed',value:data?.stats?.completed||0,icon:ShieldCheck}]
  return <DashLayout title="Volunteer overview" subtitle="Collect and deliver warmth to your community." stats={stats}><NearbyCommunity title="Nearby NGOs & donors" people={[...(data?.nearbyNGOs||[]),...(data?.nearbyDonors||[])]}/><div className="dash-title"><h2>Available tasks</h2></div><div className="task-grid">{data?.available?.map(t=><article key={t._id}><span className="task-icon"><Truck/></span><h3>{t.campaignId?.title}</h3><p>{t.description}</p><small><MapPin size={14}/> {t.location}</small><button className="btn-primary full" onClick={()=>claim(t._id)}>Claim task</button></article>)}</div>{!data?.available?.length&&<div className="empty-card compact">No available tasks right now.</div>}<div className="dash-title"><h2>Assigned tasks</h2></div><div className="pledge-list">{data?.assigned?.map(t=><article key={t._id}><div><span className="donor-dot"><Truck size={17}/></span><span><b>{t.campaignId?.title}</b><small>{t.description}</small></span></div><span className={`table-pill ${t.status}`}>{t.status.replace('_',' ')}</span>{t.status==='claimed'&&<button className="confirm" onClick={()=>update(t._id,'in_progress')}>Start</button>}{t.status==='in_progress'&&<button className="confirm" onClick={()=>update(t._id,'completed')}>Complete</button>}</article>)}</div></DashLayout>
}

function Dashboard() {
  const {user}=useAuth(); const [data,setData]=useState(null)
  const reload=()=>api.get(`/dashboard/${user.role}`).then(r=>setData(r.data)).catch(()=>{})
  useEffect(()=>{if(user)reload()},[user?.role])
  if(!user)return <Navigate to="/login"/>
  if(!data)return <main className="loading">Loading dashboard…</main>
  if(user.role==='ngo')return <NgoDashboard data={data} reload={reload}/>
  if(user.role==='donor')return <DonorDashboard data={data}/>
  return <VolunteerDashboard data={data} reload={reload}/>
}

export default function App() {
  return <AuthProvider><BrowserRouter><Navbar/><Routes><Route path="/" element={<HomePage/>}/><Route path="/campaigns" element={<Campaigns/>}/><Route path="/campaigns/:id" element={<CampaignDetails/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/></Routes></BrowserRouter></AuthProvider>
}
