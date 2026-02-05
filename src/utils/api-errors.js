class ApiError extends Error{
    constructor(statusCode,message="Something Went Wrong",error=[],stack=""){
        super(message);
        this.statusCode=statusCode;
        this.message=message;
        this.data=null;
        this.success=false;
        this.error=errors;

        if(stack){
            this.stack=stack;
        }else{
            Error.stackTraceLimit(this,this.constructor)
        }
    }
}

export {ApiError}