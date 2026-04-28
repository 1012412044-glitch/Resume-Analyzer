import React, { useEffect, useState } from "react";
import API from "../api/api";

function ScoreBar({ label, value, color }) {
  return (
    <div className="score-bar-wrap">
      <div className="score-bar-header">
        <span>{label}</span>
        <span style={{ color }}>{Math.round(Math.min(value||0,100))}%</span>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-fill"
          style={{ width:`${Math.min(value||0,100)}%`, background:color }} />
      </div>
    </div>
  );
}

function ResumeAnalytics({ user }) {
  const [resumes,  setResumes]  = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    API.get("/api/my-resume")
      .then((res) => {
        setResumes(res.data);
        if (res.data.length > 0) setSelected(res.data[0]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="empty-state text-muted">Loading your analysis...</div>
  );

  if (resumes.length === 0) return (
    <div className="page page-sm empty-state">
      <div className="empty-icon">📤</div>
      <h2 style={{ fontWeight:800, fontSize:22, marginBottom:10 }}>
        No Resumes Uploaded Yet
      </h2>
      <p className="text-muted">
        Go to <strong>Jobs</strong>, pick a job and upload your resume
        to see your AI analysis here.
      </p>
    </div>
  );

  const r          = selected;
  const score      = r?.score || 0;
  const scoreColor = score>=70 ? "#10b981" : score>=50 ? "#f59e0b" : "#ef4444";
  const colorClass = score>=70 ? "color-green" : score>=50 ? "color-yellow" : "color-red";

  return (
    <div className="page page-md">
      <h1 className="page-title">My Resume Analysis</h1>
      <p className="page-subtitle">See how your resume matches each job</p>

      {/* Tabs */}
      {resumes.length > 1 && (
        <div className="tab-row">
          {resumes.map((res) => (
            <button key={res.id}
              className={`tab-btn ${selected?.id===res.id?"active":""}`}
              onClick={() => setSelected(res)}>
              {res.subdomain}
            </button>
          ))}
        </div>
      )}

      {r && (
        <>
          {/* Profile */}
          <div className="card" style={{ marginBottom:20 }}>
            <div className="profile-header">
              <div className="profile-avatar">
                {(r.name||user?.email||"U")[0].toUpperCase()}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:800, fontSize:17 }}>{r.name||"Unknown"}</div>
                <div className="text-muted text-sm" style={{ marginTop:2 }}>{r.email}</div>
                <div className="profile-badges" style={{ marginTop:8 }}>
                  <span className="badge badge-primary">{r.domain}</span>
                  <span className="badge badge-green">{r.subdomain}</span>
                </div>
              </div>
              <div className={`score-circle score-circle-md ${colorClass}`}>
                <span className="score-circle-num-md">{Math.round(score)}</span>
                <span className="score-circle-label">/ 100</span>
              </div>
            </div>
          </div>

          {/* Score Message */}
          <div className={`score-msg ${score>=70?"score-msg-green":score>=50?"score-msg-yellow":"score-msg-red"}`}>
            {score>=70
              ? "🎉 Strong match! Your resume aligns well with the job."
              : score>=50
              ? "👍 Moderate match. Add missing skills to improve."
              : "📈 Low match. Consider adding more relevant skills."}
          </div>

          {/* Score + Skills */}
          <div className="card" style={{ marginBottom:20 }}>
            {/* Score percentage row */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20, paddingBottom:20, borderBottom:"2px solid #f1f5f9" }}>
              <div>
                <div className="text-muted text-sm">Resume Match Score</div>
                <div style={{ fontSize:36, fontWeight:800, color:scoreColor, marginTop:2 }}>
                  {Math.round(score)}%
                </div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div className="text-sm text-muted" style={{ marginBottom:4 }}>
                  Skills: <strong style={{ color:"#4f46e5" }}>{Math.round(r.skill_score||0)}%</strong>
                </div>
                <div className="text-sm text-muted" style={{ marginBottom:4 }}>
                  Experience: <strong style={{ color:"#10b981" }}>{Math.round(r.experience_score||0)}%</strong>
                </div>
                <div className="text-sm text-muted">
                  Projects: <strong style={{ color:"#f59e0b" }}>{Math.round(r.project_score||0)}%</strong>
                </div>
              </div>
            </div>

            {/* Matched Skills */}
            {r.skills?.length > 0 && (
              <div style={{ marginBottom:18 }}>
                <div className="skills-section-label" style={{ color:"#16a34a" }}>
                  ✅ Matched Skills
                  <span className="skills-count" style={{ background:"#dcfce7", color:"#16a34a" }}>
                    {r.skills.length}
                  </span>
                </div>
                <div className="tags-row">
                  {r.skills.map((s) => (
                    <span key={s} className="tag-matched">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Missing Skills */}
            {r.missing_skills?.length > 0 && (
              <div>
                <div className="skills-section-label" style={{ color:"#dc2626" }}>
                  ❌ Missing Skills
                  <span className="skills-count" style={{ background:"#fee2e2", color:"#dc2626" }}>
                    {r.missing_skills.length}
                  </span>
                </div>
                <div className="tags-row">
                  {r.missing_skills.map((s) => (
                    <span key={s} className="tag-missing">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {!r.skills?.length && !r.missing_skills?.length && (
              <p className="text-muted text-sm">
                No skills detected. Make sure your resume clearly lists skills.
              </p>
            )}
          </div>

          {/* All Applications */}
          {resumes.length > 1 && (
            <div className="card">
              <div className="section-title">📋 My Applications</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {resumes.map((res) => {
                  const c = res.score>=70?"#10b981":res.score>=50?"#f59e0b":"#ef4444";
                  return (
                    <div key={res.id}
                      className={`tab-btn ${selected?.id===res.id?"active":""}`}
                      style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 16px", borderRadius:10, cursor:"pointer", textAlign:"left" }}
                      onClick={() => setSelected(res)}>
                      <div>
                        <div style={{ fontWeight:700, fontSize:14 }}>
                          {res.domain} › {res.subdomain}
                        </div>
                        <div className="text-muted text-sm" style={{ marginTop:2 }}>
                          {res.email}
                        </div>
                      </div>
                      <div style={{ fontSize:18, fontWeight:800, color:c }}>
                        {Math.round(res.score||0)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ResumeAnalytics;