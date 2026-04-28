
from PyPDF2 import PdfReader
import re

# ── Try spaCy ─────────────────────────────────────────────────────────────────
try:
    import spacy
    nlp = spacy.load("en_core_web_sm")
    HAS_SPACY = True
except Exception:
    nlp = None
    HAS_SPACY = False

# ═══════════════════════════════════════════════════════════════════════════════
#  SKILL BANK
# ═══════════════════════════════════════════════════════════════════════════════

ALL_SKILLS = [
    # Languages
    "python","java","javascript","typescript","c","c++","c#","php","ruby",
    "swift","kotlin","go","golang","rust","scala","r","matlab","perl",
    "html","css","sql","bash","shell","vhdl","assembly",
    # Web Frontend
    "react","reactjs","angular","vue","vuejs","next.js","nextjs","nuxt",
    "svelte","jquery","bootstrap","tailwind","sass","scss","webpack","vite",
    # Web Backend
    "node.js","nodejs","express","django","flask","fastapi","spring boot",
    "laravel","rails","asp.net","graphql","rest api","soap",
    # Databases
    "mysql","postgresql","mongodb","sqlite","redis","cassandra","oracle",
    "firebase","dynamodb","elasticsearch","neo4j","mariadb","mssql",
    # Cloud & DevOps
    "aws","azure","gcp","google cloud","docker","kubernetes","jenkins",
    "git","github","gitlab","ci/cd","terraform","ansible","linux","nginx",
    "apache","heroku","vercel","netlify",
    # Data Science & ML
    "machine learning","deep learning","nlp","natural language processing",
    "computer vision","tensorflow","pytorch","keras","scikit-learn","sklearn",
    "pandas","numpy","matplotlib","seaborn","opencv","jupyter","colab",
    "huggingface","xgboost","lightgbm","langchain","llm","bert","gpt",
    "data analysis","data science","statistics","tableau","power bi",
    # Mobile
    "android","ios","react native","flutter","xamarin",
    # Tools
    "jira","trello","figma","postman","swagger","vs code","intellij",
    "eclipse","visual studio","arduino","raspberry pi","fpga",
    "xilinx","vivado","wireshark","vmware","autocad","solidworks",
    # Finance
    "tally","tally erp","sap","quickbooks","zoho books","excel",
    "ms excel","financial modeling","financial analysis","accounting",
    "bookkeeping","gst","taxation","auditing","ifrs","gaap","bloomberg",
]

IMPLICIT_SKILLS = {
    "flask":        ["python"],
    "django":       ["python"],
    "fastapi":      ["python"],
    "tensorflow":   ["python","machine learning"],
    "pytorch":      ["python","deep learning"],
    "keras":        ["python","deep learning"],
    "pandas":       ["python","data analysis"],
    "numpy":        ["python"],
    "scikit-learn": ["python","machine learning"],
    "sklearn":      ["python","machine learning"],
    "react":        ["javascript","html","css"],
    "reactjs":      ["javascript","html","css"],
    "angular":      ["javascript","typescript"],
    "vue":          ["javascript"],
    "nodejs":       ["javascript"],
    "node.js":      ["javascript"],
    "express":      ["javascript","nodejs"],
    "next.js":      ["react","javascript"],
    "nextjs":       ["react","javascript"],
    "spring boot":  ["java"],
    "laravel":      ["php"],
    "tailwind":     ["css","html"],
    "bootstrap":    ["css","html"],
    "opencv":       ["python","computer vision"],
    "langchain":    ["python","llm"],
    "huggingface":  ["python","nlp"],
    "xgboost":      ["python","machine learning"],
    "arduino":      ["c","c++"],
    "fpga":         ["vhdl"],
    "xilinx":       ["fpga","vhdl"],
    "vivado":       ["fpga","vhdl"],
}

# ═══════════════════════════════════════════════════════════════════════════════
#  DOMAIN SKILL MAPPING
# ═══════════════════════════════════════════════════════════════════════════════

