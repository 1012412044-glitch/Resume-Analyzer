import React, { useEffect, useState } from "react";
import { Bar, Scatter } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, PointElement, Tooltip, Legend, Title
} from "chart.js";
import API from "../api/api";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend, Title);

function classifyExperience(score) {
  if (score >= 90) return "Senior (8+ yrs)";
  if (score >= 70) return "Senior (5-8 yrs)";
  if (score >= 50) return "Mid-Level (3-5 yrs)";
  if (score >= 30) return "Junior (1-3 yrs)";
  return "Fresher";
}

function AnalyticsPage() {
  const [data,    setData]    = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([API.get("/api/analytics"), API.get("/api/resumes")])
      .then(([a, r]) => { setData(a.data); setResumes(r.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="empty-state text-muted">Loading analytics...</div>
  );
  if (!data) return (
    <div className="empty-state text-muted">
      No analytics data yet. Upload some resumes first.
    </div>
  );

  // Booming Skills
  const skillLabels = (data.top_skills || []).map((s) => s.skill);
  const skillCounts = (data.top_skills || []).map((s) => s.count);
  const skillChartData = {
    labels: skillLabels.length > 0 ? skillLabels : ["No data"],
    datasets: [{
      label: "Frequency",
      data: skillCounts.length > 0 ? skillCounts : [0],
      backgroundColor: [
        "#4f46e5","#6366f1","#818cf8","#10b981","#34d399",
        "#f59e0b","#fbbf24","#ef4444","#f87171","#06b6d4"
      ],
      borderRadius: 8, borderSkipped: false,
    }]
  };

  // Booming Domains
  const domainLabels = (data.domain_data || []).map((d) => d.subdomain);
  const domainCounts = (data.domain_data || []).map((d) => d.count);
  const domainChartData = {
    labels: domainLabels.length > 0 ? domainLabels : ["No data"],
    datasets: [{
      label: "Applicants",
      data: domainCounts.length > 0 ? domainCounts : [0],
      backgroundColor: ["#4f46e5","#10b981","#f59e0b","#6366f1"],
      borderRadius: 8, borderSkipped: false,
    }]
  };

  // Experience Distribution
  const expBuckets = {
    "Fresher":             0,
    "Junior (1-3 yrs)":   0,
    "Mid-Level (3-5 yrs)":0,
    "Senior (5-8 yrs)":   0,
    "Senior (8+ yrs)":    0,
  };
  resumes.forEach((r) => {
    const lvl = classifyExperience(r.experience_score || 0);
    expBuckets[lvl] = (expBuckets[lvl] || 0) + 1;
  });

  const expColors = {
    "Fresher":             "#94a3b8",
    "Junior (1-3 yrs)":   "#60a5fa",
    "Mid-Level (3-5 yrs)":"#34d399",
    "Senior (5-8 yrs)":   "#f59e0b",
    "Senior (8+ yrs)":    "#4f46e5",
  };

  const expChartData = {
    labels: Object.keys(expBuckets),
    datasets: [{
      label: "Candidates",
      data: Object.values(expBuckets),
      backgroundColor: Object.values(expColors),
      borderRadius: 8, borderSkipped: false,
    }]
  };

  // Scatter
  const domainColorMap = {
    aiml:"#4f46e5", fullstack:"#10b981",
    finance:"#f59e0b", accountant:"#6366f1"
  };
  const subdomains = [...new Set(resumes.map((r) => r.subdomain).filter(Boolean))];
  const scatterDatasets = subdomains.map((sub) => ({
    label: sub,
    data: resumes
      .filter((r) => r.subdomain === sub)
      .map((r) => ({
        x: Math.round(r.experience_score || 0),
        y: Math.round(r.skill_score || 0),
      })),
    backgroundColor: domainColorMap[sub?.toLowerCase()] || "#94a3b8",
    pointRadius: 9, pointHoverRadius: 12,
  }));

  const scatterData = {
    datasets: scatterDatasets.length > 0
      ? scatterDatasets
      : [{ label:"No data", data:[{x:0,y:0}], backgroundColor:"#e2e8f0" }]
  };

  const barOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.y} candidates` } }
    },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  const scatterOptions = {
    responsive: true,
    plugins: { legend: { position: "top" } },
    scales: {
      x: { title:{ display:true, text:"Experience Score (%)", font:{weight:"bold"} }, min:0, max:100 },
      y: { title:{ display:true, text:"Skill Score (%)", font:{weight:"bold"} }, min:0, max:100 }
    }
  };

  const totalResumes = resumes.length;
  const avgScore     = totalResumes > 0
    ? Math.round(resumes.reduce((a, r) => a + (r.score || 0), 0) / totalResumes) : 0;
  const freshers     = expBuckets["Fresher"] || 0;
  const seniors      = (expBuckets["Senior (5-8 yrs)"] || 0) +
                       (expBuckets["Senior (8+ yrs)"] || 0);

  return (
    <div className="page">
      <h1 className="page-title">Analytics Dashboard</h1>
      <p className="page-subtitle">
        Booming skills, top domains and candidate experience breakdown
      </p>

      {/* Stat Cards */}
      <div className="grid-stats" style={{ marginBottom:36 }}>
        {[
          { icon:"📄", label:"Total Resumes", value:totalResumes,    color:"#4f46e5" },
          { icon:"📊", label:"Avg Score",      value:`${avgScore}%`, color:"#10b981" },
          { icon:"🔥", label:"Top Skill",       value:skillLabels[0]||"—", color:"#f59e0b", sub:"most frequent" },
          { icon:"🏢", label:"Top Domain",      value:domainLabels[0]||"—",color:"#6366f1", sub:"most applicants" },
          { icon:"🎓", label:"Freshers",        value:freshers,       color:"#06b6d4", sub:"entry level" },
          { icon:"👔", label:"Seniors",         value:seniors,        color:"#8b5cf6", sub:"5+ years" },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-icon">{s.icon}</div>
            <div className="stat-card-value" style={{ color:s.color }}>{s.value}</div>
            <div className="stat-card-label">{s.label}</div>
            {s.sub && <div className="stat-card-sub">{s.sub}</div>}
          </div>
        ))}
      </div>

      {/* Row 1 — Skills + Domains */}
      <div className="grid-2" style={{ marginBottom:20 }}>
        <div className="card">
          <h3 className="section-title">🔥 Booming Skills</h3>
          <p className="text-muted text-sm" style={{ marginBottom:18 }}>
            Most in-demand skills across all resumes
          </p>
          {skillLabels.length === 0
            ? <p className="text-muted text-sm">No skill data yet.</p>
            : <Bar data={skillChartData} options={barOptions} />
          }
        </div>
        <div className="card">
          <h3 className="section-title">🏢 Booming Domains</h3>
          <p className="text-muted text-sm" style={{ marginBottom:18 }}>
            Which sub-domains have the most applicants
          </p>
          {domainLabels.length === 0
            ? <p className="text-muted text-sm">No domain data yet.</p>
            : <Bar data={domainChartData} options={barOptions} />
          }
        </div>
      </div>

      {/* Row 2 — Experience Distribution */}
      <div className="card" style={{ marginBottom:20 }}>
        <h3 className="section-title">
          👥 Fresher vs Senior — Who is Applying More?
        </h3>
        <p className="text-muted text-sm" style={{ marginBottom:18 }}>
          Experience level breakdown of all candidates
        </p>
        <div className="grid-2" style={{ alignItems:"center" }}>
          <Bar data={expChartData} options={barOptions} />
          <div>
            {Object.entries(expBuckets).map(([level, count]) => {
              const pct = totalResumes > 0
                ? Math.round((count / totalResumes) * 100) : 0;
              return (
                <div key={level} style={{ marginBottom:14 }}>
                  <div className="analytics-bar-row">
                    <span className="analytics-bar-label">{level}</span>
                    <span className="analytics-bar-value"
                      style={{ color: expColors[level] }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="analytics-bar-track">
                    <div className="analytics-bar-fill"
                      style={{ width:`${pct}%`, background:expColors[level] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3 — Scatter */}
      <div className="card" style={{ marginBottom:20 }}>
        <h3 className="section-title">
          🎯 Talent Distribution — Skill vs Experience
        </h3>
        <p className="text-muted text-sm" style={{ marginBottom:18 }}>
          Each dot = one candidate · Top-right = High skill + High experience
        </p>
        {scatterDatasets.length === 0
          ? <p className="text-muted text-sm">No candidate data yet.</p>
          : <Scatter data={scatterData} options={scatterOptions} />
        }
      </div>

      {/* Row 4 — Avg Score */}
      <div className="card">
        <h3 className="section-title">📈 Average Score per Domain</h3>
        <p className="text-muted text-sm" style={{ marginBottom:18 }}>
          How well candidates score in each specialization
        </p>
        {(data.avg_scores || []).length === 0
          ? <p className="text-muted text-sm">No score data yet.</p>
          : (data.avg_scores || []).map((d) => {
              const avg   = Math.round(d.avg_score || 0);
              const color = avg >= 70 ? "#10b981" : avg >= 50 ? "#f59e0b" : "#ef4444";
              return (
                <div key={d.subdomain} style={{ marginBottom:14 }}>
                  <div className="analytics-bar-row">
                    <span className="analytics-bar-label"
                      style={{ textTransform:"capitalize" }}>
                      {d.subdomain}
                    </span>
                    <span className="analytics-bar-value" style={{ color }}>
                      {avg}%
                    </span>
                  </div>
                  <div className="analytics-bar-track">
                    <div className="analytics-bar-fill"
                      style={{ width:`${avg}%`, background:color }} />
                  </div>
                </div>
              );
            })
        }
      </div>
    </div>
  );
}

export default AnalyticsPage; 