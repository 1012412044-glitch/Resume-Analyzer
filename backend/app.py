
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import bcrypt
import jwt
import datetime
import os
import re
import json
from database import get_db_connection
from resume_analyzer import (
    extract_text_from_pdf,
    extract_skills,
    extract_extra_skills,
    extract_experience,
    extract_projects,
    extract_certifications,
    calculate_project_score,
    calculate_final_score,
    calculate_domain_score,
    get_domain_suggestion
)

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000"])

SECRET_KEY    = "resumeai_secret_2024"
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

HR_EMAIL    = "h@gmail.com"
HR_PASSWORD = "123"

# ═══════════════════════════════════════════════════════════════════════════════
#  HELPERS
# ═══════════════════════════════════════════════════════════════════════════════

def get_exp_label(score):
    if score >= 90:  return "Senior (8+ yrs)"
    if score >= 70:  return "Senior (5-8 yrs)"
    if score >= 50:  return "Mid-Level (3-5 yrs)"
    if score >= 30:  return "Junior (1-3 yrs)"
    if score >= 15:  return "Fresher / Entry Level"
    return "Fresher"


def extract_name_from_text(text):
    name = "Unknown"
    try:
        import spacy
        nlp = spacy.load("en_core_web_sm")
        doc = nlp(text[:600])
        for ent in doc.ents:
            if ent.label_ == "PERSON" and len(ent.text.split()) >= 2:
                return ent.text.strip()
    except Exception:
        pass
    for line in text.split("\n")[:6]:
        line = line.strip()
        if (2 <= len(line.split()) <= 5
                and not re.search(r"[@\d/|]", line)
                and not any(kw in line.lower() for kw in
                            ["resume","cv","email","phone","address",
                             "objective","summary","engineer","developer"])):
            name = line
            break
    return name

# ═══════════════════════════════════════════════════════════════════════════════
#  AUTH DECORATOR
# ═══════════════════════════════════════════════════════════════════════════════

def token_required(f):
    from functools import wraps
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get("Authorization", "")
        if token.startswith("Bearer "):
            token = token.split(" ")[1]
        if not token:
            return jsonify({"error": "Token missing"}), 401
        try:
            data = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
            request.user = data
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired, please login again"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        return f(*args, **kwargs)
    return decorated

# ═══════════════════════════════════════════════════════════════════════════════
#  SIGNUP
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/signup", methods=["POST"])
def signup():
    data     = request.json
    email    = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if email == HR_EMAIL:
        return jsonify({"error": "This email is reserved for HR"}), 400

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT id FROM users WHERE email=%s", (email,))
    if cursor.fetchone():
        cursor.close()
        db.close()
        return jsonify({"error": "Email already registered"}), 400

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    cursor.execute(
        "INSERT INTO users (email, password, role) VALUES (%s, %s, 'client')",
        (email, hashed)
    )
    db.commit()
    cursor.close()
    db.close()
    return jsonify({"message": "Registered successfully"})

# ═══════════════════════════════════════════════════════════════════════════════
#  LOGIN
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/login", methods=["POST"])
def login():
    data     = request.json
    email    = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if email == HR_EMAIL and password == HR_PASSWORD:
        token = jwt.encode({
            "email": email,
            "role":  "hr",
            "exp":   datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }, SECRET_KEY, algorithm="HS256")
        return jsonify({"token": token, "role": "hr", "email": email})

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
    user = cursor.fetchone()
    cursor.close()
    db.close()

    if not user:
        return jsonify({"error": "Invalid credentials"}), 401
    if not bcrypt.checkpw(password.encode(), user["password"].encode()):
        return jsonify({"error": "Invalid credentials"}), 401

    token = jwt.encode({
        "email": email,
        "role":  "client",
        "exp":   datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }, SECRET_KEY, algorithm="HS256")
    return jsonify({"token": token, "role": "client", "email": email})

# ═══════════════════════════════════════════════════════════════════════════════
#  JOBS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/jobs", methods=["GET"])
def get_jobs():
    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM jobs ORDER BY id DESC")
    jobs = cursor.fetchall()
    for job in jobs:
        cursor.execute(
            "SELECT skill FROM job_skills WHERE job_id=%s", (job["id"],)
        )
        job["skills"] = [r["skill"] for r in cursor.fetchall()]
    cursor.close()
    db.close()
    return jsonify(jobs)


