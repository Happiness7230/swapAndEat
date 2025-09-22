const { pool } = require('../models/db');

async function ensureParticipant(userId, swapId) {
	const [rows] = await pool.query(
		`SELECT s.*, o.user_id AS offer_owner_id FROM swaps s JOIN offers o ON o.id = s.offer_id WHERE s.id = ?`,
		[swapId]
	);
	if (rows.length === 0) return null;
	const swap = rows[0];
	if (userId !== swap.requester_id && userId !== swap.offer_owner_id) return null;
	return swap;
}

exports.listMessages = async (req, res) => {
	try {
		const swapId = req.params.id;
		const swap = await ensureParticipant(req.user.id, swapId);
		if (!swap) return res.status(403).json({ message: 'Not allowed' });
		const [rows] = await pool.query(
			`SELECT m.*, u.name AS sender_name FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.swap_id = ? ORDER BY m.created_at ASC`,
			[swapId]
		);
		res.json(rows);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.postMessage = async (req, res) => {
	try {
		const swapId = req.params.id;
		const { content } = req.body;
		if (!content) return res.status(400).json({ message: 'content required' });
		const swap = await ensureParticipant(req.user.id, swapId);
		if (!swap) return res.status(403).json({ message: 'Not allowed' });
		const [result] = await pool.query(
			'INSERT INTO messages (swap_id, sender_id, content) VALUES (?, ?, ?)',
			[swapId, req.user.id, content]
		);
		const [rows] = await pool.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
		res.status(201).json(rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};
