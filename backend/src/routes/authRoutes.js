const express=require('express');
const router=express.Router();
const {requireAuth,roles}=require('../middlewares/auth');
const rateLimit=require('express-rate-limit');
const onlyStaff=roles('docente','admin');
const ctrl=require('../controllers/authController');
const loginLimit=rateLimit({windowMs:15*60*1000,limit:18,standardHeaders:'draft-7',legacyHeaders:false});

router.post('/auth/login', loginLimit, ctrl.login);
router.post('/auth/logout', ctrl.logout);
router.get('/auth/me', requireAuth, ctrl.me);
module.exports=router;
