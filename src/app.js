const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const multer = require('multer');

dotenv.config();

const indexRouter = require('./routes');

const app = express();

// Multer setup for file uploads
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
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
app.locals.upload = multer({ storage });

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
	app.use(morgan('dev'));
}

app.use(express.static(path.join(__dirname, '..', 'public')));
// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));

app.use('/api', indexRouter);

app.get('/health', (req, res) => {
	res.json({ status: 'ok' });
});

module.exports = app;
