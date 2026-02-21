import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("talent_ai.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS candidates (
    id TEXT PRIMARY KEY,
    name TEXT,
    resume_text TEXT,
    target_role TEXT,
    analysis_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tests (
    id TEXT PRIMARY KEY,
    candidate_id TEXT,
    test_json TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(candidate_id) REFERENCES candidates(id)
  );

  CREATE TABLE IF NOT EXISTS results (
    id TEXT PRIMARY KEY,
    test_id TEXT,
    user_answers_json TEXT,
    evaluation_json TEXT,
    insights_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(test_id) REFERENCES tests(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/candidates", (req, res) => {
    const { id, name, resume_text, target_role, analysis_json } = req.body;
    const stmt = db.prepare("INSERT INTO candidates (id, name, resume_text, target_role, analysis_json) VALUES (?, ?, ?, ?, ?)");
    stmt.run(id, name, resume_text, target_role, JSON.stringify(analysis_json));
    res.json({ success: true });
  });

  app.post("/api/tests", (req, res) => {
    const { id, candidate_id, test_json } = req.body;
    const stmt = db.prepare("INSERT INTO tests (id, candidate_id, test_json) VALUES (?, ?, ?)");
    stmt.run(id, candidate_id, JSON.stringify(test_json));
    res.json({ success: true });
  });

  app.post("/api/results", (req, res) => {
    const { id, test_id, user_answers_json, evaluation_json, insights_json } = req.body;
    const stmt = db.prepare("INSERT INTO results (id, test_id, user_answers_json, evaluation_json, insights_json) VALUES (?, ?, ?, ?, ?)");
    stmt.run(id, test_id, JSON.stringify(user_answers_json), JSON.stringify(evaluation_json), JSON.stringify(insights_json));
    res.json({ success: true });
  });

  app.get("/api/results/:id", (req, res) => {
    const stmt = db.prepare("SELECT * FROM results WHERE id = ?");
    const result = stmt.get(req.params.id);
    if (result) {
      res.json({
        ...result,
        user_answers_json: JSON.parse(result.user_answers_json),
        evaluation_json: JSON.parse(result.evaluation_json),
        insights_json: JSON.parse(result.insights_json)
      });
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
