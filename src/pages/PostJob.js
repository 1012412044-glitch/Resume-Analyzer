import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";

const DOMAIN_DATA = {
  "Computer Science": {
    subdomains: ["AIML", "Fullstack"],
    skills: {
      AIML: ["Python","TensorFlow","PyTorch","Keras","Scikit-Learn","NumPy","Pandas",
             "Matplotlib","OpenCV","NLP","Deep Learning","Machine Learning","Computer Vision",
             "Jupyter","HuggingFace","XGBoost","FastAPI","Flask","Streamlit","LangChain",
             "LLM","BERT","GPT","Data Science","Reinforcement Learning"],
      Fullstack: ["HTML","CSS","JavaScript","React","Vue","Angular","Node.js","Express",
                  "MongoDB","MySQL","PostgreSQL","REST API","GraphQL","TypeScript","Tailwind",
                  "Bootstrap","Next.js","Django","Flask","Docker","Kubernetes","Git",
                  "AWS","Azure","Firebase","Redis","Linux","CI/CD","Spring Boot","PHP"],
    }
  },
  "Commerce": {
    subdomains: ["Finance", "Accountant"],
    skills: {
      Finance: ["Financial Analysis","Financial Modeling","Excel","Tally","GST","Taxation",
                "Auditing","Investment","Risk Management","Compliance","Financial Reporting",
                "IFRS","GAAP","SAP","Budget","Forecasting","Valuation","Equity",
                "Derivatives","Corporate Finance","Bloomberg","SQL","Python","Power BI"],
      Accountant: ["Tally ERP","Accounting","Bookkeeping","GST","Taxation","Income Tax",
                   "TDS","PF","ESI","Payroll","Bank Reconciliation","Accounts Payable",
                   "Accounts Receivable","Excel","Audit","Balance Sheet","Cash Flow",
                   "Journal Entries","Ledger","Trial Balance","SAP","QuickBooks",
                   "Zoho Books","Cost Accounting","ERP"],
    }
  }
};

function PostJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ role:"", domain:"", subdomain:"", salary:"", description:"" });
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const availableSubdomains = form.domain ? DOMAIN_DATA[form.domain]?.subdomains || [] : [];
  const availableSkills     = form.domain && form.subdomain
    ? DOMAIN_DATA[form.domain]?.skills[form.subdomain] || [] : [];

  const handleDomainChange = (e) => {
    setForm({ ...form, domain: e.target.value, subdomain: "" });
    setSelectedSkills([]);
  };

  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.role || !form.domain || !form.subdomain)
      return setError("Please fill all required fields");
    if (selectedSkills.length === 0)
      return setError("Please select at least one skill");
    setLoading(true);
    setError("");
    try {
      await API.post("/api/jobs", { ...form, skills: selectedSkills });
      setSuccess(true);
      setTimeout(() => navigate("/"), 1500);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to post job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page page-sm">
      <h1 className="page-title">Post a Job</h1>
      <p className="page-subtitle">Fill in the details to publish a new position</p>

      {error   && <div className="auth-error">⚠️ {error}</div>}
      {success && <div className="auth-success">✅ Job posted successfully!</div>}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Job Role *</label>
            <input className="form-input" type="text"
              placeholder="e.g. Software Engineer"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              required />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Domain *</label>
              <select className="form-select" value={form.domain}
                onChange={handleDomainChange} required>
                <option value="">Select Domain</option>
                {Object.keys(DOMAIN_DATA).map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Sub-Domain *</label>
              <select className="form-select" value={form.subdomain}
                onChange={(e) => setForm({ ...form, subdomain: e.target.value })}
                required disabled={!form.domain}>
                <option value="">Select Sub-Domain</option>
                {availableSubdomains.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Salary / Package</label>
            <input className="form-input" type="text"
              placeholder="e.g. ₹8-12 LPA"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </div>

          <div className="form-group">
            <label className="form-label">Job Description</label>
            <textarea className="form-textarea" rows={4}
              placeholder="Describe responsibilities and requirements..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          {availableSkills.length > 0 && (
            <div className="form-group">
              <label className="form-label">
                Required Skills * &nbsp;
                <span className="text-muted text-sm">
                  ({selectedSkills.length} selected)
                </span>
              </label>
              <div className="tags-row" style={{ marginTop: 8 }}>
                {availableSkills.map((skill) => (
                  <button
                    key={skill} type="button"
                    className={`skill-pill ${selectedSkills.includes(skill) ? "active" : ""}`}
                    onClick={() => toggleSkill(skill)}
                  >
                    {selectedSkills.includes(skill) ? "✓ " : ""}{skill}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-full"
            disabled={loading || success}>
            {loading ? "Posting..." : "Post Job"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default PostJob;