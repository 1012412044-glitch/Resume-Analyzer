import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api/api";
import AnalyticsDashboard from "../components/AnalyticsDashboard";

const DOMAINS = {
  "Computer Science": { icon:"💻", color:"#4f46e5", bg:"#eef2ff",
    subdomains:[{name:"AIML",icon:"🤖"},{name:"Fullstack",icon:"🌐"}] },
  "Commerce":         { icon:"📊", color:"#10b981", bg:"#d1fae5",
    subdomains:[{name:"Finance",icon:"💰"},{name:"Accountant",icon:"📋"}] }
};

function HRDashboard() {
  const [jobs,   setJobs]   = useState([]);
  const [total,  setTotal]  = useState(0);
  const [loading,setLoading]= useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([API.get("/api/jobs"), API.get("/api/resumes")])
      .then(([j, r]) => { setJobs(j.data); setTotal(r.data.length); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this job?")) return;
    await API.delete(`/api/jobs/${id}`);
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  return (
    <div className="page">
      <h1 className="page-title">HR Dashboard</h1>
      <p className="page-subtitle">Manage postings, browse resumes and track analytics</p>

      {/* Stats */}
      <div className="grid-stats" style={{ marginBottom: 36 }}>
        {[
          { label:"Jobs Posted",   value:jobs.length, color:"#4f46e5", icon:"💼" },
          { label:"Total Resumes", value:total,       color:"#10b981", icon:"📄" },
          { label:"Domains",       value:2,            color:"#f59e0b", icon:"🗂️" },
          { label:"Sub-Domains",   value:4,            color:"#6366f1", icon:"📌" },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-icon">{s.icon}</div>
            <div className="stat-card-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-card-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Analytics */}
      <h2 style={{ fontSize:18, fontWeight:700, marginBottom:4 }}>📈 Analytics</h2>
      <AnalyticsDashboard />

      {/* Browse Domains */}
      <h2 style={{ fontSize:18, fontWeight:700, margin:"36px 0 16px" }}>
        📁 Browse Resumes by Domain
      </h2>
      <div className="grid-2" style={{ marginBottom:36 }}>
        {Object.entries(DOMAINS).map(([domain, info]) => (
          <div key={domain} className="card">
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
              <span style={{ fontSize:20 }}>{info.icon}</span>
              <h3 style={{ margin:0, fontWeight:700, fontSize:15 }}>{domain}</h3>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {info.subdomains.map((sub) => (
                <div key={sub.name}
                  className="subdomain-card"
                  onClick={() => navigate(`/resumes/${encodeURIComponent(domain)}/${encodeURIComponent(sub.name)}`)}
                  style={{ background: info.bg }}
                >
                  <span style={{ fontSize:18 }}>{sub.icon}</span>
                  <span style={{ fontWeight:700, color:info.color, marginLeft:10 }}>
                    {sub.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Posted Jobs */}
      <div className="app-header-row">
        <h2 style={{ fontSize:18, fontWeight:700, margin:0 }}>💼 Posted Jobs</h2>
        <Link to="/post-job">
          <button className="btn btn-primary">+ Post New Job</button>
        </Link>
      </div>

      {loading ? (
        <div className="empty-state"><div className="text-muted">Loading...</div></div>
      ) : jobs.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📭</div>
          <p className="text-muted">No jobs posted yet.</p>
          <Link to="/post-job">
            <button className="btn btn-primary" style={{ marginTop:12 }}>
              Post First Job
            </button>
          </Link>
        </div>
      ) : (
        <div className="grid-auto" style={{ marginTop:16 }}>
          {jobs.map((job) => (
            <div key={job.id} className="job-card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div>
                  <div style={{ fontWeight:800, fontSize:16 }}>{job.role}</div>
                  <div className="text-muted text-sm" style={{ marginTop:3 }}>
                    {job.domain} › {job.subdomain}
                  </div>
                </div>
                <button className="btn btn-danger"
                  style={{ padding:"4px 10px", fontSize:12 }}
                  onClick={() => handleDelete(job.id)}>
                  🗑 Delete
                </button>
              </div>
              {job.salary && (
                <div style={{ color:"#10b981", fontWeight:700, marginTop:8, fontSize:13 }}>
                  💰 {job.salary}
                </div>
              )}
              {job.description && (
                <p className="text-muted text-sm" style={{ marginTop:8, lineHeight:1.5 }}>
                  {job.description.substring(0,120)}{job.description.length>120?"…":""}
                </p>
              )}
              <div className="tags-row" style={{ marginTop:12 }}>
                {(job.skills||[]).map((s) => (
                  <span key={s} className="badge badge-primary">{s}</span>
                ))}
              </div>
              <button className="btn btn-primary"
                style={{ width:"100%", marginTop:14 }}
                onClick={() => navigate(`/resumes/${encodeURIComponent(job.domain)}/${encodeURIComponent(job.subdomain)}`)}>
                View Resumes →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HRDashboard;