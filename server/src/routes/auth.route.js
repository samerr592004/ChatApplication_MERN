import express from 'express';
import { login, signup, logout ,updateProfilePic ,checkAuth} from '../controllers/auth.controller.js';
import { protectedRoute } from '../middlewares/auth.middleware.js';
const router = express.Router();

router.get('/test', (req, res) => {
    console.log('✅ Auth test route accessed');
    res.json({ message: 'Auth routes are working!' });
});

router.post('/login', login);

router.post('/signup', signup);

router.post('/logout', logout);

router.put('/update-profile-pic', protectedRoute, updateProfilePic);

router.get('/check',protectedRoute,checkAuth)



export default router;