DOMAIN_SKILLS = {
    "aiml": [
        "python","tensorflow","pytorch","keras","scikit-learn","sklearn",
        "numpy","pandas","matplotlib","opencv","nlp","deep learning",
        "machine learning","computer vision","jupyter","huggingface",
        "xgboost","lightgbm","fastapi","flask","streamlit","langchain",
        "llm","bert","gpt","data science","data analysis",
        "reinforcement learning","statistics",
    ],
    "fullstack": [
        "html","css","javascript","react","vue","angular","node.js","nodejs",
        "express","mongodb","mysql","postgresql","rest api","graphql",
        "typescript","tailwind","bootstrap","next.js","django","flask",
        "docker","kubernetes","git","aws","azure","firebase","redis",
        "linux","ci/cd","nginx","spring boot","php","laravel","reactjs",
    ],
    "finance": [
        "financial analysis","financial modeling","excel","ms excel","tally",
        "gst","taxation","auditing","investment","risk management",
        "compliance","financial reporting","ifrs","gaap","sap","budget",
        "forecasting","valuation","equity","derivatives","corporate finance",
        "bloomberg","sql","python","power bi","tableau",
    ],
    "accountant": [
        "tally","tally erp","accounting","bookkeeping","gst","taxation",
        "income tax","tds","pf","esi","payroll","bank reconciliation",
        "accounts payable","accounts receivable","excel","audit",
        "balance sheet","cash flow","journal entries","ledger",
        "trial balance","sap","quickbooks","zoho books","cost accounting","erp",
    ],
}

DOMAIN_GROUPS = {
    "aiml":       {"domain": "Computer Science", "siblings": ["fullstack"]},
    "fullstack":  {"domain": "Computer Science", "siblings": ["aiml"]},
    "finance":    {"domain": "Commerce",         "siblings": ["accountant"]},
    "accountant": {"domain": "Commerce",         "siblings": ["finance"]},
}

REQUIRED_PROJECTS = {
    "aiml":4, "fullstack":5,
    "finance":3, "accountant":2, "default":3
}

EXPERIENCE_LEVELS = [
    (["10+ year","10 year","decade","director","principal"], 100),
    (["8 year","9 year","architect","staff engineer"],        90),
    (["6 year","7 year","senior","sr.","sr "],               75),
    (["4 year","5 year","mid-level","mid level"],            60),
    (["3 year","associate"],                                  45),
    (["2 year"],                                              35),
    (["1 year"],                                              25),
    (["manager","management"],                                65),
    (["team lead","tech lead"],                               70),
    (["intern","internship","trainee","fresher",
      "fresh graduate","entry level","no experience"],        15),
    (["junior","jr.","jr "],                                  20),
]

# ═══════════════════════════════════════════════════════════════════════════════
#  TEXT EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_text_from_pdf(file):
    try:
        reader = PdfReader(file)
        text   = ""
        for page in reader.pages:
            content = page.extract_text()
            if content:
                text += content + "\n"
        return text
    except Exception as e:
        print(f"PDF error: {e}")
        return ""

# ═══════════════════════════════════════════════════════════════════════════════
#  NAME EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_name(text):
    if HAS_SPACY and nlp:
        doc = nlp(text[:600])
        for ent in doc.ents:
            if ent.label_ == "PERSON" and len(ent.text.split()) >= 2:
                return ent.text.strip()
    for line in text.split("\n")[:6]:
        line = line.strip()
        if (2 <= len(line.split()) <= 5
                and not re.search(r"[@\d/|]", line)
                and not any(kw in line.lower() for kw in
                            ["resume","cv","email","phone","address",
                             "objective","summary","engineer","developer"])):
            return line
    return "Unknown"

# ═══════════════════════════════════════════════════════════════════════════════
#  SKILL EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_skills(text, job_skills):
    """
    Scan full resume for job required skills.
    Also detects implicit skills.
    e.g. if Flask found in resume and Python is job skill → Python matched
    """
    lower = text.lower()
    found = set()

    # Direct match
    for skill in job_skills:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, lower):
            found.add(skill.lower())

    # Implicit match
    for tech, implied_list in IMPLICIT_SKILLS.items():
        if re.search(r'\b' + re.escape(tech) + r'\b', lower):
            for imp in implied_list:
                if imp in [s.lower() for s in job_skills]:
                    found.add(imp)

    return sorted(list(found))


