import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

function JobListPage({ user }) {
  const [jobs,         setJobs]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState("");
  const [filterDomain, setFilterDomain] = useState("All");
  const navigate = useNavigate();

  useEffect(() => {
    API.get("/api/jobs")
      .then((res) => setJobs(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const domains  = ["All", ...new Set(jobs.map((j) => j.domain).filter(Boolean))];
  const filtered = jobs.filter((j) => {
    const matchSearch =
      j.role?.toLowerCase().includes(search.toLowerCase()) ||
      j.domain?.toLowerCase().includes(search.toLowerCase()) ||
      j.subdomain?.toLowerCase().includes(search.toLowerCase());
    const matchDomain = filterDomain === "All" || j.domain === filterDomain;
    return matchSearch && matchDomain;
  });

  return (
    <div className="page">
      <h1 className="page-title">Available Jobs</h1>
      <p className="page-subtitle">Browse open positions and upload your resume to apply</p>

      {/* Search + Filter */}
      <div style={{ display:"flex", gap:12, marginBottom:28, flexWrap:"wrap" }}>
        <input className="form-input" type="text"
          placeholder="🔍  Search by role, domain..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex:1, minWidth:240 }}
        />
        <div className="filter-row">
          {domains.map((d) => (
            <button key={d}
              className={`filter-tab ${filterDomain===d?"active":""}`}
              onClick={() => setFilterDomain(d)}>
              {d}
            </button>
          ))}
        </div>
      </div>

      {!loading && (
        <div className="text-muted text-sm" style={{ marginBottom:16 }}>
          Showing <strong style={{ color:"#1e293b" }}>{filtered.length}</strong> of {jobs.length} jobs
        </div>
      )}

      {loading ? (
        <div className="empty-state text-muted">Loading jobs...</div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">📭</div>
          <p className="text-muted">
            {jobs.length===0 ? "No jobs posted yet." : "No jobs match your search."}
          </p>
        </div>
      ) : (
        <div className="grid-auto">
          {filtered.map((job) => (
            <div key={job.id} className="job-card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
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
              {job.description && (
                <p className="text-muted text-sm" style={{ marginBottom:14, lineHeight:1.6 }}>
                  {job.description.substring(0,150)}{job.description.length>150?"…":""}
                </p>
              )}
              {job.skills?.length > 0 && (
                <div style={{ marginBottom:16 }}>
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
              <button className="btn btn-primary btn-full"
                onClick={() => navigate(`/upload/${job.id}`, { state:{ job } })}>
                Apply — Upload Resume
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default JobListPage;