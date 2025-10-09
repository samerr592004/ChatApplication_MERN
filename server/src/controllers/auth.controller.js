import User from '../models/user.model.js';
import bcrypt from 'bcryptjs';


export const signup = async (req, res) => {
     const { fullName, email, password } = req.body;
   try {
    const user = await User.findOne({ email });

    if (user) {
        return res.status(400).json({ message: 'User already exists' });
    }

    if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const newUser = new User({
        fullName,
        email,
        password: hashedPassword,
    });

    await newUser.save();

    res.status(201).json({ message: 'Signup successful' });
   } catch (error) {
       res.status(500).json({ message: 'Internal server error' });
   }
};

export const login = async (req, res) => {

    res.send('Login successful') 
};



export const logout = (req, res) => {
    res.send('Logout successful');
};
