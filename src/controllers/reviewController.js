const { pool } = require('../models/db');

exports.createReview = async (req, res) => {
	try {
		const { swap_id, rating, comment } = req.body;
		if (!swap_id || !rating) return res.status(400).json({ message: 'swap_id and rating required' });
		if (rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5' });
		const [swaps] = await pool.query(
			`SELECT s.*, o.user_id AS offer_owner_id FROM swaps s JOIN offers o ON o.id = s.offer_id WHERE s.id = ?`,
			[swap_id]
		);
		if (swaps.length === 0) return res.status(404).json({ message: 'Swap not found' });
		const swap = swaps[0];
		if (swap.status !== 'accepted' && swap.status !== 'completed') {
			return res.status(400).json({ message: 'Swap not accepted/completed' });
		}
		// reviewer can be requester or offer owner; reviewed is the other party
		let reviewedUserId;
		if (req.user.id === swap.requester_id) reviewedUserId = swap.offer_owner_id; else if (req.user.id === swap.offer_owner_id) reviewedUserId = swap.requester_id; else return res.status(403).json({ message: 'Not part of this swap' });
		const [result] = await pool.query(
			'INSERT INTO reviews (reviewer_id, reviewed_user_id, swap_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
			[req.user.id, reviewedUserId, swap_id, Number(rating), comment || null]
		);
		const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ?', [result.insertId]);
		res.status(201).json(rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.getReviewsForUser = async (req, res) => {
	try {
		const userId = req.params.userId;
		const [rows] = await pool.query(
			`SELECT r.*, u.name AS reviewer_name FROM reviews r JOIN users u ON u.id = r.reviewer_id WHERE r.reviewed_user_id = ? ORDER BY r.created_at DESC`,
			[userId]
		);
		res.json(rows);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};
