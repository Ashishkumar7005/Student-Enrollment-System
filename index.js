const express = require("express");
const mysql = require("mysql2");
const mongoose = require("mongoose");
// const eventEmitter = require("events");
const { EventEmitter } = require("stream");

const app = express();

app.use(express.json());



//MY SQL CONNECTION STRING
const mysqlConnection = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "70056@Sh.ish",
    database: "studentdb"
});

mysqlConnection.connect((err) => {
    if (err) {
        console.log("MySQL Connection Error: ", err);
    } else {
        console.log("MySQL connected Successfully");
    }
});


//MONGODB CONNECTION STRING
mongoose.connect("mongodb://127.0.0.1:27017/enrollmentDB").then(() => {
    console.log("MongoDB Connected Successfully");
}).catch((err) => {
    console.log("MongoDB Connection Error: ", err);
});


//MONGOOSE SCHEMA
const enrollmentSchema = new mongoose.Schema({
    studentEmail: String,
    courseName: String,
    mode: String
});

const Enrollment = mongoose.model("Enrollment", enrollmentSchema);

//EVENT EMITTER
const eventEmitter = new EventEmitter();
eventEmitter.on("registered", (name, courseName) => {
    console.log(`Student ${name} has been enrolled in ${courseName}`);
})


//POST API
app.post("/register", (req, res) => {

    //sql insert
    try {
        const { name, email, courseName, mode } = req.body;


        const sqlQuery = `INSERT INTO students(name,email) VALUES (?,?)`;

        mysqlConnection.query(sqlQuery, [name, email], async (err, result) => {
            if (err) {
                console.log("MySQL Insert Error: ", err);
                return res.status(500).json({
                    status: "error",
                    message: "MySQL insertion failed"
                });
            }
            console.log("Student inserted into MySQL");

            try {
                const enrollemntData = new Enrollment({
                    studentEmail: email,
                    courseName: courseName,
                    mode: mode
                });

                await enrollemntData.save();

                console.log("Enrollment inserted into MongoDB");

                //Emit event
                eventEmitter.emit("registered", name, courseName);

                res.json({
                    status: "success",
                    message: `Student ${name} enrolled for ${courseName}`
                });

            } catch (mongoError) {
                console.log("MongoDB insert Error:", mongoError);
                res.status(500).json({
                    status: "error",
                    message: "MongoDB insertion failed"
                });
            }

        });

    }catch(error){
        console.log("Runtime Error",error);
        res.status(500).json({
            status:"error",
            message:"Server Error"
        });
    }
});


//GET STUDENTS API
app.get("/students",(req,res)=>{
    try{
        mysqlConnection.query("SELECT * FROM students",(err,result)=>{
            if(err){
                console.log("Fetch Students Error:",err)

                return res.status(500).json({
                    status:"error",
                    message:"Unable to fetch students"
                });
            }
            res.json(result);
        });
    }catch(error){
        console.log("Runtime error:",error);

        res.status(500).json({
            status:"error",
            message:"Server Error"
        });
    }
});


//GET ENROLLMENTS API

app.get("/enrollments",async (req,res)=>{
    try{
        const data = await Enrollment.find();
        res.json(data);
    }catch(error){
        console.log("Fetch Enrollment Error:",error);
        res.status(500).json({
            status:"error",
            message:"Unable to fetch Enrollments"
        });
    }
});

app.listen(3000,()=>{
    console.log("Server running on Port 3000");
})