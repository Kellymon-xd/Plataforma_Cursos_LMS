const express=require('express');
const router=express.Router();
const {requireAuth,roles}=require('../middlewares/auth');
const rateLimit=require('express-rate-limit');
const onlyStaff=roles('docente','admin');
const ctrl=require('../controllers/healthController');

router.get('/health', ctrl.health);
module.exports=router;
