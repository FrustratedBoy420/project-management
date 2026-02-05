import mongoose from "mongoose";

const connectDB=async ()=>{
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("✅ MONGO Connected");
        
    }catch(error){
        console.error("❌ Error In Connectivity",error);
        process.exit(1);   
    }
}

export default connectDB;