@app.route("/api/jobs", methods=["POST"])
@token_required
def post_job():
    if request.user["role"] != "hr":
        return jsonify({"error": "Unauthorized"}), 403

    data   = request.json
    db     = get_db_connection()
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO jobs (role, domain, subdomain, salary, description) "
        "VALUES (%s,%s,%s,%s,%s)",
        (
            data["role"], data["domain"], data["subdomain"],
            data.get("salary", ""), data.get("description", "")
        )
    )
    job_id = cursor.lastrowid
    for skill in data.get("skills", []):
        cursor.execute(
            "INSERT INTO job_skills (job_id, skill) VALUES (%s,%s)",
            (job_id, skill)
        )
    db.commit()
    cursor.close()
    db.close()
    return jsonify({"message": "Job posted", "job_id": job_id})


@app.route("/api/jobs/<int:job_id>", methods=["DELETE"])
@token_required
def delete_job(job_id):
    if request.user["role"] != "hr":
        return jsonify({"error": "Unauthorized"}), 403
    db     = get_db_connection()
    cursor = db.cursor()
    cursor.execute("DELETE FROM job_skills WHERE job_id=%s", (job_id,))
    cursor.execute("DELETE FROM jobs WHERE id=%s", (job_id,))
    db.commit()
    cursor.close()
    db.close()
    return jsonify({"message": "Job deleted"})

