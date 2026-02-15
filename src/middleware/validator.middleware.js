import { validationResult } from "express-validator";
import { ApiError } from "../utils/api-errors.js";

export const validate=(req,res,next)=>{
    const errors=validationResult(req);
    if(errors.isEmpty()){
        return next();
    }
    const extractedErorr=[];

    errors.array().map((err)=>{
        extractedErorr.push({
            [err.path]:err.msg
        })
    })

    throw new ApiError(401,"Recieved Data is not valid",extractedErorr);
}