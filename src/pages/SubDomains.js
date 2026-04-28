import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

const DOMAINS = {
  "Computer Science": {
    icon:"💻", color:"#4f46e5", bg:"#eef2ff",
    subdomains:[
      { name:"AIML",      icon:"🤖", desc:"AI, Machine Learning & Data Science" },
      { name:"Fullstack", icon:"🌐", desc:"Frontend, Backend & DevOps" }
    ]
  },
  "Commerce": {
    icon:"📊", color:"#10b981", bg:"#d1fae5",
    subdomains:[
      { name:"Finance",    icon:"💰", desc:"Financial Analysis & Banking" },
      { name:"Accountant", icon:"📋", desc:"Accounting, Tax & Compliance" }
    ]
  }
};

function SubDomains() {
  const navigate = useNavigate();
  const [counts,  setCounts]  = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get("/api/resumes")
      .then((res) => {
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
    <div className="page page-md">
      <span className="breadcrumb" onClick={() => navigate("/")}>
        ← Back to Dashboard
      </span>
      <h1 className="page-title" style={{ marginTop:12 }}>Resume Library</h1>
      <p className="page-subtitle">Browse resumes by domain and specialization</p>

      {loading ? (
        <div className="empty-state text-muted">Loading...</div>
      ) : (
        Object.entries(DOMAINS).map(([domain, info]) => (
          <div key={domain} className="domain-section">
            <div className="domain-header">
              <div className="domain-icon-box" style={{ background:info.bg }}>
                {info.icon}
              </div>
              <div>
                <div className="domain-title">{domain}</div>
                <div className="domain-count">
                  {info.subdomains.length} specializations
                </div>
              </div>
            </div>
            <div className="grid-2">
              {info.subdomains.map((sub) => {
                const count = counts[sub.name] || 0;
                return (
                  <div key={sub.name} className="subdomain-card"
                    onClick={() => navigate(`/resumes/${encodeURIComponent(domain)}/${encodeURIComponent(sub.name)}`)}>
                    <div className="subdomain-top">
                      <div className="subdomain-icon" style={{ background:info.bg }}>
                        {sub.icon}
                      </div>
                      <div>
                        <div className="subdomain-name" style={{ color:info.color }}>
                          {sub.name}
                        </div>
                        <div className="subdomain-domain">{domain}</div>
                      </div>
                    </div>
                    <p className="subdomain-desc">{sub.desc}</p>
                    <div className="subdomain-footer">
                      <span className="subdomain-count"
                        style={{ background:info.bg, color:info.color }}>
                        📄 {count} {count===1?"Resume":"Resumes"}
                      </span>
                      <span className="subdomain-cta" style={{ color:info.color }}>
                        Browse →
                      </span>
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

export default SubDomains;