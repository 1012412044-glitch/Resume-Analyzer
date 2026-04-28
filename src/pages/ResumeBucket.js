import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

const DOMAINS = {
  "Computer Science": {
    icon: "💻",
    color: "#4f46e5",
    bg: "#eef2ff",
    subdomains: [
      { name: "AIML", icon: "🤖", desc: "AI, ML & Data Science" },
      { name: "Fullstack", icon: "🌐", desc: "Frontend, Backend & DevOps" }
    ]
  },
  "Commerce": {
    icon: "📊",
    color: "#10b981",
    bg: "#d1fae5",
    subdomains: [
      { name: "Finance", icon: "💰", desc: "Financial Analysis & Banking" },
      { name: "Accountant", icon: "📋", desc: "Accounting, Tax & Audit" }
    ]
  }
};

function ResumeBucket() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/api/resumes")
      .then((res) => {
        // Count resumes per subdomain
        const c = {};
        res.data.forEach((r) => {
          const key = r.subdomain || "Unknown";
          c[key] = (c[key] || 0) + 1;
        });
        setCounts(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ padding: "40px", maxWidth: 1000, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: "-0.5px" }}>
          Resume Bucket
        </h1>
        <p style={{ color: "#64748b", marginTop: 6 }}>
          Browse all resumes organized by domain and specialization
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>
          Loading...
        </div>
      ) : (
        Object.entries(DOMAINS).map(([domain, info]) => (
          <div key={domain} style={{ marginBottom: 36 }}>

            {/* Domain Header */}
            <div style={{
              display: "flex", alignItems: "center",
              gap: 10, marginBottom: 16
            }}>
              <span style={{ fontSize: 26 }}>{info.icon}</span>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#1e293b" }}>
                {domain}
              </h2>
            </div>

            {/* Subdomain Cards */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 16
            }}>
              {info.subdomains.map((sub) => {
                const count = counts[sub.name] || 0;
                return (
                  <div
                    key={sub.name}
                    className="job-card"
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(`/resumes/${encodeURIComponent(domain)}/${encodeURIComponent(sub.name)}`)}
                  >
                    {/* Icon + Name */}
                    <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                      <div style={{
                        width: 52, height: 52, borderRadius: 14,
                        background: info.bg,
                        display: "flex", alignItems: "center",
                        justifyContent: "center", fontSize: 24
                      }}>
                        {sub.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16, color: info.color }}>
                          {sub.name}
                        </div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>{domain}</div>
                      </div>
                    </div>

                    {/* Description */}
                    <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 14px", lineHeight: 1.5 }}>
                      {sub.desc}
                    </p>

                    {/* Count + CTA */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{
                        background: info.bg, color: info.color,
                        padding: "5px 12px", borderRadius: 20,
                        fontSize: 13, fontWeight: 700
                      }}>
                        {count} {count === 1 ? "Resume" : "Resumes"}
                      </div>
                      <div style={{ fontSize: 13, color: info.color, fontWeight: 700 }}>
                        Browse →
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default ResumeBucket;