console.log("=== SERVER RESTART - KODE BARU DIMUAT ==="); // Tanda kode baru berjalan

const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const cors = require("cors");
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// --- PERBAIKAN PATH (MENGGUNAKAN __dirname) ---
// __dirname = D:\my-inventory-app\src
// path.join(__dirname, '../views') = D:\my-inventory-app\views (BENAR)

const VIEWS_DIR = path.join(__dirname, "../views");
const PUBLIC_DIR = path.join(__dirname, "../public");

// Cek di terminal apakah path sudah benar
console.log("Target Folder Views:", VIEWS_DIR);

app.set("view engine", "ejs");
app.set("views", VIEWS_DIR);

// Static Folder
app.use(express.static(PUBLIC_DIR));

// ----------------------------------------------------

// Routes
const apiRoutes = require("./routes/api");
app.use("/api", apiRoutes);

// Halaman Utama
app.get("/", (req, res) => {
  res.render("index");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
