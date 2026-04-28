import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

const DOMAIN_MAP = {
  aiml:       { domain: "Computer Science", color: "#4f46e5", bg: "#eef2ff", icon: "🤖" },
  fullstack:  { domain: "Computer Science", color: "#10b981", bg: "#d1fae5", icon: "🌐" },
  finance:    { domain: "Commerce",         color: "#f59e0b", bg: "#fef3c7", icon: "💰" },
  accountant: { domain: "Commerce",         color: "#6366f1", bg: "#ede9fe", icon: "📋" },
};

function ScoreBar({ label, value, color }) {
  const pct = Math.min(value || 0, 100);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600, textTransform: "capitalize" }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 800, color }}>{Math.round(pct)}%</span>
      </div>
      <div style={{ background: "#f1f5f9", borderRadius: 6, height: 8, overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: "100%",
          background: color, borderRadius: 6,
          transition: "width 0.8s ease"
        }} />
      </div>
    </div>
  );
}

function DomainSuggestion({ user }) {
  const navigate = useNavigate();
  const [resumes, setResumes]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [accepted, setAccepted] = useState({});  // resumeId -> subdomain

  useEffect(() => {
    API.get("/api/my-resume")
      .then((res) => setResumes(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleAccept = async (resume, suggestedSub) => {
    const info = DOMAIN_MAP[suggestedSub?.toLowerCase()];
    if (!info) return;

    try {
      await API.post("/api/suggest-domain", {
        resume_id:           resume.id,
        suggested_subdomain: suggestedSub,
        suggested_domain:    info.domain
      });
      setAccepted((prev) => ({ ...prev, [resume.id]: suggestedSub }));
    } catch (err) {
      console.error("Accept error:", err);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 80, textAlign: "center", color: "#94a3b8" }}>
        Loading your resume data...
      </div>
    );
  }

  if (resumes.length === 0) {
    return (
      <div style={{ padding: "40px", textAlign: "center", maxWidth: 500, margin: "0 auto" }}>
        <div style={{ fontSize: 60, marginBottom: 16 }}>📤</div>
        <h2 style={{ fontWeight: 800, margin: "0 0 10px" }}>No Resumes Yet</h2>
        <p style={{ color: "#64748b", lineHeight: 1.6 }}>
          Upload a resume from the Jobs page first to see domain suggestions.
        </p>
        <button
          className="primary-btn"
          style={{ marginTop: 16 }}
          onClick={() => navigate("/")}
        >
          Browse Jobs
        </button>
      </div>
    );
  }

  // Only show resumes that have a suggestion
  const resumesWithSuggestion = resumes.filter(
    (r) => r.suggested_subdomain && r.suggested_subdomain !== r.subdomain
  );

  return (
    <div style={{ padding: "40px", maxWidth: 800, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <span
          style={{ fontSize: 13, color: "#64748b", cursor: "pointer", fontWeight: 500 }}
          onClick={() => navigate("/my-analysis")}
        >
          ← Back to My Analysis
        </span>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: "12px 0 6px", letterSpacing: "-0.5px" }}>
          AI Domain Suggestions
        </h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Our AI has analyzed your resume and found better matching domains for you
        </p>
      </div>

      {/* All Resumes */}
      {resumes.map((resume) => {
        const domainScores = resume.domain_scores || {};
        const currentSub   = resume.subdomain?.toLowerCase();
        const suggestedSub = resume.suggested_subdomain?.toLowerCase();
        const hasSuggestion = suggestedSub && suggestedSub !== currentSub;
        const wasAccepted   = accepted[resume.id];
        const currentInfo   = DOMAIN_MAP[currentSub]   || { color: "#64748b", bg: "#f1f5f9", icon: "📄" };
        const suggestedInfo = DOMAIN_MAP[suggestedSub] || { color: "#4f46e5", bg: "#eef2ff", icon: "💡" };

        return (
          <div key={resume.id} className="glass-card" style={{ marginBottom: 20 }}>

            {/* Resume Header */}
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "flex-start", marginBottom: 20
            }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 17, color: "#1e293b" }}>
                  {resume.name || "Unknown"}
                </div>
                <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 3 }}>{resume.email}</div>
                <div style={{ marginTop: 8 }}>
                  <span style={{
                    background: currentInfo.bg, color: currentInfo.color,
                    padding: "4px 12px", borderRadius: 20,
                    fontSize: 12, fontWeight: 700
                  }}>
                    {currentInfo.icon} Current: {resume.subdomain}
                  </span>
                </div>
              </div>
              <div style={{
                fontSize: 28, fontWeight: 800,
                color: resume.score >= 70 ? "#10b981" : resume.score >= 50 ? "#f59e0b" : "#ef4444"
              }}>
                {Math.round(resume.score || 0)}%
              </div>
            </div>

            {/* Domain Score Comparison */}
            {Object.keys(domainScores).length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 10 }}>
                  📊 Your Resume Score by Domain:
                </div>
                {Object.entries(domainScores)
                  .sort((a, b) => b[1] - a[1])
                  .map(([sub, score]) => {
                    const info  = DOMAIN_MAP[sub.toLowerCase()] || {};
                    const isTop = sub.toLowerCase() === suggestedSub;
                    return (
                      <div key={sub} style={{
                        padding: isTop ? "10px 12px" : "0",
                        background: isTop ? info.bg || "#f8fafc" : "transparent",
                        borderRadius: isTop ? 10 : 0,
                        marginBottom: 8,
                        border: isTop ? `1.5px solid ${info.color || "#e2e8f0"}` : "none"
                      }}>
                        {isTop && (
                          <div style={{ fontSize: 11, fontWeight: 700, color: info.color, marginBottom: 4 }}>
                            ⭐ BEST MATCH
                          </div>
                        )}
                        <ScoreBar
                          label={`${info.icon || "📄"} ${sub}`}
                          value={(score / 10) * 100}
                          color={info.color || "#64748b"}
                        />
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Suggestion Card */}
            {hasSuggestion && !wasAccepted && (
              <div style={{
                background: "#fffbeb",
                border: "1.5px solid #fbbf24",
                borderRadius: 12, padding: "18px 20px"
              }}>
                <div style={{ fontWeight: 800, color: "#92400e", marginBottom: 8, fontSize: 15 }}>
                  💡 AI Recommendation
                </div>
                <p style={{ fontSize: 14, color: "#78350f", margin: "0 0 16px", lineHeight: 1.6 }}>
                  Your skills are a better fit for{" "}
                  <strong style={{ color: "#d97706" }}>
                    {suggestedInfo.icon} {resume.suggested_subdomain?.toUpperCase()}
                  </strong>{" "}
                  than your current domain{" "}
                  <strong>{resume.subdomain}</strong>.
                  Would you like to also add your resume there?
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    className="primary-btn"
                    style={{ background: "#f59e0b" }}
                    onClick={() => handleAccept(resume, resume.suggested_subdomain)}
                  >
                    ✅ Yes, Add to {resume.suggested_subdomain?.toUpperCase()}
                  </button>
                  <button className="secondary-btn">
                    No thanks
                  </button>
                </div>
              </div>
            )}

            {/* Accepted */}
            {wasAccepted && (
              <div style={{
                background: "#dcfce7", border: "1.5px solid #86efac",
                borderRadius: 12, padding: "14px 18px",
                fontSize: 14, fontWeight: 600, color: "#166534"
              }}>
                ✅ Resume successfully added to{" "}
                <strong>{wasAccepted.toUpperCase()}</strong>!
                Now visible in both domains.
              </div>
            )}

            {/* No suggestion */}
            {!hasSuggestion && (
              <div style={{
                background: "#f0fdf4", border: "1.5px solid #86efac",
                borderRadius: 12, padding: "14px 18px",
                fontSize: 14, fontWeight: 600, color: "#166534"
              }}>
                ✅ You are already in the best matching domain for this resume!
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default DomainSuggestion;