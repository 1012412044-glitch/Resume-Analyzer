import React, { useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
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
          style={{ width:`${Math.min(value||0,100)}%`, background:color }}/>
      </div>
    </div>
  );
}

function ResultPanel({ result, job, onAcceptSwitch, switchAccepted }) {
  const score      = result.final_score || 0;
  const scoreColor = score>=70 ? "#10b981" : score>=50 ? "#f59e0b" : "#ef4444";
  const colorClass = score>=70 ? "color-green" : score>=50 ? "color-yellow" : "color-red";

  // ✅ FIXED: was using undefined variable `a` — changed to `result`
  const hasMatched  = Array.isArray(result.matched_skills) && result.matched_skills.length > 0;
  const hasMissing  = Array.isArray(result.missing_skills) && result.missing_skills.length > 0;
  const hasExtra    = Array.isArray(result.extra_skills)   && result.extra_skills.length   > 0;
  const hasProjects = Array.isArray(result.projects)       && result.projects.length       > 0;
  const hasCerts    = Array.isArray(result.certifications) && result.certifications.length > 0;

  return (
    <div>
      {/* Overall Score */}
      <div className="card" style={{ textAlign:"center", marginBottom:20 }}>
        <div className="text-muted text-sm" style={{ marginBottom:14 }}>
          Overall Match Score
        </div>
        <div className={`score-circle score-circle-lg ${colorClass}`}
          style={{ margin:"0 auto 14px" }}>
          <span className="score-circle-num-lg">{Math.round(score)}</span>
          <span className="score-circle-label">/ 100</span>
        </div>
        <div style={{ fontWeight:600, color:scoreColor }}>
          {score>=70 ? "🎉 Strong Match!"
            : score>=50 ? "👍 Moderate Match"
            : "📈 Needs Improvement"}
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="card" style={{ marginBottom:20 }}>
        <div className="section-title">📊 Score Breakdown</div>
        <ScoreBar label="Skill Match"  value={result.skill_score||0}     color="#4f46e5"/>
        <ScoreBar label="Experience"   value={result.experience_score||0} color="#10b981"/>
        <ScoreBar label="Projects"     value={result.project_score||0}    color="#f59e0b"/>
        {hasCerts && (
          <ScoreBar label="Certifications"
            value={Math.min((Array.isArray(result.certifications) ? result.certifications.length : 0)*20,100)}
            color="#6366f1"/>
        )}
        <div className="divider"/>
        <ScoreBar label="⭐ Final Score" value={score} color={scoreColor}/>
      </div>

      {/* Skills */}
      <div className="card" style={{ marginBottom:20 }}>
        <div className="section-title">🛠 Skills Analysis</div>

        {hasMatched && (
          <div style={{ marginBottom:14 }}>
            <div className="skills-section-label" style={{ color:"#16a34a" }}>
              ✅ Matched Skills
              <span className="skills-count"
                style={{ background:"#dcfce7", color:"#16a34a" }}>
                {result.matched_skills.length}
              </span>
            </div>
            <div className="tags-row">
              {result.matched_skills.map((s) => (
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
                {result.missing_skills.length}
              </span>
            </div>
            <div className="tags-row">
              {result.missing_skills.map((s) => (
                <span key={s} className="tag-missing">{s}</span>
              ))}
            </div>
          </div>
        )}

        {hasExtra && (
          <div>
            <div className="skills-section-label" style={{ color:"#7c3aed" }}>
              🔍 AI Identified Extra Skills
              <span className="skills-count"
                style={{ background:"#f3e8ff", color:"#7c3aed" }}>
                {result.extra_skills.length}
              </span>
            </div>
            <div className="tags-row">
              {result.extra_skills.map((s) => (
                <span key={s} className="tag-extra">{s}</span>
              ))}
            </div>
          </div>
        )}

        {!hasMatched && !hasMissing && !hasExtra && (
          <p className="text-muted text-sm">No skill comparison data available.</p>
        )}
      </div>

      {/* Projects */}
      {hasProjects && (
        <div className="card" style={{ marginBottom:20 }}>
          <div className="section-title">
            🚀 Projects ({result.projects.length})
            <span className="text-muted text-sm" style={{ marginLeft:8 }}>
              · Score: {Math.round(result.project_score||0)}%
            </span>
          </div>
          <div className="project-grid">
            {result.projects.map((p, i) => (
              <div key={i} className={`project-card project-card-${p.level}`}>
                <div className="project-title">{p.title}</div>
                {p.reasons?.length > 0 && (
                  <div className="tags-row" style={{ marginBottom:6 }}>
                    {p.reasons.slice(0,3).map((r) => (
                      <span key={r} className="badge badge-primary"
                        style={{ fontSize:10, padding:"2px 8px" }}>{r}</span>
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

      {/* Certifications */}
      {hasCerts && (
        <div className="card" style={{ marginBottom:20 }}>
          <div className="section-title">
            🎓 Certifications ({result.certifications.length})
          </div>
          <div className="cert-list">
            {result.certifications.map((c, i) => (
              <div key={i} className="cert-item">
                <span>🎓</span><span>{c}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Domain Suggestion */}
      {result.suggest_switch && result.suggested_subdomain && !switchAccepted && (
        <div className="suggest-box">
          <div className="suggest-title">💡 AI Domain Suggestion</div>
          <p className="suggest-body">
            Your resume skills better match{" "}
            <strong style={{ color:"#d97706" }}>
              {result.suggested_subdomain.toUpperCase()}
            </strong>{" "}
            than <strong>{job?.subdomain}</strong>. Add your resume there too?
          </p>
          <div className="tags-row">
            <button className="btn btn-warning"
              onClick={onAcceptSwitch}>
              ✅ Yes, Add to {result.suggested_subdomain.toUpperCase()}
            </button>
            <button className="btn btn-secondary">No thanks</button>
          </div>
        </div>
      )}

      {switchAccepted && (
        <div className="suggest-accepted">
          ✅ Resume also added to{" "}
          <strong>{result.suggested_subdomain?.toUpperCase()}</strong>!
        </div>
      )}
    </div>
  );
}

function UploadResume({ user }) {
  const { jobId }  = useParams();
  const location   = useLocation();
  const navigate   = useNavigate();
  const job        = location.state?.job;

  const [file,           setFile]           = useState(null);
  const [dragging,       setDragging]       = useState(false);
  const [loading,        setLoading]        = useState(false);
  const [result,         setResult]         = useState(null);
  const [error,          setError]          = useState("");
  const [switchAccepted, setSwitchAccepted] = useState(false);

  const handleFile = (f) => {
    if (!f) return;
    const validExt = f.name.endsWith(".pdf") || f.name.endsWith(".docx");
    if (!validExt) return setError("Please upload a PDF or DOCX file only.");
    setFile(f);
    setError("");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleAnalyze = async () => {
    if (!file) return setError("Please select a resume file first.");
    setLoading(true);
    setError("");
    const fd = new FormData();
    fd.append("file",      file);
    fd.append("job_id",    jobId||"");
    fd.append("domain",    job?.domain||"");
    fd.append("subdomain", job?.subdomain||"");
    try {
      const res = await API.post("/api/upload-resume", fd, {
        headers: { "Content-Type":"multipart/form-data" }
      });
      if (res.data.error) throw new Error(res.data.error);
      setResult(res.data.analysis);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptSwitch = async () => {
    if (!result) return;
    const DOMAIN_MAP = {
      aiml:"Computer Science", fullstack:"Computer Science",
      finance:"Commerce", accountant:"Commerce"
    };
    const sugSub    = result.suggested_subdomain;
    const sugDomain = DOMAIN_MAP[sugSub?.toLowerCase()] || job?.domain;
    try {
      await API.post("/api/suggest-domain", {
        resume_id:           result.resume_id,
        suggested_subdomain: sugSub,
        suggested_domain:    sugDomain
      });
      setSwitchAccepted(true);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="page page-sm">

      <span className="breadcrumb" onClick={() => navigate("/")}>
        ← Back to Jobs
      </span>

      {/* Job Info */}
      {job && (
        <div className="card" style={{ margin:"16px 0 28px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <div style={{ fontWeight:800, fontSize:17 }}>{job.role}</div>
              <div className="text-muted text-sm" style={{ marginTop:3 }}>
                {job.domain} › {job.subdomain}
              </div>
            </div>
            {job.salary && (
              <div style={{ color:"#10b981", fontWeight:700, fontSize:13 }}>
                💰 {job.salary}
              </div>
            )}
          </div>
          {job.skills?.length > 0 && (
            <div style={{ marginTop:12 }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#374151", marginBottom:6 }}>
                Required Skills:
              </div>
              <div className="tags-row">
                {job.skills.map((s) => (
                  <span key={s} className="badge badge-primary">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <h1 className="page-title">Upload Your Resume</h1>
      <p className="text-muted" style={{ marginBottom:24 }}>
        Upload PDF or DOCX. Our AI will analyze and score instantly.
      </p>

      {error && <div className="auth-error">⚠️ {error}</div>}

      {!result ? (
        <>
          {/* Drop Zone */}
          <div
            className={`dropzone ${dragging?"drag":""} ${file?"has-file":""}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById("resumeInput").click()}
          >
            <div className="dropzone-icon">{file?"✅":"📄"}</div>
            <div className="dropzone-title">
              {file ? file.name : "Drop resume here or click to browse"}
            </div>
            <div className="dropzone-sub">
              {file
                ? `${(file.size/1024).toFixed(1)} KB · Ready to analyze`
                : "PDF or DOCX · Max 10MB"}
            </div>
            <input id="resumeInput" type="file" accept=".pdf,.docx"
              style={{ display:"none" }}
              onChange={(e) => handleFile(e.target.files[0])}/>
          </div>

          {file && (
            <div className="dropzone-remove"
              onClick={() => setFile(null)}>
              Remove file
            </div>
          )}

          <button className="btn btn-primary btn-full"
            style={{ marginTop:20 }}
            onClick={handleAnalyze}
            disabled={!file || loading}>
            {loading ? "🔍 AI is analyzing your resume..." : "Analyze Resume"}
          </button>

          {loading && (
            <p className="text-muted text-sm" style={{ textAlign:"center", marginTop:12 }}>
              Extracting skills, experience, projects and certifications...
            </p>
          )}
        </>
      ) : (
        <>
          <div className="auth-success" style={{ marginBottom:20 }}>
            ✅ Resume analyzed successfully!
          </div>
          <ResultPanel
            result={result}
            job={job}
            onAcceptSwitch={handleAcceptSwitch}
            switchAccepted={switchAccepted}
          />
          <button className="btn btn-secondary btn-full" style={{ marginTop:10 }}
            onClick={() => { setResult(null); setFile(null); setSwitchAccepted(false); }}>
            Upload Another Resume
          </button>
        </>
      )}
    </div>
  );
}

export default UploadResume;