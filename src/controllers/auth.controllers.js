import { User} from "../model/user.models.js"
import { ApiResponse } from "../utils/api-response.js";
import {ApiError} from "../utils/api-errors.js"
import { asyncHandler } from "../utils/async-handler.js";
import {emailVerificationMailgenContent, sendEmail,forgotPasswordMailgenContent } from "../utils/mail.js"
import jwt from "jsonwebtoken"
const generateAccessAndRefreshTokens=async (userID)=>{
    try {
        const user=await User.findById(userID);
        const accessToken=user.generateAccessToken();
        const refreshToken=user.generateRefreshToken();

        user.refreshToken=refreshToken;
        await user.save({validateBeforeSave:false});

        return {accessToken,refreshToken};

    } catch (error) {
        throw new ApiError(501,"Something went wrong !!")
    }
}
const registerUser=asyncHandler(async(req,res)=>{
        const {username,email,password}=req.body;

        const existedUser=await User.findOne({
            $or:[{username},{email}]
        });

        if(existedUser){
            throw new ApiError(409,"User with email or Username already existed");
        }

        const user= await User.create({
            email,
            username,
            password
        })

        const {unHashedToken,hashedToken,tokenExpiry}=user.generateTemporaryToken();

        user.emailVerificationToken=hashedToken;
        user.emailVerificationExpiry=tokenExpiry;

        await user.save({validateBeforeSave: false})

        await sendEmail(
            {
                email : user?.email,
                subject:"please verify your email",
                mailgenContent:emailVerificationMailgenContent(
                    user.username,
                    `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`,
                )
            }
        )
        const createdUser=await User.findById(user._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
        )

        if(!createdUser){
            throw new ApiError(500,"Something Went Wrong!!!!!")
        }

        return res
        .status(201)
        .json(new ApiResponse(201,{user: createdUser},{message:"User created Successfully"}))
    }
)

const login=asyncHandler(async (req,res)=>{
    const {username,email,password}=req.body;

    if(!username || !email){
        throw new ApiError(502,"Username/Email are required")
    }

    const user=await User.findOne({email})

    if(!user){
        throw new ApiError(400,"User Does not exist!")
    }

    const isPasswordValid=await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(400,"Password is Invalid");
    }

    const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(user._id);

    const loggedinUser=await User.findById(user._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
        );
    
    const options={
        httpOnly:true,
        secure :true
    }
    
    return res
            .status(200)
            .cookie("accessToken",accessToken,options)
            .cookie("refreshToken",refreshToken,options)
            .json(
                new ApiResponse(
                    200,
                    {
                        user:loggedinUser,
                            accessToken,
                            refreshToken
                    },
                    "User is Logged In Successfully"
                )
            )
})

const logotUser=asyncHandler(async(req,res)=>{
    await User.findByIdAndDelete(
        req.user._id,
        {
            $set:{
                refreshToken:""
            }
        },
        {
            new:true
        }
    );

    const options={
        httpOnly:true,
        secure:true
    }

    return res
            .status(200)
            .clearCookie("accessToken",options)
            .clearCookie("refreshToken",options)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "Logout Successfully"
                )
            )
})

const getCurrentUser=asyncHandler(async(req,res)=>{
    return res
            .status(200)
            .json(new ApiResponse(200,req.user,"User Data Fetched Successfully"))
})

const verifyEmail=asyncHandler(async (req,res)=>{

    const {verificationToken}=req.params;

    if(!verificationToken){
        throw new ApiError(404,"Email is not verified Yet!")
    }

    const hashedToken=crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex")

    const user=await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{$gt:Date.now()}
    })

    if(!user){
        throw new ApiError(404,"Token is invalid")
    }

    user.isEmailVerified=true;

    user.emailVerificationExpiry=undefined;
    user.emailVerificationToken=undefined;

    await user.save({validateBeforeSave:false});

    return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {
                        isEmailVerified:true
                    },
                    "Email is Verified"
                )
            )
    
})

const resendEmailVerification=asyncHandler(async(req,res)=>{

    const user=await User.findById(req.user?._id);

    if(!user){
        throw new ApiError(404,"User Not Exist");
    }

    if(user.isEmailVerified){
        throw new ApiError(409,"Email is already Verified")
    }
     const {unHashedToken,hashedToken,tokenExpiry}=user.generateTemporaryToken();

        user.emailVerificationToken=hashedToken;
        user.emailVerificationExpiry=tokenExpiry;

        await user.save({validateBeforeSave: false})

        await sendEmail(
            {
                email : user?.email,
                subject:"please verify your email",
                mailgenContent:emailVerificationMailgenContent(
                    user.username,
                    `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`,
                )
            }
        )

    
})

const refreshAccessToken=asyncHandler(async(req,res)=>{
    const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken;

    if(!incomingRefreshToken){
        throw new ApiError(408,"Unauthorized Access")
    }
    
    try {
        const decodedToken=jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
        const user=await User.findById(decodedToken?._id);

        if(!user){
            throw new ApiError(404,"Invalid Refresh Token")
        }

        if(incomingRefreshToken !=user?.refreshToken){
            throw new ApiError(401,"Refresh Token Is Expired")
        }

        const options={
            httpOnly:true,
            secure:true
        }

        const {accessToken,refreshToken:newRefreshToken}=await generateAccessAndRefreshTokens(user._id);

        user.refreshToken=newRefreshToken;
        await user.save()

        return res
                .status(200)
                .cookie("accessToken",accessToken,options)
                .cookie("refreshToken",newRefreshToken,options)
                .json(
                    new ApiResponse(
                        200,
                        {accessToken,refreshToken:newRefreshToken},
                        "Access Token Refreshed"
                    )
                )
    } catch (error) {
        throw new ApiError(404,"Invalid Refresh Token")
    }
})
const forgotPasswordRequest = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(404, "User does not exists", []);
  }

  const { unHashedToken, hashedToken, tokenExpiry } =
    user.generateTemporaryToken();

  user.forgotPasswordToken = hashedToken;
  user.forgotPasswordExpiry = tokenExpiry;

  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Password reset request",
    mailgenContent: forgotPasswordMailgenContent(
      user.username,
      `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unHashedToken}`,
    ),
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {},
        "Password reset mail has been sent on your mail id",
      ),
    );
});
const resetForgotPassword = asyncHandler(async (req, res) => {
  const { resetToken } = req.params;
  const { newPassword } = req.body;

  let hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  const user = await User.findOne({
    forgotPasswordToken: hashedToken,
    forgotPasswordExpiry: { $gt: Date.now() },
  });

  if (!user) {
    throw new ApiError(489, "Token is invalid or expired");
  }

  user.forgotPasswordExpiry = undefined;
  user.forgotPasswordToken = undefined;

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password reset successfully"));
});
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(req.user?._id);

  const isPasswordValid = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordValid) {
    throw new ApiError(400, "Invalid old Password");
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed successfully"));
});

export {
    registerUser,
    login,
    logotUser,
    getCurrentUser,
    verifyEmail,
    refreshAccessToken,
    forgotPasswordRequest,
    resetForgotPassword,
    changeCurrentPassword,
    resendEmailVerification
};