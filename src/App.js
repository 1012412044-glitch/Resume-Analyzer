import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import LoginPage       from "./pages/LoginPage";
import SignupPage      from "./pages/SignupPage";
import HRDashboard     from "./pages/HRDashboard";
import PostJob         from "./pages/PostJob";
import SubDomains      from "./pages/SubDomains";
import HRResumes       from "./pages/HRResumes";
import AnalyticsPage   from "./pages/AnalyticsPage";
import JobListPage     from "./pages/JobListPage";
import UploadResume    from "./pages/UploadResume";
import ResumeAnalytics from "./pages/ResumeAnalytics";
import Navbar          from "./components/Navbar";
import "./styles/main.css";

function App() {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role  = localStorage.getItem("role");
    const email = localStorage.getItem("email");
    if (token && role && email) setUser({ token, role, email });
    setLoading(false);
  }, []);

  const handleLogin = (token, role, email) => {
    localStorage.setItem("token", token);
    localStorage.setItem("role",  role);
    localStorage.setItem("email", email);
    setUser({ token, role, email });
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="empty-state text-muted" style={{ height:"100vh" }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <Router>
        <Routes>
          <Route path="/login"  element={<LoginPage onLogin={handleLogin} />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*"       element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    );
  }

  if (user.role === "hr") {
    return (
      <Router>
        <Navbar user={user} onLogout={handleLogout} />
        <Routes>
          <Route path="/"                          element={<HRDashboard />} />
          <Route path="/post-job"                  element={<PostJob />} />
          <Route path="/resumes"                   element={<SubDomains />} />
          <Route path="/resumes/:domain/:subdomain" element={<HRResumes />} />
          <Route path="/analytics"                 element={<AnalyticsPage />} />
          <Route path="*"                          element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    );
  }

  return (
    <Router>
      <Navbar user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/"              element={<JobListPage user={user} />} />
        <Route path="/upload/:jobId" element={<UploadResume user={user} />} />
        <Route path="/my-analysis"   element={<ResumeAnalytics user={user} />} />
        <Route path="*"              element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;