def extract_extra_skills(text, job_skills):
    """
    Skills found anywhere in resume NOT in job requirements.
    These are bonus skills the candidate has.
    """
    lower            = text.lower()
    job_skills_lower = [s.lower() for s in job_skills]
    extra            = set()

    for skill in ALL_SKILLS:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, lower):
            if skill.lower() not in job_skills_lower:
                extra.add(skill)

    for tech, implied_list in IMPLICIT_SKILLS.items():
        if re.search(r'\b' + re.escape(tech) + r'\b', lower):
            if tech not in job_skills_lower:
                extra.add(tech)
            for imp in implied_list:
                if imp not in job_skills_lower:
                    extra.add(imp)

    return sorted(list(extra))

# ═══════════════════════════════════════════════════════════════════════════════
#  EXPERIENCE EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_experience(text):
    lower = text.lower()

    # ───────── DATE BASED EXPERIENCE ─────────
    date_ranges = re.findall(
        r'(\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*\d{4})'
        r'\s*[-–—to]+\s*'
        r'(present|current|now|\b(?:jan|feb|mar|apr|may|jun|jul|aug|'
        r'sep|oct|nov|dec)?\s*\d{4})',
        lower
    )

    total_months = 0
    for start_str, end_str in date_ranges:
        sy = re.search(r'\d{4}', start_str)
        ey = re.search(r'\d{4}', end_str) \
            if end_str not in ("present","current","now") else None

        if sy:
            s = int(sy.group())
            e = 2025 if end_str in ("present","current","now") \
                else (int(ey.group()) if ey else s)

            total_months += max(0, (e - s) * 12)

    total_years = total_months / 12

    # ───────── CONVERT TO 0–20 SCALE ─────────
    if total_years >= 20: return 20
    if total_years >= 15: return 18
    if total_years >= 10: return 15
    if total_years >= 7:  return 13
    if total_years >= 5:  return 11
    if total_years >= 3:  return 8
    if total_years >= 2:  return 6
    if total_years >= 1:  return 4
    if total_years > 0:   return 2

    # ───────── TEXT BASED EXPERIENCE ─────────
    m = re.search(r'(\d+)\s*(?:\+)?\s*years?\s*(?:of\s*)?experience', lower)
    if m:
        yrs = int(m.group(1))

        if yrs >= 20: return 20
        if yrs >= 15: return 18
        if yrs >= 10: return 15
        if yrs >= 7:  return 13
        if yrs >= 5:  return 11
        if yrs >= 3:  return 8
        if yrs >= 2:  return 6
        if yrs >= 1:  return 4
        return 2

    # ───────── KEYWORD BASED ─────────
    for keywords, _ in EXPERIENCE_LEVELS:
        if any(kw in lower for kw in keywords):
            if "senior" in " ".join(keywords):
                return 13
            if "mid" in " ".join(keywords):
                return 8
            if "junior" in " ".join(keywords):
                return 4
            if "fresher" in " ".join(keywords):
                return 2

    # ───────── DEFAULT (FRESHER) ─────────
    return 0

# ═══════════════════════════════════════════════════════════════════════════════
#  PROJECT SCORING
# ═══════════════════════════════════════════════════════════════════════════════

