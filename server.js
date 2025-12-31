const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

// Teacher-defined student IDs
const validStudents = ["101","102","103","104"];

let currentExam = null;
let answers = {};
let results = [];

app.post("/upload", upload.fields([
  { name: "question" },
  { name: "answer" }
]), (req,res)=>{
  if(!req.files || !req.files.answer){
    return res.status(400).json({error:"Answer file required"});
  }

  const txt = fs.readFileSync(req.files.answer[0].path,"utf8");
  answers = {};
  txt.split("\n").forEach(line=>{
    const [q,a] = line.split(".");
    if(q && a) answers[q.trim()] = a.trim();
  });

  currentExam = {
    name: req.body.examName,
    total: Number(req.body.totalMarks),
    duration: Number(req.body.duration),
    questions: Object.keys(answers).length
  };

  res.json({success:true, exam:currentExam});
});

app.get("/exam", (req,res)=>{
  if(!currentExam) return res.json(null);
  res.json(currentExam);
});

app.post("/submit", (req,res)=>{
  const {studentId,responses} = req.body;
  if(!validStudents.includes(studentId)){
    return res.status(403).json({error:"Invalid Student ID"});
  }

  let score = 0;
  let review = [];
  for(let q in answers){
    const correct = answers[q];
    const given = responses[q] || "Not Answered";
    if(given===correct) score++;
    review.push({question:q, given, correct, status: given===correct?"correct":"wrong"});
  }

  results.push({
    studentId,
    exam:currentExam.name,
    score,
    total:currentExam.total,
    time:new Date().toLocaleString()
  });

  res.json({score,total:currentExam.total,review});
});

app.get("/history/:id",(req,res)=>{
  res.json(results.filter(r=>r.studentId===req.params.id));
});

app.listen(3000,()=>console.log("Backend running on port 3000"));