# ═══════════════════════════════════════════════════════════════════════════════
#  UPLOAD & ANALYZE RESUME
# ═══════════════════════════════════════════════════════════════════════════════
@app.route("/api/upload-resume", methods=["POST"])
@token_required
def upload_resume():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file         = request.files["file"]
    job_id       = request.form.get("job_id")
    domain       = request.form.get("domain", "")
    subdomain    = request.form.get("subdomain", "")
    client_email = request.user["email"]

    # Save file
    safe_email = client_email.replace("@","_").replace(".","_")
    safe_name  = file.filename.replace("/","_").replace("\\","_")
    filename   = f"{safe_email}_{safe_name}"
    filepath   = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)

    # Get job required skills
    job_skills = []
    if job_id:
        cursor.execute(
            "SELECT skill FROM job_skills WHERE job_id=%s", (job_id,)
        )
        job_skills = [r["skill"] for r in cursor.fetchall()]

    # Extract text
    try:
        with open(filepath, "rb") as f:
            text = extract_text_from_pdf(f)
    except Exception as e:
        cursor.close()
        db.close()
        return jsonify({"error": f"Could not read file: {str(e)}"}), 400

    if not text.strip():
        cursor.close()
        db.close()
        return jsonify({
            "error": "Could not extract text"
        }), 400

    # ───────────── NLP EXTRACTION ─────────────
    found_skills     = extract_skills(text, job_skills)
    experience_score = extract_experience(text)   # now 0–20 (after your fix)
    projects         = extract_projects(text)
    certifications   = extract_certifications(text)
    project_score    = calculate_project_score(projects, subdomain)
    extra_skills     = extract_extra_skills(text, job_skills)

    # ─────────────  MISSING VALUE HANDLING ─────────────

    # Skills
    if not found_skills:
        skill_score = 0
        found_skills_display = "No skills"
    else:
        if job_skills:
            skill_score = (len(found_skills) / len(job_skills)) * 100
        else:
            skill_score = min(len(found_skills) * 8, 100)
        found_skills_display = found_skills

    # Experience
    if experience_score is None:
        experience_score = 0

    # ─────────────  OUTLIER HANDLING ─────────────
    if experience_score > 20:
        experience_score = 20

    # ─────────────  NORMALIZATION (0–100) ─────────────
    experience_normalized = round((experience_score / 20) * 100, 1)

    # Projects
    if not projects:
        project_score = 0
        projects_display = "Fresher"
    else:
        projects_display = projects

    # Certifications
    if not certifications:
        cert_display = "Fresher"
        cert_count = 0
    else:
        cert_display = certifications
        cert_count = len(certifications)

    # Missing skills
    found_lower = [s.lower() for s in found_skills]
    missing_skills = [
        s for s in job_skills
        if s.lower() not in found_lower
    ]

    # ─────────────  FINAL SCORE USING NORMALIZED EXP ─────────────
    final_score = calculate_final_score(
        skill_score,
        experience_normalized,   # CHANGED
        project_score
    )
    final_score = round(min(final_score, 100), 1)

    # Labels
    exp_label = get_exp_label(experience_normalized)   #  CHANGED
    name      = extract_name_from_text(text)

    # ───────────── DOMAIN SUGGESTION ─────────────
    current_domain_score = calculate_domain_score(text, subdomain)
    suggestion           = get_domain_suggestion(
        text, subdomain, current_domain_score
    )

    suggest_switch      = suggestion.get("suggest", False)
    suggested_subdomain = suggestion.get("suggested_subdomain", "")
    suggested_domain    = suggestion.get("suggested_domain", "")
    suggested_score     = suggestion.get("suggested_score", 0)
    suggestion_message  = suggestion.get("message", "")

    # ───────────── SAVE TO DB ─────────────
    cursor.execute(
        "SELECT id FROM resumes WHERE email=%s AND subdomain=%s",
        (client_email, subdomain)
    )
    existing = cursor.fetchone()
    cursor2  = db.cursor()
    missing_json = json.dumps(missing_skills)

    if existing:
        resume_id = existing["id"]
        cursor2.execute(
            """UPDATE resumes
               SET name=%s, domain=%s, score=%s, filepath=%s,
                   skill_score=%s, experience_score=%s,
                   project_score=%s, suggested_subdomain=%s,
                   suggest_switch=%s, missing_skills=%s
               WHERE id=%s""",
            (
                name, domain, final_score, filepath,
                round(skill_score, 1),
                experience_normalized,   # 🔴 CHANGED
                round(project_score, 1),
                suggested_subdomain,
                1 if suggest_switch else 0,
                missing_json,
                resume_id
            )
        )
        cursor2.execute(
            "DELETE FROM resume_skills WHERE resume_id=%s", (resume_id,)
        )
    else:
        cursor2.execute(
            """INSERT INTO resumes
               (name, email, domain, subdomain, score, filepath,
                skill_score, experience_score, project_score,
                suggested_subdomain, suggest_switch, missing_skills)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                name, client_email, domain, subdomain,
                final_score, filepath,
                round(skill_score, 1),
                experience_normalized,   # 🔴 CHANGED
                round(project_score, 1),
                suggested_subdomain,
                1 if suggest_switch else 0,
                missing_json
            )
        )
        resume_id = cursor2.lastrowid

    # Save skills
    for skill in found_skills:
        cursor2.execute(
            "INSERT INTO resume_skills (resume_id, skill) VALUES (%s,%s)",
            (resume_id, skill.lower())
        )

    db.commit()
    cursor.close()
    cursor2.close()
    db.close()

    # ───────────── RESPONSE ─────────────
    return jsonify({
        "message":   "Resume analyzed successfully",
        "resume_id": resume_id,
        "analysis":  {
            "name":                name,
            "skill_score":         round(skill_score, 1),
            "experience_score":    experience_normalized,   # 🔴 FIXED
            "experience_label":    exp_label,
            "project_score":       round(project_score, 1),
            "final_score":         final_score,
            "matched_skills":      found_skills_display,   # 🔴 FIXED
            "missing_skills":      missing_skills,
            "extra_skills":        extra_skills,
            "projects":            projects_display,       # 🔴 FIXED
            "certifications":      cert_display,           # 🔴 FIXED
            "resume_id":           resume_id,
            "suggest_switch":      suggest_switch,
            "suggested_subdomain": suggested_subdomain,
            "suggested_domain":    suggested_domain,
            "suggested_score":     suggested_score,
            "suggestion_message":  suggestion_message,
        }
    })

# ═══════════════════════════════════════════════════════════════════════════════
#  GET ALL RESUMES (HR)
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/resumes", methods=["GET"])
@token_required
def get_resumes():
    if request.user["role"] != "hr":
        return jsonify({"error": "Unauthorized"}), 403

    domain      = request.args.get("domain", "")
    subdomain   = request.args.get("subdomain", "")
    filter_mode = request.args.get("filter", "default")

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)

    query  = "SELECT * FROM resumes WHERE 1=1"
    params = []
    if domain:
        query += " AND domain=%s"
        params.append(domain)
    if subdomain:
        query += " AND subdomain=%s"
        params.append(subdomain)

    cursor.execute(query, params)
    resumes = cursor.fetchall()

    for r in resumes:
        cursor.execute(
            "SELECT skill FROM resume_skills WHERE resume_id=%s", (r["id"],)
        )
        r["skills"] = [x["skill"] for x in cursor.fetchall()]
        try:
            r["missing_skills"] = json.loads(r.get("missing_skills") or "[]")
        except Exception:
            r["missing_skills"] = []
        r["skill_score"]      = float(r.get("skill_score")      or 0)
        r["experience_score"] = float(r.get("experience_score") or 0)
        r["project_score"]    = float(r.get("project_score")    or 0)
        r["score"]            = float(r.get("score")            or 0)

    # Sort by filter
    if filter_mode == "high_skills_high_exp":
        resumes.sort(
            key=lambda x: round(
                0.6 * x["skill_score"] +
                0.2 * x["experience_score"] +
                0.2 * x["project_score"], 4
            ), reverse=True
        )
    elif filter_mode == "low_skills_high_exp":
        resumes.sort(
            key=lambda x: x["experience_score"],
            reverse=True
        )
    elif filter_mode == "high_skills_low_exp":
        resumes.sort(
            key=lambda x: x["skill_score"],
            reverse=True
        )
    elif filter_mode == "moderate":
        resumes.sort(
            key=lambda x: abs(x["score"] - 50)
        )
    else:
        resumes.sort(
            key=lambda x: round(
                0.5 * x["skill_score"] +
                0.3 * x["experience_score"] +
                0.2 * x["project_score"], 4
            ), reverse=True
        )

    cursor.close()
    db.close()
    return jsonify(resumes)

# ═══════════════════════════════════════════════════════════════════════════════
#  GET SINGLE RESUME DETAIL
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/resumes/<int:resume_id>", methods=["GET"])
@token_required
def get_resume_detail(resume_id):
    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM resumes WHERE id=%s", (resume_id,))
    resume = cursor.fetchone()

    if not resume:
        cursor.close()
        db.close()
        return jsonify({"error": "Resume not found"}), 404

    cursor.execute(
        "SELECT skill FROM resume_skills WHERE resume_id=%s", (resume_id,)
    )
    resume["skills"] = [x["skill"] for x in cursor.fetchall()]

    try:
        resume["missing_skills"] = json.loads(
            resume.get("missing_skills") or "[]"
        )
    except Exception:
        resume["missing_skills"] = []

    resume["skill_score"]      = float(resume.get("skill_score")      or 0)
    resume["experience_score"] = float(resume.get("experience_score") or 0)
    resume["project_score"]    = float(resume.get("project_score")    or 0)
    resume["score"]            = float(resume.get("score")            or 0)

    analysis = {}
    filepath  = resume.get("filepath", "")

    if filepath and os.path.exists(filepath):
        cursor.execute(
            """SELECT js.skill FROM job_skills js
               JOIN jobs j ON js.job_id = j.id
               WHERE j.subdomain = %s LIMIT 30""",
            (resume["subdomain"],)
        )
        job_skills = [r["skill"] for r in cursor.fetchall()]

        try:
            with open(filepath, "rb") as f:
                text = extract_text_from_pdf(f)

            if text.strip():
                found_skills     = extract_skills(text, job_skills)
                experience_score = extract_experience(text)
                projects         = extract_projects(text)
                certifications   = extract_certifications(text)
                project_score    = calculate_project_score(
                    projects, resume.get("subdomain","")
                )
                extra_skills     = extract_extra_skills(text, job_skills)

                found_lower    = [s.lower() for s in found_skills]
                missing_skills = [
                    s for s in job_skills
                    if s.lower() not in found_lower
                ]

                if job_skills:
                    skill_score = (len(found_skills)/len(job_skills))*100
                else:
                    skill_score = min(len(found_skills)*8, 100)

                analysis = {
                    "skill_score":      round(skill_score, 1),
                    "experience_score": round(experience_score, 1),
                    "experience_label": get_exp_label(experience_score),
                    "project_score":    round(project_score, 1),
                    "matched_skills":   found_skills,
                    "missing_skills":   missing_skills,
                    "extra_skills":     extra_skills,
                    "projects":         projects,
                    "certifications":   certifications,
                }
            else:
                raise Exception("Empty text")

        except Exception as e:
            print(f"Re-analysis error: {e}")
            analysis = {
                "skill_score":      resume["skill_score"],
                "experience_score": resume["experience_score"],
                "experience_label": get_exp_label(resume["experience_score"]),
                "project_score":    resume["project_score"],
                "matched_skills":   resume["skills"],
                "missing_skills":   resume["missing_skills"],
                "extra_skills":     [],
                "projects":         [],
                "certifications":   [],
            }
    else:
        analysis = {
            "skill_score":      resume["skill_score"],
            "experience_score": resume["experience_score"],
            "experience_label": get_exp_label(resume["experience_score"]),
            "project_score":    resume["project_score"],
            "matched_skills":   resume["skills"],
            "missing_skills":   resume["missing_skills"],
            "extra_skills":     [],
            "projects":         [],
            "certifications":   [],
        }

    resume["analysis"] = analysis
    cursor.close()
    db.close()
    return jsonify(resume)

# ═══════════════════════════════════════════════════════════════════════════════
#  CLIENT MY RESUMES
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/my-resume", methods=["GET"])
@token_required
def get_my_resume():
    email  = request.user["email"]
    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT * FROM resumes WHERE email=%s ORDER BY id DESC", (email,)
    )
    resumes = cursor.fetchall()
    for r in resumes:
        cursor.execute(
            "SELECT skill FROM resume_skills WHERE resume_id=%s", (r["id"],)
        )
        r["skills"] = [x["skill"] for x in cursor.fetchall()]
        try:
            r["missing_skills"] = json.loads(r.get("missing_skills") or "[]")
        except Exception:
            r["missing_skills"] = []
        r["skill_score"]      = float(r.get("skill_score")      or 0)
        r["experience_score"] = float(r.get("experience_score") or 0)
        r["project_score"]    = float(r.get("project_score")    or 0)
        r["score"]            = float(r.get("score")            or 0)
    cursor.close()
    db.close()
    return jsonify(resumes)

# ═══════════════════════════════════════════════════════════════════════════════
#  SUGGEST DOMAIN — re-analyzes resume for new subdomain
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/suggest-domain", methods=["POST"])
@token_required
def suggest_domain():
    data                = request.json
    resume_id           = data.get("resume_id")
    suggested_subdomain = data.get("suggested_subdomain")
    suggested_domain    = data.get("suggested_domain")

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)

    # Get original resume
    cursor.execute(
        "SELECT * FROM resumes WHERE id=%s AND email=%s",
        (resume_id, request.user["email"])
    )
    resume = cursor.fetchone()
    if not resume:
        cursor.close()
        db.close()
        return jsonify({"error": "Resume not found"}), 404

    filepath = resume.get("filepath", "")

    # Default values — fallback to original if re-analysis fails
    new_score        = float(resume.get("score", 0))
    new_skill_score  = float(resume.get("skill_score", 0))
    new_exp_score    = float(resume.get("experience_score", 0))
    new_proj_score   = float(resume.get("project_score", 0))
    new_missing_json = resume.get("missing_skills", "[]")
    new_skills       = []

    # ── Re-analyze for NEW subdomain ──────────────────────────────────────
    if filepath and os.path.exists(filepath):
        try:
            # Get job skills for the SUGGESTED subdomain
            cursor.execute(
                """SELECT js.skill FROM job_skills js
                   JOIN jobs j ON js.job_id = j.id
                   WHERE j.subdomain = %s LIMIT 30""",
                (suggested_subdomain,)
            )
            new_job_skills = [r["skill"] for r in cursor.fetchall()]

            # Read resume text
            with open(filepath, "rb") as f:
                text = extract_text_from_pdf(f)

            if text.strip():
                # Re-analyze for new subdomain
                found_skills     = extract_skills(text, new_job_skills)
                experience_score = extract_experience(text)
                projects         = extract_projects(text)
                project_score    = calculate_project_score(
                    projects, suggested_subdomain
                )

                # Skill score for new subdomain
                if new_job_skills:
                    skill_score = (len(found_skills) / len(new_job_skills)) * 100
                else:
                    skill_score = min(len(found_skills) * 8, 100)

                # Missing skills for new subdomain
                found_lower    = [s.lower() for s in found_skills]
                missing_skills = [
                    s for s in new_job_skills
                    if s.lower() not in found_lower
                ]

                # Final score for new subdomain
                final_score = calculate_final_score(
                    skill_score, experience_score, project_score
                )
                final_score = round(min(final_score, 100), 1)

                new_score        = final_score
                new_skill_score  = round(skill_score, 1)
                new_exp_score    = round(experience_score, 1)
                new_proj_score   = round(project_score, 1)
                new_missing_json = json.dumps(missing_skills)
                new_skills       = found_skills

                print(
                    f"Re-analyzed for {suggested_subdomain}: "
                    f"score={new_score}, skills={new_skill_score}%"
                )

        except Exception as e:
            print(f"Re-analysis error for suggest domain: {e}")
            # Fallback — copy original skills
            cursor.execute(
                "SELECT skill FROM resume_skills WHERE resume_id=%s",
                (resume_id,)
            )
            new_skills = [r["skill"] for r in cursor.fetchall()]

    # ── Check if resume already exists for this email + subdomain ─────────
    cursor.execute(
        "SELECT id FROM resumes WHERE email=%s AND subdomain=%s",
        (resume["email"], suggested_subdomain)
    )
    existing = cursor.fetchone()

    cursor2 = db.cursor()

    if existing:
        # Update existing entry
        existing_id = existing["id"]
        cursor2.execute(
            """UPDATE resumes
               SET name=%s, domain=%s, score=%s, filepath=%s,
                   skill_score=%s, experience_score=%s,
                   project_score=%s, suggested_subdomain=%s,
                   suggest_switch=%s, missing_skills=%s
               WHERE id=%s""",
            (
                resume["name"], suggested_domain,
                new_score, filepath,
                new_skill_score, new_exp_score,
                new_proj_score, "", 0,
                new_missing_json, existing_id
            )
        )
        cursor2.execute(
            "DELETE FROM resume_skills WHERE resume_id=%s", (existing_id,)
        )
        new_resume_id = existing_id
    else:
        # Insert new entry
        cursor2.execute(
            """INSERT INTO resumes
               (name, email, domain, subdomain, score, filepath,
                skill_score, experience_score, project_score,
                suggested_subdomain, suggest_switch, missing_skills)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                resume["name"], resume["email"],
                suggested_domain, suggested_subdomain,
                new_score, filepath,
                new_skill_score, new_exp_score,
                new_proj_score, "", 0,
                new_missing_json
            )
        )
        new_resume_id = cursor2.lastrowid

    # Save skills for new subdomain
    if new_skills:
        for skill in new_skills:
            cursor2.execute(
                "INSERT INTO resume_skills (resume_id, skill) VALUES (%s,%s)",
                (new_resume_id, skill.lower())
            )
    else:
        # Copy original skills as fallback
        cursor.execute(
            "SELECT skill FROM resume_skills WHERE resume_id=%s", (resume_id,)
        )
        for row in cursor.fetchall():
            cursor2.execute(
                "INSERT INTO resume_skills (resume_id, skill) VALUES (%s,%s)",
                (new_resume_id, row["skill"])
            )

    db.commit()
    cursor.close()
    cursor2.close()
    db.close()

    return jsonify({
        "message":   f"Resume analyzed and added to {suggested_subdomain}",
        "new_score": new_score
    })

# ═══════════════════════════════════════════════════════════════════════════════
#  ANALYTICS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/analytics", methods=["GET"])
@token_required
def get_analytics():
    if request.user["role"] != "hr":
        return jsonify({"error": "Unauthorized"}), 403

    db     = get_db_connection()
    cursor = db.cursor(dictionary=True)

    cursor.execute(
        "SELECT subdomain, COUNT(*) as count "
        "FROM resumes GROUP BY subdomain"
    )
    domain_data = cursor.fetchall()

    cursor.execute(
        "SELECT subdomain, AVG(score) as avg_score "
        "FROM resumes GROUP BY subdomain"
    )
    avg_scores = cursor.fetchall()

    cursor.execute(
        "SELECT skill, COUNT(*) as count "
        "FROM resume_skills "
        "GROUP BY skill ORDER BY count DESC LIMIT 10"
    )
    top_skills = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify({
        "domain_data": domain_data,
        "avg_scores":  avg_scores,
        "top_skills":  top_skills,
    })

# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    app.run(debug=True, port=5000)
