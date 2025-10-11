import jasonwebtoken from 'jsonwebtoken';

export const generateToken = (userId,res) => {
    const token=jasonwebtoken.sign({id:userId},process.env.JWT_SECRET,{
        expiresIn:'7d'
    });

    res.cookie('jwt',token,{
        httpOnly:true,
        secure:process.env.NODE_ENV!=='development',
        sameSite:'strict',
        maxAge:7*24*60*60*1000
    });

    return token;
}