def _score_from_implementation(description_text):
    """
    Score project based on WHAT was implemented.
    Title is only for display.
    Score comes from technologies in description.
    """
    lower   = description_text.lower()
    reasons = []

    ADVANCED_TECH = [
        "machine learning","deep learning","neural network","transformer",
        "bert","gpt","llm","nlp","natural language","computer vision",
        "tensorflow","pytorch","keras","scikit-learn","sklearn","xgboost",
        "recommendation","reinforcement","generative ai",
        "microservice","distributed","kubernetes","real-time","websocket",
        "blockchain","smart contract","cryptocurrency",
        "aws","azure","gcp","google cloud","cloud deployment",
        "ci/cd","devops","docker","containerization",
        "redis","elasticsearch","kafka","rabbitmq",
        "oauth","jwt","encryption","cybersecurity",
        "big data","spark","hadoop","data pipeline",
        "fpga","vhdl","embedded","firmware","iot",
        "socket.io","socket io","live location",
    ]

    INTERMEDIATE_TECH = [
        "react","angular","vue","django","flask","node","express",
        "spring","laravel","rails","nextjs","next.js",
        "mongodb","postgresql","mysql","sqlite","firebase",
        "rest api","graphql","crud","api",
        "html","css","javascript","typescript","python","java","php",
        "android","ios","react native","flutter","mobile",
        "bootstrap","tailwind","jquery",
        "authentication","login","dashboard","admin",
        "chat","booking","management","inventory","shopping",
        "full-stack","fullstack","full stack",
        "git","github","deployment","testing",
        "fastapi","node.js","express.js","reactjs",
    ]

    has_metrics = bool(re.search(
        r'(\d+\s*%|\d+[km+]\s*(?:users?|transactions?)|'
        r'\d+x\s*(?:faster|improvement)|finalist|winner|'
        r'hackathon|national|international|award)',
        lower
    ))

    is_deployed = bool(re.search(
        r'(deployed|production|live|released|published|launched|'
        r'finalist|recognized|featured|500\s*users?|1[k0]\+?\s*users?)',
        lower
    ))

    advanced_found     = [t for t in ADVANCED_TECH
                          if re.search(r'\b' + re.escape(t) + r'\b', lower)]
    intermediate_found = [t for t in INTERMEDIATE_TECH
                          if re.search(r'\b' + re.escape(t) + r'\b', lower)]

    if advanced_found:
        score   = min(70 + len(advanced_found) * 5, 100)
        level   = "advanced"
        reasons = advanced_found[:3]
    elif len(intermediate_found) >= 3:
        score   = min(55 + len(intermediate_found) * 3, 85)
        level   = "intermediate"
        reasons = intermediate_found[:3]
    elif intermediate_found:
        score   = 50 + len(intermediate_found) * 3
        level   = "intermediate"
        reasons = intermediate_found[:3]
    else:
        score   = 35
        level   = "beginner"
        reasons = []

    if has_metrics: score = min(score + 10, 100)
    if is_deployed: score = min(score + 5,  100)

    return level, round(score), reasons

# ═══════════════════════════════════════════════════════════════════════════════
#  PROJECT EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════
def extract_projects(text):
    """
    Flexible project extractor for ALL resume formats:
    1. Title: description on same line  → SOSafe: A real-time...
    2. Short title line + bullets        → Social Media Scheduler
    3. PROJECTS/INTERNSHIP's header     → any variation
    4. No projects section              → scan work achievements
    """
    projects    = []
    seen_titles = set()
    lines       = text.split("\n")

    proj_header = re.compile(
        r'^[\s]*(projects?|personal\s+projects?|academic\s+projects?|'
        r'key\s+projects?|notable\s+projects?|selected\s+projects?|'
        r'project\s+experience|project\s+work|project\s+highlights|'
        r'relevant\s+projects?|side\s+projects?|open\s+source|'
        r'projects?\s*/\s*internships?|internships?\s*/\s*projects?|'
        r'projects?\s+and\s+internships?|internships?\s+and\s+projects?|'
        r'projects?\s*[/&]\s*\w+)'
        r'[\s\'\"\`s:/-]*$',
        re.IGNORECASE
    )

    section_end = re.compile(
        r'^[\s]*(work\s+experience|professional\s+experience|experience|'
        r'employment|^internship$|education|academic|'
        r'skills?|technical\s+skills?|core\s+competencies|'
        r'certifications?|certificates?|awards?|achievements?|'
        r'references?|summary|objective|profile|volunteer|'
        r'publications?|languages?|interests?|hobbies|'
        r'extra.curricular|activities|leadership|involvement|'
        r'honors?|strengths?|accomplishments?)[\s:]*$',
        re.IGNORECASE
    )

    proj_start = -1
    proj_end   = len(lines)

    # Find "PROJECTS/INTERNSHIP"‑like section
    for i, line in enumerate(lines):
        stripped = line.strip()
        if not stripped:
            continue
        if proj_start == -1 and proj_header.match(stripped):
            proj_start = i
            continue
        if proj_start != -1 and i > proj_start and section_end.match(stripped):
            proj_end = i
            break

    if proj_start != -1:
        projects = _parse_project_section(
            lines[proj_start + 1 : proj_end], seen_titles
        )

    if not projects:
        projects = _scan_work_achievements(lines, seen_titles)

    return projects


