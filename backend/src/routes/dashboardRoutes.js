const express=require('express');
const router=express.Router();
const {requireAuth,roles}=require('../middlewares/auth');
const rateLimit=require('express-rate-limit');
const onlyStaff=roles('docente','admin');
const ctrl=require('../controllers/dashboardController');

router.get('/dashboard', requireAuth, ctrl.dashboard);
module.exports=router;
