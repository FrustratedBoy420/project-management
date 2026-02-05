const asyncHandler=(reuquestHandler)=>{
    return (req,res,next)=> {
        Promise
        .resolve(reuquestHandler(req,res,next)).catch((err)=>next(err))
    }
}

export {asyncHandler};