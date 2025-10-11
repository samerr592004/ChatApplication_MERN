import User from '../models/user.model.js';
import bcrypt from 'bcryptjs';
import { generateToken } from '../lib/utils.js';
import validator from 'validator';
import cloudinary from '../lib/cloudinary.js';


export const signup = async (req, res) => {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }
    try {
        const user = await User.findOne({ email });

        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

       if (!validator.isEmail(email)) {
            return res.status(400).json({ 
                message: 'Please provide a valid email address' 
            });
        }
      
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }
        const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({ message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            fullName,
            email,
            password: hashedPassword,
        });

        if (newUser) {
            generateToken(newUser._id, res);
            await newUser.save();
            return res.status(201).json({
                _id: newUser._id,
                fullName: newUser.fullName,
                email: newUser.email,
                profilePic: newUser.profilePic
            });
        } else {
            return res.status(400).json({ message: 'Invalid user data' });
        }

    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
};



export const login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        generateToken(user._id, res);
        res.status(200).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            profilePic: user.profilePic
        });
    } catch (error) {
        return res.status(500).json({ message: 'Internal server error' });
    }
};



export const logout = (req, res) => {
   try {
    res.cookie('jwt',"",{maxAge:0});
    return res.status(200).json({ message: 'Logged out successfully' });
   } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
   }
};

export const updateProfilePic = async (req, res) => {
  try{
    const {profilePic} = req.body;
    const userId = req.user._id;
    if(!profilePic){
        return res.status(400).json({message:"Profile picture is required"});
    }
    await cloudinary.uploader.upload(profilePic)
    .then(async(result)=>{
        const updatedUser = await User.findByIdAndUpdate(userId, {profilePic:result.secure_url}, {new:true}).select('-password');
        if(!updatedUser){
            return res.status(404).json({message:"User not found"});
        }
        return res.status(200).json(updatedUser);
    })
    .catch((error)=>{
        return res.status(500).json({message:"Error uploading image"});
    });
  }catch(error){
    return res.status(500).json({ message: 'Internal server error' });
  }
};


export const checkAuth = async(req,res)=>{
    try{
        res.status(200).json(req.user);
    }catch(error){
        res.status(500).json({ message: 'Internal server error' }); 
    }
}