def _parse_project_section(section_lines, seen_titles):
    projects          = []
    current_title     = None
    current_desc_lines = []

    def flush():
        nonlocal current_title, current_desc_lines
        if not current_title:
            return
        tl = current_title.lower().strip()
        if tl not in seen_titles and len(current_title.strip()) >= 3:
            seen_titles.add(tl)
            desc_text = " ".join(current_desc_lines).strip()
            full_text = (current_title.lower() + " " + desc_text).strip()
            level, score, reasons = _score_from_implementation(full_text)
            projects.append({
                "title":   current_title.strip(),
                "level":   level,
                "score":   score,
                "reasons": reasons
            })
        current_title     = None
        current_desc_lines = []

    bullet_markers = r'^(?:•|·|[-*•▪◦✓➤➢→]|●)'
    title_like = r'^[A-Z0-9][A-Za-z0-9\s\-_:,]{2,}'
    tools_line = r'^(tools?\s*(used)?|tech(?:nologies)?|stack|frameworks?|languages?)\s*[:–-]'

    i = 0
    while i < len(section_lines):
        line = section_lines[i]
        stripped = line.strip()
        if not stripped:
            i += 1
            continue

        # Skip section‑end lines
        if section_end.match(stripped):
            flush()
            break

        # Skip pure dates
        if re.match(r'(\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?\s*\d{4}\s*[–-]\s*(?:\d{4}|present|current|now))',
                   stripped, re.IGNORECASE):
            i += 1
            continue

        # Skip emails / links
        if re.search(r'(https?://|www\.|@gmail|linkedin\.com|github\.com/\w+/\w)', stripped, re.IGNORECASE):
            i += 1
            continue

        # Pattern 1: "Title: description" on same line (plain or bullet)
        colon_match = re.match(r'^([^:]{3,120}):\s*(.+)$', stripped)
        if colon_match:
            title_part  = colon_match.group(1).strip()
            desc_part   = colon_match.group(2).strip()
            if 1 <= len(title_part.split()) <= 12:
                title_clean = re.sub(r'\s*\([^)]{1,200}\)', '', title_part).strip()
                if len(title_clean) < 3:
                    title_clean = title_part
                flush()
                current_title     = title_clean
                current_desc_lines = [desc_part.lower()]
            i += 1
            continue

        # Pattern 2: Bullet‑style project: "• Title: Description"
        if re.match(bullet_markers, stripped):
            bullet_content = re.sub(bullet_markers + r'\s*', '', stripped, count=1).strip()
            if not bullet_content:
                i += 1
                continue

            # Case 2a: Bullet with colon
            colon_bullet = re.match(r'^([^:]{3,120}):\s*(.+)$', bullet_content)
            if colon_bullet:
                title_part  = colon_bullet.group(1).strip()
                desc_part   = colon_bullet.group(2).strip()
                if 1 <= len(title_part.split()) <= 12:
                    title_clean = re.sub(r'\s*\([^)]{1,200}\)', '', title_part).strip()
                    if len(title_clean) < 3:
                        title_clean = title_part
                    flush()
                    current_title     = title_clean
                    current_desc_lines = [desc_part.lower()]
                    i += 1
                    continue

            # Case 2b: Bullet title only (no colon), next bullets are description
            flush()
            current_title     = bullet_content
            current_desc_lines = []
            i += 1
            while i < len(section_lines):
                next_line = section_lines[i].strip()
                if not next_line or re.match(r'^[A-Z]', next_line):
                    break
                if not re.match(bullet_markers, next_line):
                    break
                cleaned = re.sub(bullet_markers + r'\s*', '', next_line, count=1).strip()
                if cleaned and len(cleaned) >= 10:
                    current_desc_lines.append(cleaned.lower())
                i += 1
            continue

        # Pattern 3: Tools / Tech line
        if re.match(tools_line, stripped, re.IGNORECASE):
            if current_title:
                current_desc_lines.append(stripped.lower())
            i += 1
            continue

        # Pattern 4: Short title line (no bullet, no colon)
        if (re.match(title_like, stripped)
                and 2 <= len(stripped.split()) <= 10
                and ':' not in stripped
                and not re.search(r'(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}', stripped, re.IGNORECASE)):

            flush()
            current_title = stripped
            current_desc_lines = []
            i += 1
            continue

        # Pattern 5: Bullet description under a title
        if (current_title
                and re.match(bullet_markers, stripped)):

            cleaned = re.sub(bullet_markers + r'\s*', '', stripped, count=1).strip()
            if cleaned and len(cleaned) >= 10:
                current_desc_lines.append(cleaned.lower())
            i += 1
            continue

        # Pattern 6: Non‑bullet description under a title (e.g., "Built a full‑stack...")
        if (current_title
                and stripped
                and re.match(r'^(built|developed|designed|created|implemented|using|'
                             r'worked|collaborated|integrated|deployed|tested|wrote|added|'
                             r'fixed|optimized|managed|led|improved|reduced|increased|'
                             r'released|featured|presented|partnered|secured|obtained|'
                             r'launched|utilized|leveraged|contributed|maintained|'
                             r'conducted|assisted|supported|enabled|performed|'
                             r'responsible|helped|participated|gained|earned|achieved|'
                             r'recognized|selected|demonstrated|applied|analyzed|'
                             r'processed|delivered|ensured|exposure)\s+', stripped, re.IGNORECASE)):

            current_desc_lines.append(stripped.lower())
            i += 1
            continue

        # Skip anything else
        i += 1

    flush()
    return projects


