const express=require('express');
const rateLimit=require('express-rate-limit');
const {requireAuth,roles}=require('../middlewares/auth');
const ctrl=require('../controllers/adminController');
const router=express.Router();

router.get('/admin/users',requireAuth,roles('admin'),ctrl.users);
router.post('/admin/users',requireAuth,roles('admin'),rateLimit({windowMs:60_000,limit:10,standardHeaders:'draft-7',legacyHeaders:false}),ctrl.createUser);

module.exports=router;
