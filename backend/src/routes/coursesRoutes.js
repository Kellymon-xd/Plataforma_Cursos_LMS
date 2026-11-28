const express=require('express');
const router=express.Router();
const {requireAuth,roles}=require('../middlewares/auth');
const rateLimit=require('express-rate-limit');
const onlyStaff=roles('docente','admin');
const ctrl=require('../controllers/coursesController');

router.get('/courses', requireAuth, ctrl.list);
router.get('/courses/:id', requireAuth, ctrl.detail);
router.post('/courses/:id/enroll', requireAuth, roles('estudiante'), ctrl.enroll);
router.post('/lessons/:id/complete', requireAuth, roles('estudiante'), ctrl.completeLesson);
router.get('/me/grades', requireAuth, roles('estudiante'), ctrl.grades);
module.exports=router;