def _scan_work_achievements(lines, seen_titles):
    """
    For resumes with NO projects section.
    Scans work experience for technical achievement bullets.
    """
    projects = []

    tech_verbs = [
        "implemented","designed","developed","built","created","optimized",
        "integrated","deployed","architected","engineered","automated",
        "migrated","established","constructed","launched","delivered",
        "programmed","configured","customized","spearheaded","introduced",
        "pioneered","utilized","leveraged","employed","managed","led",
    ]

    tech_nouns = [
        "system","software","application","framework","module","pipeline",
        "infrastructure","platform","tool","script","database","api",
        "service","network","hardware","fpga","virtualization","testing",
        "automation","algorithm","model","dashboard","interface",
        "architecture","solution","integration","migration","monitoring",
        "control","engine","plugin","library","component","feature",
        "website","app","bot","microservice","cluster","container",
        "code","codebase","program","workflow","circuit",
    ]

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        clean       = re.sub(r'^[•·\-\*●▪◦✓➤➢→]\s*', '', stripped).strip()
        clean_lower = clean.lower()

        starts_technical = any(
            clean_lower.startswith(v) for v in tech_verbs
        )
        if not starts_technical:
            continue

        has_tech = any(n in clean_lower for n in tech_nouns)
        if not has_tech:
            continue

        if len(clean) < 20 or len(clean) > 250:
            continue

        words      = clean.split()
        stop_words = {
            "using","with","for","via","and","by","resulting","which",
            "that","to","across","through","into","from","of","the",
            "a","an","in","on","at","its","their",
        }
        title_words = []
        for w in words[:10]:
            if w.lower() in stop_words and len(title_words) >= 3:
                break
            title_words.append(w)
            if len(title_words) >= 5:
                break

        title = " ".join(title_words).strip(" ,.")
        if len(title.split()) < 3:
            continue

        title_lower = title.lower()
        if title_lower in seen_titles:
            continue

        seen_titles.add(title_lower)
        level, score, reasons = _score_from_implementation(clean_lower)
        projects.append({
            "title":   title,
            "level":   level,
            "score":   score,
            "reasons": reasons
        })

        if len(projects) >= 6:
            break

    return projects

# ═══════════════════════════════════════════════════════════════════════════════
#  CERTIFICATION EXTRACTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_certifications(text):
    lines   = text.split("\n")
    certs   = []
    seen    = set()
    in_cert = False

    cert_keywords = [
        "certified","certification","certificate","aws certified",
        "google cloud certified","microsoft certified","oracle certified",
        "coursera","udemy","nptel","cisco","comptia","pmp","scrum",
        "edx","udacity","linkedin learning","pluralsight","six sigma",
    ]

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        lower = stripped.lower()

        if re.match(r'^certif', lower):
            in_cert = True
            continue
        if in_cert and re.match(
            r'^(experience|education|skill|project|award|'
            r'reference|summary|strength|achievement)',
            lower
        ):
            in_cert = False

        if in_cert and len(stripped) > 5:
            title = stripped[:120].strip(" -•●▪◦*")
            if title.lower() not in seen:
                seen.add(title.lower())
                certs.append(title)
        elif any(kw in lower for kw in cert_keywords) and len(stripped) > 8:
            title = stripped[:120].strip(" -•●▪◦*")
            if title.lower() not in seen:
                seen.add(title.lower())
                certs.append(title)

    return certs[:10]

