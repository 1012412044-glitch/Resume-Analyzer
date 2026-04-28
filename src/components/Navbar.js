import React from "react";
import { Link, useLocation } from "react-router-dom";

function Navbar({ user, onLogout }) {
  const location = useLocation();

  const hrLinks = [
    { to: "/",          label: "Dashboard" },
    { to: "/post-job",  label: "Post Job"  },
    { to: "/resumes",   label: "Resumes"   },
    { to: "/analytics", label: "Analytics" },
  ];

  const clientLinks = [
    { to: "/",            label: "Jobs"        },
    { to: "/my-analysis", label: "My Analysis" },
  ];

  const links = user?.role === "hr" ? hrLinks : clientLinks;

  return (
    <nav className="navbar">
      <div className="navbar-inner">

        {/* Logo */}
        <Link to="/" className="navbar-logo">
          Resume<span>AI</span>
        </Link>

        {/* Nav Links */}
        <div className="navbar-links">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={location.pathname === link.to ? "active" : ""}
            >
              {link.label}
            </Link>
          ))}

          {/* Email */}
          <span className="navbar-email">{user?.email}</span>

          {/* Role Badge */}
          <span className={`navbar-role ${user?.role}`}>
            {user?.role}
          </span>

          {/* Logout */}
          <button className="btn-logout" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;