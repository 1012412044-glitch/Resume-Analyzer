import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/api";

const FILTERS = [
  { key:"default",              label:"Best Match",          icon:"⭐", desc:"50% skills · 30% exp · 20% projects" },
  { key:"high_skills_high_exp", label:"High Skills + Exp",   icon:"🏆", desc:"60% skills · 20% exp · 20% projects" },
  { key:"low_skills_high_exp",  label:"High Experience",     icon:"📅", desc:"20% skills · 60% exp · 20% projects" },
  { key:"high_skills_low_exp",  label:"High Skills",         icon:"🚀", desc:"Sorted by skill score" },
  { key:"moderate",             label:"Moderate (50-50)",    icon:"⚖️", desc:"Balanced profiles near 50%" },
];

function ScoreRing({ score, size=64 }) {
  const r     = size/2 - 7;
  const circ  = 2 * Math.PI * r;
  const dash  = (Math.min(score,100)/100) * circ;
  const color = score>=70 ? "#10b981" : score>=50 ? "#f59e0b" : "#ef4444";
  return (
    <svg width={size} height={size} style={{ flexShrink:0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={6}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${size/2} ${size/2})`}/>
      <text x={size/2} y={size/2+5} textAnchor="middle"
        fontSize={12} fontWeight={800} fill={color}>
        {Math.round(score)}%
      </text>
    </svg>
  );
}

function ScoreBar({ label, value, color }) {
  return (
    <div className="score-bar-wrap">
      <div className="score-bar-header">
        <span>{label}</span>
        <span style={{ color }}>{Math.round(Math.min(value||0,100))}%</span>
      </div>
      <div className="score-bar-track">
        <div className="score-bar-fill"
          style={{ width:`${Math.min(value||0,100)}%`, background:color }}/>
      </div>
    </div>
  );
}

// ── Full Analysis Modal ───────────────────────────────────────────────────────
function AnalysisModal({ resume, onClose }) {
  const a          = resume.analysis || {};
  const score      = resume.score || 0;
  const scoreColor = score>=70 ? "#10b981" : score>=50 ? "#f59e0b" : "#ef4444";
  const colorClass = score>=70 ? "color-green" : score>=50 ? "color-yellow" : "color-red";

  const hasMatched  = Array.isArray(a.matched_skills)    && a.matched_skills.length > 0;
  const hasMissing  = Array.isArray(a.missing_skills)    && a.missing_skills.length > 0;
  const hasExtra    = Array.isArray(a.extra_skills)      && a.extra_skills.length   > 0;
  const hasProjects = Array.isArray(a.projects)          && a.projects.length       > 0;
  const hasCerts    = Array.isArray(a.certifications)    && a.certifications.length > 0;

  return (
    <div className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box">

        {/* Close */}
        <button className="modal-close" onClick={onClose}>✕</button>

        {/* Profile Header */}
        <div className="profile-header" style={{ marginBottom:20 }}>
          <div className="profile-avatar profile-avatar-lg">
            {(resume.name||"?")[0].toUpperCase()}
          </div>
          <div style={{ flex:1 }}>
            <div className="profile-name">{resume.name||"Unknown"}</div>
            <div className="profile-email">{resume.email}</div>
            <div className="profile-badges">
              <span className="badge badge-primary">{resume.domain}</span>
              <span className="badge badge-green">{resume.subdomain}</span>
              {a.experience_label && (
                <span className="badge badge-yellow">💼 {a.experience_label}</span>
              )}
            </div>
          </div>
          <div className={`score-circle score-circle-md ${colorClass}`}>
            <span className="score-circle-num-md">{Math.round(score)}</span>
            <span className="score-circle-label">/ 100</span>
          </div>
        </div>

        <div className="modal-divider" />

        {/* 1. Score Breakdown */}
        <div style={{ marginBottom:24 }}>
          <div className="section-title">📊 Score Breakdown</div>
          <ScoreBar label="Skill Match"  value={a.skill_score||0}      color="#4f46e5"/>
          <ScoreBar label="Experience"   value={a.experience_score||0}  color="#10b981"/>
          <ScoreBar label="Projects"     value={a.project_score||0}     color="#f59e0b"/>
          {hasCerts && (
            <ScoreBar label="Certifications"
              value={Math.min((Array.isArray(a.certifications) ? a.certifications.length : 0)*20,100)}
              color="#6366f1"/>
          )}
          <div className="divider"/>
          <ScoreBar label="⭐ Final Score" value={score} color={scoreColor}/>
        </div>

        {/* 2. Skills Analysis */}
        <div style={{ marginBottom:24 }}>
          <div className="section-title">🛠 Skills Analysis</div>

          {hasMatched && (
            <div style={{ marginBottom:14 }}>
              <div className="skills-section-label" style={{ color:"#16a34a" }}>
                ✅ Matched Skills
                <span className="skills-count"
                  style={{ background:"#dcfce7", color:"#16a34a" }}>
                  {a.matched_skills.length}
                </span>
              </div>
              <div className="tags-row">
                {a.matched_skills.map((s) => (
                  <span key={s} className="tag-matched">{s}</span>
                ))}
              </div>
            </div>
          )}

          {hasMissing && (
            <div style={{ marginBottom:14 }}>
              <div className="skills-section-label" style={{ color:"#dc2626" }}>
                ❌ Missing Skills
                <span className="skills-count"
                  style={{ background:"#fee2e2", color:"#dc2626" }}>
                  {a.missing_skills.length}
                </span>
              </div>
              <div className="tags-row">
                {a.missing_skills.map((s) => (
                  <span key={s} className="tag-missing">{s}</span>
                ))}
              </div>
            </div>
          )}

          {hasExtra && (
            <div>
              <div className="skills-section-label" style={{ color:"#7c3aed" }}>
                🔍 Extra Skills (AI Identified)
                <span className="skills-count"
                  style={{ background:"#f3e8ff", color:"#7c3aed" }}>
                  {a.extra_skills.length}
                </span>
              </div>
              <div className="tags-row">
                {a.extra_skills.map((s) => (
                  <span key={s} className="tag-extra">{s}</span>
                ))}
              </div>
            </div>
          )}

          {!hasMatched && !hasMissing && !hasExtra && (
            <p className="text-muted text-sm">No skill comparison data available.</p>
          )}
        </div>

        {/* 3. Experience */}
        <div style={{ marginBottom:24 }}>
          <div className="section-title">💼 Experience</div>
          <div className="experience-row">
            <div className="score-circle score-circle-sm color-green">
              <span className="score-circle-num-sm">
                {Math.round(a.experience_score||0)}
              </span>
              <span className="score-circle-label">/ 100</span>
            </div>
            <div>
              <div className="experience-text-title">
                {a.experience_label||"Not specified"}
              </div>
              <div className="experience-text-sub">
                {(a.experience_score||0)>=75
                  ? "Highly experienced — strong industry background."
                  : (a.experience_score||0)>=50
                  ? "Moderate experience — good potential."
                  : (a.experience_score||0)>=25
                  ? "Early career — junior or associate level."
                  : "Entry level / Fresher."}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Projects */}
        {hasProjects && (
          <div style={{ marginBottom:24 }}>
            <div className="section-title">
              🚀 Projects ({a.projects.length})
              <span className="text-muted text-sm" style={{ marginLeft:8 }}>
                · Score: {Math.round(a.project_score||0)}%
              </span>
            </div>
            <div className="project-grid">
              {a.projects.map((p, i) => (
                <div key={i}
                  className={`project-card project-card-${p.level}`}>
                  <div className="project-title">{p.title}</div>
                  {p.reasons && p.reasons.length > 0 && (
                    <div className="tags-row" style={{ marginBottom:6 }}>
                      {p.reasons.slice(0,3).map((r) => (
                        <span key={r} className="badge badge-primary"
                          style={{ fontSize:10, padding:"2px 8px" }}>
                          {r}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="project-footer">
                    <span className={`project-level project-level-${p.level}`}>
                      {p.level}
                    </span>
                    <span className="project-score">{p.score}/100</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Certifications */}
        {hasCerts && (
          <div style={{ marginBottom:24 }}>
            <div className="section-title">
              🎓 Certifications ({a.certifications.length})
            </div>
            <div className="cert-list">
              {a.certifications.map((c, i) => (
                <div key={i} className="cert-item">
                  <span>🎓</span>
                  <span>{c}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Final Summary Banner */}
        <div className="final-banner"
          style={{
            background: score>=70 ? "#f0fdf4" : score>=50 ? "#fffbeb" : "#fef2f2",
            border: `1.5px solid ${scoreColor}`
          }}>
          <div className="final-banner-title" style={{ color:scoreColor }}>
            {score>=70 ? "🎉 Strong Candidate!"
              : score>=50 ? "👍 Moderate Match"
              : "📈 Needs Improvement"}
          </div>
          <div className="final-banner-body">
            <span className="final-score-big" style={{ color:scoreColor }}>
              {Math.round(score)}%
            </span>
            {" "}Final Score &nbsp;·&nbsp;
            Skill: <strong>{Math.round(a.skill_score||0)}%</strong>
            &nbsp;·&nbsp;
            Experience: <strong>{Math.round(a.experience_score||0)}%</strong>
            &nbsp;·&nbsp;
            Projects: <strong>{Math.round(a.project_score||0)}%</strong>
            {hasCerts && (
              <> &nbsp;·&nbsp; Certs: <strong>{Array.isArray(a.certifications) ? a.certifications.length : 0}</strong></>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
function HRResumes() {
  const { domain, subdomain } = useParams();
  const navigate = useNavigate();
  const [resumes,       setResumes]       = useState([]);
  const [filter,        setFilter]        = useState("default");
  const [loading,       setLoading]       = useState(true);
  const [selected,      setSelected]      = useState(null);
  const [detail,        setDetail]        = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    API.get("/api/resumes", { params:{ domain, subdomain, filter } })
      .then((res) => setResumes(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [domain, subdomain, filter]);

  const handleClick = async (resume) => {
    setSelected(resume);
    setDetailLoading(true);
    try {
      const res = await API.get(`/api/resumes/${resume.id}`);
      setDetail(res.data);
    } catch {
      setDetail(resume);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleClose = () => { setSelected(null); setDetail(null); };
  const activeFilter = FILTERS.find((f) => f.key === filter);

  return (
    <div className="page page-lg">

      <span className="breadcrumb" onClick={() => navigate("/resumes")}>
        ← Back to Domains
      </span>

      <div style={{ margin:"12px 0 28px" }}>
        <h1 className="page-title">{subdomain} — Applicants</h1>
        <p className="text-muted text-sm">
          {domain} › {subdomain} ·{" "}
          <strong style={{ color:"#1e293b" }}>{resumes.length}</strong> candidates ·
          Click any row to view full analysis
        </p>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ marginBottom:28 }}>
        <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:"#374151" }}>
          🎯 Filter & Rank By:
        </div>
        <div className="filter-row">
          {FILTERS.map((f) => (
            <button key={f.key}
              className={`filter-tab ${filter===f.key?"active":""}`}
              onClick={() => setFilter(f.key)}>
              {f.icon} {f.label}
            </button>
          ))}
        </div>
        {activeFilter && (
          <div className="filter-hint">
            Formula: <strong>{activeFilter.desc}</strong>
          </div>
        )}
      </div>

      {/* Candidate List */}
      {loading ? (
        <div className="empty-state text-muted">Loading candidates...</div>
      ) : resumes.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📭</div>
          <p className="text-muted">
            No candidates for <strong>{subdomain}</strong> yet.
          </p>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {resumes.map((r, i) => (
            <div key={r.id} className="candidate-card"
              onClick={() => handleClick(r)}>
              <div className="candidate-row">

                {/* Rank */}
                <div className={`candidate-rank ${
                  i===0?"gold":i===1?"silver":i===2?"bronze":"other"}`}>
                  {i===0?"🥇":i===1?"🥈":i===2?"🥉":`#${i+1}`}
                </div>

                {/* Avatar */}
                <div className="candidate-avatar">
                  {(r.name||r.email||"?")[0].toUpperCase()}
                </div>

                {/* Info */}
                <div className="candidate-info">
                  <div className="candidate-name">{r.name||"Unknown"}</div>
                  <div className="candidate-email">{r.email}</div>
                  <div className="candidate-skills">
                    {(r.skills||[]).slice(0,5).map((s) => (
                      <span key={s} className="badge badge-primary"
                        style={{ fontSize:11 }}>{s}</span>
                    ))}
                    {(r.skills||[]).length > 5 && (
                      <span className="badge badge-gray" style={{ fontSize:11 }}>
                        +{r.skills.length-5} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Mini Bars */}
                <div className="mini-bars">
                  {[
                    { label:"Skills", value:r.skill_score||0,      color:"#4f46e5" },
                    { label:"Exp",    value:r.experience_score||0,  color:"#10b981" },
                    { label:"Proj",   value:r.project_score||0,     color:"#f59e0b" },
                  ].map((bar) => (
                    <div key={bar.label} className="mini-bar-row">
                      <span className="mini-bar-label">{bar.label}</span>
                      <div className="mini-bar-track">
                        <div className="mini-bar-fill"
                          style={{ width:`${Math.min(bar.value,100)}%`, background:bar.color }}/>
                      </div>
                      <span className="mini-bar-value" style={{ color:bar.color }}>
                        {Math.round(bar.value)}%
                      </span>
                    </div>
                  ))}
                </div>

                <ScoreRing score={r.score||0} size={60}/>
                <div className="candidate-arrow">›</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Loading Modal */}
      {selected && detailLoading && (
        <div className="modal-loading">
          <div className="modal-loading-box">🔍 Loading full analysis...</div>
        </div>
      )}

      {/* Analysis Modal */}
      {selected && !detailLoading && detail && (
        <AnalysisModal resume={detail} onClose={handleClose}/>
      )}
    </div>
  );
}

export default HRResumes;