# ═══════════════════════════════════════════════════════════════════════════════
#  CROSS DOMAIN SUGGESTION
# ═══════════════════════════════════════════════════════════════════════════════

def calculate_domain_score(text, subdomain):
    """
    Calculate how well resume matches a specific subdomain
    based on skill keyword matching.
    Returns score 0-100.
    """
    lower      = text.lower()
    sub_key    = subdomain.lower().replace(" ","").replace("-","")
    skill_bank = DOMAIN_SKILLS.get(sub_key, [])

    if not skill_bank:
        return 0

    matched = 0
    for skill in skill_bank:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, lower):
            matched += 1

    return round((matched / len(skill_bank)) * 100, 1)


def get_domain_suggestion(text, current_subdomain, current_domain_score):
    """
    Compare resume against sibling subdomains in same domain.

    Rules:
    - Calculate domain score for current subdomain
    - Calculate domain score for sibling subdomains
    - Only suggest if sibling score is MORE THAN 5 points higher
    - Both scores calculated same way for fair comparison

    Examples:
        AIML domain score=15, Fullstack domain score=71 → diff=56 → SUGGEST ✅
        AIML domain score=35, Fullstack domain score=39 → diff=4  → NO ❌
        AIML domain score=35, Fullstack domain score=41 → diff=6  → SUGGEST ✅
        Finance=55, Accountant=61 → diff=6 → SUGGEST ✅
        Finance=60, Accountant=64 → diff=4 → NO ❌
    """
    sub_key = current_subdomain.lower().replace(" ","").replace("-","")
    info    = DOMAIN_GROUPS.get(sub_key)

    if not info:
        return {"suggest": False}

    siblings          = info.get("siblings", [])
    best_sub          = None
    best_score        = 0
    MINIMUM_THRESHOLD = 5  # must be MORE than 5 points higher to suggest

    for sibling in siblings:
        sibling_score = calculate_domain_score(text, sibling)
        difference    = sibling_score - current_domain_score

        # Only suggest if strictly more than 5 points higher
        if difference > MINIMUM_THRESHOLD:
            if sibling_score > best_score:
                best_score = sibling_score
                best_sub   = sibling

    if best_sub:
        sibling_info     = DOMAIN_GROUPS.get(best_sub, {})
        suggested_domain = sibling_info.get("domain", info["domain"])
        difference       = round(best_score - current_domain_score, 1)

        return {
            "suggest":             True,
            "suggested_subdomain": best_sub,
            "suggested_domain":    suggested_domain,
            "suggested_score":     round(best_score, 1),
            "current_score":       round(current_domain_score, 1),
            "difference":          difference,
            "message": (
                f"Your resume matches {best_sub.upper()} better "
                f"({round(best_score, 1)}%) than "
                f"{current_subdomain.upper()} "
                f"({round(current_domain_score, 1)}%) — "
                f"{difference}% higher. "
                f"Would you like to also apply for {best_sub.upper()}?"
            )
        }

    return {"suggest": False}

# ═══════════════════════════════════════════════════════════════════════════════
#  SCORE CALCULATIONS
# ═══════════════════════════════════════════════════════════════════════════════

def calculate_project_score(projects, subdomain="default"):
    if not projects:
        return 0
    sub_key     = subdomain.lower().replace(" ","")
    req         = REQUIRED_PROJECTS.get(sub_key, REQUIRED_PROJECTS["default"])
    avg_score   = sum(p["score"] for p in projects) / len(projects)
    count_ratio = min(len(projects) / req, 1.0)
    return round(avg_score * count_ratio, 1)


def calculate_final_score(skill, exp, project, mode="default"):
    if mode == "experience":
        return round(0.2*skill + 0.6*exp + 0.2*project, 1)
    elif mode == "skills":
        return round(0.6*skill + 0.2*exp + 0.2*project, 1)
    elif mode == "projects":
        return round(0.2*skill + 0.2*exp + 0.6*project, 1)
    else:
        return round(0.5*skill + 0.3*exp + 0.2*project, 1)
