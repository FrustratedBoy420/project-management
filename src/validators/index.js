import { body } from "express-validator";

const userRegisterValidator=()=>{
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is Required")
            .isEmail()
            .withMessage("E-mail is Invalid"),
        body("username")
            .trim()
            .notEmpty()
            .withMessage("Username is Required")
            .toLowerCase()
            .withMessage("Username Must be in Lower case")
            .isLength({min:5})
            .withMessage("username Must be That Long"),
        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is Required")
            .isLength({min:8})
    
    ]
}

const userLoginValidator=()=>{
    return [
        body("email").optional().isEmail().withMessage("Email is Invalid"),
        body("password").notEmpty().withMessage("Password Is Required")
    ]
}

const userChangeCurrentPasswordValidator = () => {
  return [
    body("oldPassword").notEmpty().withMessage("Old password is required"),
    body("newPassword").notEmpty().withMessage("New password is required"),
  ];
};

const userForgotPasswordValidator = () => {
  return [
    body("email")
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Email is invalid"),
  ];
};

const userResetForgotPasswordValidator = () => {
  return [body("newPassword").notEmpty().withMessage("Password is required")];
};
export {
    userRegisterValidator,
    userLoginValidator,
    userChangeCurrentPasswordValidator,
    userResetForgotPasswordValidator,
    userForgotPasswordValidator
}