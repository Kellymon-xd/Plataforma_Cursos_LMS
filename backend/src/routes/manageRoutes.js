const express=require('express');
const router=express.Router();
const {requireAuth,roles}=require('../middlewares/auth');
const rateLimit=require('express-rate-limit');
const onlyStaff=roles('docente','admin');
const ctrl=require('../controllers/manageController');

router.get('/manage/courses', requireAuth, onlyStaff, ctrl.list);
router.post('/manage/courses', requireAuth, onlyStaff, ctrl.create);
router.post('/manage/courses/:id/lessons', requireAuth, onlyStaff, ctrl.createLesson);
router.get('/manage/courses/:id/lessons', requireAuth, onlyStaff, ctrl.listLessons);
router.put('/manage/courses/:id/lessons/:lessonId', requireAuth, onlyStaff, ctrl.updateLesson);
router.get('/manage/courses/:id/students', requireAuth, onlyStaff, ctrl.students);
router.post('/manage/courses/:id/grades', requireAuth, onlyStaff, ctrl.saveGrade);
module.exports=router;
