const express = require('express');
const router = express.Router();
const memberController = require('../controllers/memberController');
const auctionController = require('../controllers/auctionController'); 
const checkAuth = require('../middleware/checkAuth');
const path = require('path');

const multer = require('multer');
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, '..', '..', 'public', 'uploads');
        cb(null, uploadPath); 
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });


router.post('/register', memberController.register);
router.post('/login', memberController.login);

router.get('/auctions', auctionController.getAuctionList);
router.get('/auctions/:id', auctionController.getAuctionDetails);

router.get('/auctions/:id/bids', auctionController.getAuctionBidHistory);

router.get('/auction-form-data', auctionController.getAuctionFormData); 

router.post(
    '/auctions', 
    checkAuth, 
    upload.array('images', 5), 
    auctionController.createAuction
);

router.post('/bid', checkAuth, auctionController.placeBid);

module.exports = router;