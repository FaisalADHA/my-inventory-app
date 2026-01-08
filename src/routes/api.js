// src/routes/api.js
const express = require("express");
const router = express.Router();
const { db } = require("../config/firebase");

// --- API AUTH (LOGIN & REGISTER) ---

// 1. LOGIN (Update: Mengirim docId)
router.post("/login", async (req, res) => {
  const { user_id, password } = req.body;
  try {
    const usersRef = db.collection("users");
    const snapshot = await usersRef.where("user_id", "==", user_id).get();

    if (snapshot.empty) return res.status(404).json({ success: false, message: "User ID tidak ditemukan!" });

    let userData = {};
    let docId = "";

    snapshot.forEach((doc) => {
      userData = doc.data();
      docId = doc.id; // Ambil ID Dokumen Firestore
    });

    if (userData.password !== password) {
      return res.status(401).json({ success: false, message: "Password Salah!" });
    }

    // Kirim data user + docId agar bisa diedit nanti
    res.json({ success: true, user: { ...userData, docId }, message: "Login Berhasil!" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 2. REGISTER
router.post("/register", async (req, res) => {
  const { user_id, email, password } = req.body;
  try {
    const usersRef = db.collection("users");
    const snapshot = await usersRef.where("user_id", "==", user_id).get();

    if (!snapshot.empty) return res.status(400).json({ success: false, message: "User ID sudah digunakan!" });

    const newUser = {
      user_id,
      email,
      password,
      created_at: new Date().toISOString(),
    };

    await db.collection("users").add(newUser);
    res.json({ success: true, message: "Akun berhasil dibuat!" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// --- API PROFIL PENGGUNA ---

// 3. GET PROFILE (Ambil Data Terbaru dari DB)
router.get("/profile/:docId", async (req, res) => {
  try {
    const docRef = db.collection("users").doc(req.params.docId);
    const doc = await docRef.get();
    if (!doc.exists) return res.status(404).json({ success: false });
    res.json({ success: true, data: doc.data() });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// 4. UPDATE EMAIL
router.put("/update-email", async (req, res) => {
  const { docId, email } = req.body;
  try {
    await db.collection("users").doc(docId).update({ email: email });
    res.json({ success: true, message: "Email berhasil diperbarui!" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 5. GANTI PASSWORD
router.put("/change-password", async (req, res) => {
  const { docId, oldPassword, newPassword } = req.body;
  try {
    const docRef = db.collection("users").doc(docId);
    const doc = await docRef.get();

    // Cek Password Lama
    if (doc.data().password !== oldPassword) {
      return res.status(400).json({ success: false, message: "Password Lama Salah!" });
    }

    await docRef.update({ password: newPassword });
    res.json({ success: true, message: "Password berhasil diganti!" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// 6. HAPUS AKUN PERMANEN
router.delete("/delete-account/:docId", async (req, res) => {
  try {
    await db.collection("users").doc(req.params.docId).delete();
    res.json({ success: true, message: "Akun telah dihapus permanen." });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// --- API BARANG (JANGAN DIHAPUS, TETAP PERLU) ---
// (Paste kembali kode CRUD Barang yang lama di sini agar fitur barang tidak hilang)
router.get("/barang", async (req, res) => {
  /* ...kode lama... */ const snapshot = await db.collection("barang").get();
  let data = [];
  snapshot.forEach((doc) => {
    let item = doc.data();
    item.id = doc.id;
    data.push(item);
  });
  res.json(data);
});
router.post("/barang", async (req, res) => {
  const newData = req.body;
  newData.created_at = new Date().toISOString();
  const docRef = await db.collection("barang").add(newData);
  res.json({ id: docRef.id });
});
router.put("/barang/:id", async (req, res) => {
  await db.collection("barang").doc(req.params.id).update(req.body);
  res.json({ msg: "ok" });
});
router.delete("/barang/:id", async (req, res) => {
  await db.collection("barang").doc(req.params.id).delete();
  res.json({ msg: "ok" });
});
router.delete("/barang", async (req, res) => {
  const s = await db.collection("barang").get();
  const b = db.batch();
  s.docs.forEach((d) => b.delete(d.ref));
  await b.commit();
  res.json({ msg: "ok" });
});

module.exports = router;
