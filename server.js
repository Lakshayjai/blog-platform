// server.js (ES module)
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// body parsers (express built-ins)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// In-memory "database" (Phase 1 only)
let users = [];    // { username, password }
let posts = [];    // { id, title, content, author, createdAt }

// Very simple session emulation (works for dev only)
let currentUser = null;

/* ------------------ Routes ------------------ */

// Home - list all posts
app.get("/", (req, res) => {
  // Sort newest first
  const sorted = posts.slice().sort((a, b) => b.createdAt - a.createdAt);
  res.render("index", { posts: sorted, user: currentUser });
});

// Signup - form
app.get("/signup", (req, res) => {
  res.render("signup", { error: null });
});

// Signup - handle submission
app.post("/signup", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.render("signup", { error: "Provide both username and password." });
  }
  const exists = users.find(u => u.username === username);
  if (exists) {
    return res.render("signup", { error: "Username already taken." });
  }
  users.push({ username, password });
  // Auto-login after signup
  currentUser = { username };
  res.redirect("/dashboard");
});

// Login - form
app.get("/login", (req, res) => {
  res.render("login", { error: null });
});

// Login - handle
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) {
    return res.render("login", { error: "Invalid username or password." });
  }
  currentUser = { username: user.username };
  res.redirect("/dashboard");
});

// Logout
app.get("/logout", (req, res) => {
  currentUser = null;
  res.redirect("/");
});

// Dashboard - create post form and user's posts
app.get("/dashboard", (req, res) => {
  if (!currentUser) return res.redirect("/login");
  const userPosts = posts.filter(p => p.author === currentUser.username).sort((a,b)=>b.createdAt-a.createdAt);
  res.render("dashboard", { user: currentUser, posts: userPosts, error: null });
});

// Create post (handle)
app.post("/create-post", (req, res) => {
  if (!currentUser) return res.redirect("/login");
  const { title, content } = req.body;
  if (!title || !content) {
    const userPosts = posts.filter(p => p.author === currentUser.username).sort((a,b)=>b.createdAt-a.createdAt);
    return res.render("dashboard", { user: currentUser, posts: userPosts, error: "Title and content required." });
  }
  const id = posts.length; // simple incremental id (index)
  posts.push({
    id,
    title,
    content,
    author: currentUser.username,
    createdAt: Date.now()
  });
  res.redirect("/posts/" + id);
});

// View single post
app.get("/posts/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  const post = posts.find(p => p.id === id);
  if (!post) return res.status(404).send("Post not found");
  res.render("post", { post, user: currentUser });
});

// 404 fallback
app.use((req, res) => {
  res.status(404).send("Page not found");
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
