const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const offerController = require('../controllers/offerController');
const swapController = require('../controllers/swapController');
const reviewController = require('../controllers/reviewController');
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');

// Auth
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// Offers
router.get('/offers', offerController.listOffers);
const multer = require('multer');
const path = require('path');
const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads');
const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, uploadDir);
	},
	filename: function (req, file, cb) {
		const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
		const ext = path.extname(file.originalname);
		cb(null, file.fieldname + '-' + uniqueSuffix + ext);
	}
});
const upload = multer({ storage });
router.post('/offers', auth, upload.single('image'), offerController.createOffer);
router.get('/offers/:id', offerController.getOfferById);
router.put('/offers/:id', auth, offerController.updateOffer);
router.delete('/offers/:id', auth, offerController.deleteOffer);

// Swaps
router.post('/swaps', auth, swapController.requestSwap);
router.post('/swaps/:id/accept', auth, swapController.acceptSwap);
router.post('/swaps/:id/reject', auth, swapController.rejectSwap);
router.get('/swaps/mine', auth, swapController.listMySwaps);

// Reviews
router.post('/reviews', auth, reviewController.createReview);
router.get('/reviews/user/:userId', reviewController.getReviewsForUser);

// Messages (private channels)
router.get('/swaps/:id/messages', auth, messageController.listMessages);
router.post('/swaps/:id/messages', auth, messageController.postMessage);

module.exports = router;
