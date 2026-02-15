import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app= express();
// basic configuration
app.use(express.json({limit:"16kb"}));
app.use(express.urlencoded({extended:true,limit:"16kb"}));
app.use(express.static("public"));


//CORS Configuration


app.use(cors({
    origin:process.env.CORS_ORIGIN?.split(",") || "http://localhost:5137",
    Credential:true,
    methods:['GET','POST','PUT','PATCH','OPTION','DELETE'],
    allowedHeaders:["Content-Type","Authorization"]
}))

//Router Health Check

import healthcheckrouter from "./routes/healthCheck.routes.js";

import authRouter from "./routes/auth.routes.js"

app.use(cookieParser())
app.use("/api/v1/healthcheck",healthcheckrouter);
app.use("/api/v1/auth",authRouter)


app.get("/",(req,res)=>{
    res.send("Hello World;");
})
app.get("/instagram",(req,res)=>{
    res.send("Instagram");
})



export default app;
