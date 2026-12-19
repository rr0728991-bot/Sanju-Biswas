require("dotenv").config();
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database(path.join(__dirname, "data", "gsm.db"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS devices (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 brand TEXT NOT NULL, model TEXT NOT NULL, chipset TEXT DEFAULT '',
 android_version TEXT DEFAULT '', tool_name TEXT DEFAULT '',
 supported_operations TEXT DEFAULT '', notes TEXT DEFAULT '',
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS admins (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL
);
`);
const count = db.prepare("SELECT COUNT(*) n FROM devices").get().n;
if (!count) {
  const seed = db.prepare(`INSERT INTO devices
   (brand,model,chipset,android_version,tool_name,supported_operations,notes)
   VALUES (?,?,?,?,?,?,?)`);
  [
    ["Samsung","Galaxy A14 5G","MediaTek Dimensity 700","Android 13–14","Example service tools","Firmware information; device identification","Sample record — verify compatibility before servicing."],
    ["Xiaomi","Redmi Note 12","Snapdragon 685","Android 12–14","Example service tools","Firmware information; device identification","Sample record — verify compatibility before servicing."],
    ["Vivo","Y21","MediaTek Helio P35","Android 11–12","Example service tools","Firmware information; device identification","Sample record — verify compatibility before servicing."]
  ].forEach(x => seed.run(...x));
}
const adminUser = process.env.ADMIN_USERNAME || "admin";
const adminPass = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";
if (!db.prepare("SELECT id FROM admins WHERE username=?").get(adminUser)) {
  db.prepare("INSERT INTO admins(username,password_hash) VALUES(?,?)")
    .run(adminUser, bcrypt.hashSync(adminPass, 12));
}
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(session({
 secret: process.env.SESSION_SECRET || "development-only-change-me",
 resave:false, saveUninitialized:false,
 cookie:{ httpOnly:true, sameSite:"lax", secure: process.env.NODE_ENV === "production", maxAge: 8*60*60*1000 }
}));
app.use(express.static(path.join(__dirname,"public")));

const safe = s => String(s || "").trim();
function adminOnly(req,res,next){ if(req.session.admin) return next(); res.status(401).json({error:"Admin login required"}); }

app.get("/api/devices",(req,res)=>{
 const q=safe(req.query.q), brand=safe(req.query.brand);
 let sql="SELECT * FROM devices WHERE 1=1", args=[];
 if(q){sql+=" AND (brand LIKE ? OR model LIKE ? OR chipset LIKE ? OR tool_name LIKE ?)"; args.push(...Array(4).fill("%"+q+"%"));}
 if(brand){sql+=" AND brand=?";args.push(brand);}
 sql+=" ORDER BY brand,model";
 res.json(db.prepare(sql).all(...args));
});
app.get("/api/brands",(req,res)=>res.json(db.prepare("SELECT DISTINCT brand FROM devices ORDER BY brand").all().map(x=>x.brand)));
app.post("/api/admin/login",(req,res)=>{
 const user=safe(req.body.username), pass=String(req.body.password||"");
 const row=db.prepare("SELECT * FROM admins WHERE username=?").get(user);
 if(!row || !bcrypt.compareSync(pass,row.password_hash)) return res.status(401).json({error:"Invalid username or password"});
 req.session.admin={id:row.id,username:row.username}; res.json({ok:true,username:user});
});
app.post("/api/admin/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get("/api/admin/me",(req,res)=>res.json({admin:req.session.admin||null}));
app.get("/api/admin/devices",adminOnly,(req,res)=>res.json(db.prepare("SELECT * FROM devices ORDER BY updated_at DESC").all()));
app.post("/api/admin/devices",adminOnly,(req,res)=>{
 const d=req.body;
 if(!safe(d.brand)||!safe(d.model)) return res.status(400).json({error:"Brand and model are required"});
 const info=[d.brand,d.model,d.chipset,d.android_version,d.tool_name,d.supported_operations,d.notes].map(safe);
 const result=db.prepare(`INSERT INTO devices(brand,model,chipset,android_version,tool_name,supported_operations,notes)
 VALUES(?,?,?,?,?,?,?)`).run(...info);
 res.json({ok:true,id:result.lastInsertRowid});
});
app.put("/api/admin/devices/:id",adminOnly,(req,res)=>{
 const d=req.body;
 if(!safe(d.brand)||!safe(d.model)) return res.status(400).json({error:"Brand and model are required"});
 const info=[d.brand,d.model,d.chipset,d.android_version,d.tool_name,d.supported_operations,d.notes].map(safe);
 const result=db.prepare(`UPDATE devices SET brand=?,model=?,chipset=?,android_version=?,tool_name=?,supported_operations=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
 .run(...info,Number(req.params.id));
 res.json({ok:!!result.changes});
});
app.delete("/api/admin/devices/:id",adminOnly,(req,res)=>{
 const result=db.prepare("DELETE FROM devices WHERE id=?").run(Number(req.params.id));
 res.json({ok:!!result.changes});
});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`GSM Tool Database running at http://localhost:${port}`));
