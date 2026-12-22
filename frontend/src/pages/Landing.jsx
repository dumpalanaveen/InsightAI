import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Brand, { Icon } from "../components/Brand";
import ProfileMenu from "../components/ProfileMenu";

const features = [
  [
    "files?type=datasets",
    "Explore spreadsheets",
    "Upload CSV or Excel files, check column types and preview your rows before you start.",
  ],
  [
    "files?type=documents",
    "Search documents",
    "Ask questions across PDF files and review the passages behind each answer.",
  ],
  [
    "reports",
    "Build reports",
    "Turn your findings into a PDF with a summary and recommendations for your team.",
  ],
];
const formats = [
  ["table_chart", "CSV"],
  ["grid_on", "Excel"],
  ["picture_as_pdf", "PDF"],
  ["monitoring", "Charts"],
  ["description", "Reports"],
];
const modes = {
  "Ask a question": "",
  "Create a chart": "Create a chart showing ",
  "Write a summary": "Summarize ",
};

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState("Ask a question");
  function start(e) {
    e.preventDefault();
    navigate("/chat?new=1", {
      state: { question: modes[mode] + question.trim() },
    });
  }
  return (
    <div className="public-site">
      <div className="hero-navy" id="home">
        <header className="wrap bar">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#workflow">How it works</a>
            <a href="#reports">Reports</a>
          </nav>
          <div className="account">
            {user ? (
              <>
                <Link className="button white" to="/dashboard">
                  Open workspace
                </Link>
                <ProfileMenu />
              </>
            ) : !loading && (
              <>
                <Link to="/login">Log in</Link>
                <Link className="button white" to="/register">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </header>
        <section className="wrap intro">
          <img
            className="intro-visual"
            src="/analysis-laptop.png"
            fetchpriority="high"
            alt=""
          />
          <div className="hero-copy">
            <h1>
              Make sense of
              <br />
              your data in
              <br />
              plain English.
            </h1>
            <p>
              Ask questions about your spreadsheets and PDFs. Get answers,
              charts and reports in one workspace.
            </p>
          </div>
        </section>
      </div>
      <main>
        <div className="wrap">
          <form className="ask-bar" onSubmit={start}>
            <label className="mode">
              <Icon name="tune" />
              <select
                aria-label="Analysis type"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                {Object.keys(modes).map((key) => (
                  <option key={key}>{key}</option>
                ))}
              </select>
            </label>
            <label className="ask-input">
              <Icon name="search" />
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                aria-label="Your question"
                placeholder={
                  mode === "Ask a question"
                    ? "What drove sales last quarter?"
                    : mode === "Create a chart"
                      ? "Monthly sales by region"
                      : "Key findings in my latest report"
                }
              />
            </label>
            <button className="button blue">
              Ask AI Analyst <Icon name="arrow_forward" />
            </button>
          </form>
          <div className="formats">
            {formats.map(([icon, label]) => (
              <span key={label}>
                <Icon name={icon} />
                {label}
              </span>
            ))}
          </div>
        </div>
        <section className="services" id="features">
          <div className="wrap">
            <div className="section-intro">
              <h2>Explore your data</h2>
              <p>
                Start with the files you already use. InsightAI helps you check
                the numbers, find supporting evidence and share what you learn.
              </p>
            </div>
            <div className="feature-grid">
              {features.map(([route, title, copy], i) => (
                <Link to={"/" + route} key={route}>
                  <div className={"feature-photo feature-photo-" + i} />
                  <h3>
                    {title}
                    <Icon name="arrow_outward" />
                  </h3>
                  <p>{copy}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section id="workflow" className="wrap workflow">
          <div>
            <h2>How it works</h2>
            <p>Go from a source file to a shareable report in three steps.</p>
            <Link className="button blue" to={user ? "/files" : "/register"}>
              Get started <Icon name="arrow_forward" />
            </Link>
          </div>
          <ol>
            {[
              [
                "Add your files",
                "Upload a spreadsheet or index a PDF in your workspace.",
              ],
              [
                "Ask the analyst",
                "Choose a dataset, compare trends and follow up with questions.",
              ],
              [
                "Share your results",
                "Review your charts and download a PDF report.",
              ],
            ].map(([title, copy], i) => (
              <li key={title}>
                <b>0{i + 1}</b>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section
          className="report-guide"
          id="reports"
          aria-labelledby="report-heading"
        >
          <div className="wrap">
            <div>
              <h2 id="report-heading">Project reports</h2>
              <p>
                Turn a dataset into a PDF that your team can review and share.
              </p>
              <Link className="button blue" to="/reports">
                Open Reports <Icon name="arrow_forward" />
              </Link>
            </div>
            <ol>
              {[
                [
                  "table_chart",
                  "Choose a dataset",
                  "Upload a CSV or Excel workbook in Files. Preview its rows and columns, then select it in Reports.",
                ],
                [
                  "summarize",
                  "Generate the report",
                  "Select Generate PDF Report. InsightAI summarizes your data and adds recommendations based on the results.",
                ],
                [
                  "download",
                  "Review and share",
                  "Open the saved report, check the findings against your source data and download the PDF to share with your team.",
                ],
              ].map(([icon, title, copy]) => (
                <li key={icon}>
                  <Icon name={icon} />
                  <div>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap footer-grid">
          <nav aria-label="Site index">
            <h2>Site index</h2>
            <a href="#features">Features</a>
            <a href="#workflow">How it works</a>
            <a href="#reports">Project reports</a>
          </nav>
          <nav aria-label="Workspace">
            <h2>Workspace</h2>
            <Link to="/dashboard">Overview</Link>
            <Link to="/files">Files</Link>
            <Link to="/datasets">Datasets</Link>
            <Link to="/documents">Documents</Link>
          </nav>
          <nav aria-label="Analysis">
            <h2>Analysis</h2>
            <Link to="/chat">AI Analyst</Link>
            <Link to="/analytics">Analytics</Link>
            <Link to="/reports">Reports</Link>
          </nav>
          <div>
            <Brand />
            <a className="back-top" href="#home">
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
