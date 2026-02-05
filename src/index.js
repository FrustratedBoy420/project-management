import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./db/index.js";
dotenv.config({
    path:"./.env",
})

const port =process.env.PORT;

connectDB()
    .then(()=>{
        app.listen(port,()=>{
    console.log(`What we are Listening http://localhost:${port}`)
})
    })
    .catch((err)=>{
        console.error("❌ Error In Connectivity",err);
        process.exit(1)
    })

let myname=process.env.name;

