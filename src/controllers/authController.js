const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../models/db');

function signToken(user) {
	return jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, {
		expiresIn: process.env.JWT_EXPIRES_IN || '7d',
	});
}

exports.register = async (req, res) => {
	try {
		const { email, password, name, community } = req.body;
		if (!email || !password || !name || !community) {
			return res.status(400).json({ message: 'Missing required fields' });
		}
		const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
		if (existing.length > 0) {
			return res.status(409).json({ message: 'Email already registered' });
		}
		const passwordHash = await bcrypt.hash(password, 10);
		const [result] = await pool.query(
			'INSERT INTO users (email, password_hash, name, community) VALUES (?, ?, ?, ?)',
			[email, passwordHash, name, community]
		);
		const user = { id: result.insertId, email, name, community };
		const token = signToken(user);
		return res.status(201).json({ user, token });
	} catch (err) {
		console.error(err);
		return res.status(500).json({ message: 'Server error' });
	}
};

exports.login = async (req, res) => {
	try {
		const { email, password } = req.body;
		if (!email || !password) {
			return res.status(400).json({ message: 'Email and password required' });
		}
		const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
		if (rows.length === 0) {
			return res.status(401).json({ message: 'Invalid credentials' });
		}
		const userRow = rows[0];
		const valid = await bcrypt.compare(password, userRow.password_hash);
		if (!valid) {
			return res.status(401).json({ message: 'Invalid credentials' });
		}
		const user = { id: userRow.id, email: userRow.email, name: userRow.name, community: userRow.community };
		const token = signToken(user);
		return res.json({ user, token });
	} catch (err) {
		console.error(err);
		return res.status(500).json({ message: 'Server error' });
	}
};
