import mongoose,{Schema} from "mongoose";
import bcrypt from "bcrypt";
const userSchema=new Schema(
    {
        avatar:{
            type:{
            url:String,
            localPath:String
            },
            default:{
                url:``,
                localPath:""
            }
        },
        Username:{
            type:String,
            required:true,
            index:true,
            unique:true,
            trim:true,
            lowercase:true
        },
        email:{
            type:String,
            required:true,
            lowercase:true,
            trim:true,
            unique:true
        },
        fullName:{
            type:String,
            trim:true
        },
        password:{
            type:String,
            required:[true,"Password is required."]
        },
        isEmailverified:{
            type:Boolean,
            default:false
        },
        refreshToken:{
            type:String
        },
        forgotPasswordToken:{
            type:String,
        },
        forgotPasswordExpiry:{
            type:Date
        },
        emailverificationToken:{
            type:String
        },
        emailVerificationExpiry:{
            type:Date
        }
    },{
        timestamps:true
    }
);
userSchema.pre("save",async function(next){
    if(!this.isModified("password")) return next();
    this.password=await bcrypt.hash(this.password,10);
    next()
})

userSchema.methods.isPasswordCorrect=async function(password) {
    return await bcrypt.compare(password,this.password);
}

export const user=mongoose.model("User",userSchema);