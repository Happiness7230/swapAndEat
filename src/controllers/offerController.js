const { pool } = require('../models/db');

exports.listOffers = async (req, res) => {
	try {
		const [rows] = await pool.query(
			`SELECT o.*, u.name AS user_name, u.community
			 FROM offers o JOIN users u ON u.id = o.user_id
			 ORDER BY o.created_at DESC`
		);
		res.json(rows);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.getOfferById = async (req, res) => {
	try {
		const [rows] = await pool.query(
			`SELECT o.*, u.name AS user_name, u.community
			 FROM offers o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
			[req.params.id]
		);
		if (rows.length === 0) return res.status(404).json({ message: 'Not found' });
		res.json(rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.createOffer = async (req, res) => {
	try {
		// Support both JSON and multipart/form-data
		const body = req.body || {};
		const title = body.title;
		const description = body.description;
		const portions_available = body.portions_available;
		const location = body.location;
		const ready_date = body.ready_date;
		let image_url = null;
		if (req.file) {
			image_url = '/uploads/' + req.file.filename;
		}
		if (!title || !portions_available || !location || !ready_date) {
			return res.status(400).json({ message: 'Missing required fields' });
		}
		const [result] = await pool.query(
			`INSERT INTO offers (user_id, title, description, portions_available, location, ready_date, image_url)
			 VALUES (?, ?, ?, ?, ?, ?, ?)`,
			[req.user.id, title, description || null, Number(portions_available), location, ready_date, image_url]
		);
		const [rows] = await pool.query('SELECT * FROM offers WHERE id = ?', [result.insertId]);
		res.status(201).json(rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.updateOffer = async (req, res) => {
	try {
		const id = req.params.id;
		const [rows] = await pool.query('SELECT * FROM offers WHERE id = ?', [id]);
		if (rows.length === 0) return res.status(404).json({ message: 'Not found' });
		if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

		const { title, description, portions_available, location, ready_date } = req.body;
		await pool.query(
			`UPDATE offers SET title = ?, description = ?, portions_available = ?, location = ?, ready_date = ? WHERE id = ?`,
			[title || rows[0].title, description ?? rows[0].description, portions_available ?? rows[0].portions_available, location || rows[0].location, ready_date || rows[0].ready_date, id]
		);
		const [updated] = await pool.query('SELECT * FROM offers WHERE id = ?', [id]);
		res.json(updated[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.deleteOffer = async (req, res) => {
	try {
		const id = req.params.id;
		const [rows] = await pool.query('SELECT * FROM offers WHERE id = ?', [id]);
		if (rows.length === 0) return res.status(404).json({ message: 'Not found' });
		if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
		await pool.query('DELETE FROM offers WHERE id = ?', [id]);
		res.json({ success: true });
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};
