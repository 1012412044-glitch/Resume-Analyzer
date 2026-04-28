import React, { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Tooltip, Legend
} from "chart.js";
import API from "../api/api";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function AnalyticsDashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get("/api/analytics"),
      API.get("/api/resumes")
    ])
      .then(([a, r]) => setData({ analytics: a.data, resumes: r.data }))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="text-muted text-sm" style={{ padding:"20px 0" }}>
      Loading analytics...
    </div>
  );

  if (!data) return null;

  const { analytics, resumes } = data;

  const domainLabels = (analytics.domain_data || []).map((d) => d.subdomain);
  const domainCounts = (analytics.domain_data || []).map((d) => d.count);

  const domainChartData = {
    labels: domainLabels.length > 0 ? domainLabels : ["No data"],
    datasets: [{
      label: "Applicants",
      data: domainCounts.length > 0 ? domainCounts : [0],
      backgroundColor: ["#4f46e5","#10b981","#f59e0b","#6366f1"],
      borderRadius: 8, borderSkipped: false,
    }]
  };

  const barOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  const totalResumes = resumes.length;
  const avgScore     = totalResumes > 0
    ? Math.round(resumes.reduce((a, r) => a + (r.score || 0), 0) / totalResumes)
    : 0;

  return (
    <div className="grid-2" style={{ marginTop: 16 }}>
      <div className="card">
        <h3 className="section-title">🏢 Applicants by Domain</h3>
        {domainLabels.length === 0
          ? <p className="text-muted text-sm">No data yet.</p>
          : <Bar data={domainChartData} options={barOptions} />
        }
      </div>
      <div className="card">
        <h3 className="section-title">📊 Quick Stats</h3>
        <div className="grid-2" style={{ gap: 12 }}>
          {[
            { label:"Total Resumes", value: totalResumes, color:"#4f46e5", icon:"📄" },
            { label:"Avg Score",     value: `${avgScore}%`, color:"#10b981", icon:"📊" },
            { label:"Top Domain",    value: domainLabels[0] || "—", color:"#f59e0b", icon:"🏢" },
            { label:"Active Jobs",   value: "—", color:"#6366f1", icon:"💼" },
          ].map((s) => (
            <div key={s.label} className="stat-card" style={{ padding:"14px 12px" }}>
              <div className="stat-card-icon" style={{ fontSize:20 }}>{s.icon}</div>
              <div className="stat-card-value" style={{ fontSize:20, color:s.color }}>
                {s.value}
              </div>
              <div className="stat-card-label" style={{ fontSize:11 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsDashboard;