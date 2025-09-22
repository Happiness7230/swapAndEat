const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const indexRouter = require('./routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
	app.use(morgan('dev'));
}

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api', indexRouter);

app.get('/health', (req, res) => {
	res.json({ status: 'ok' });
});

module.exports = app;
