const { pool } = require('../models/db');

exports.requestSwap = async (req, res) => {
	try {
		const { offer_id } = req.body;
		if (!offer_id) return res.status(400).json({ message: 'offer_id required' });
		const [offers] = await pool.query('SELECT * FROM offers WHERE id = ?', [offer_id]);
		if (offers.length === 0) return res.status(404).json({ message: 'Offer not found' });
		if (offers[0].user_id === req.user.id) return res.status(400).json({ message: 'Cannot swap your own offer' });
		if (offers[0].portions_available <= 0) return res.status(400).json({ message: 'No portions available' });
		const [result] = await pool.query(
			'INSERT INTO swaps (requester_id, offer_id) VALUES (?, ?)',
			[req.user.id, offer_id]
		);
		const [rows] = await pool.query('SELECT * FROM swaps WHERE id = ?', [result.insertId]);
		res.status(201).json(rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.acceptSwap = async (req, res) => {
	const conn = await pool.getConnection();
	try {
		await conn.beginTransaction();
		const swapId = req.params.id;
		const [swaps] = await conn.query('SELECT * FROM swaps WHERE id = ? FOR UPDATE', [swapId]);
		if (swaps.length === 0) {
			await conn.rollback();
			return res.status(404).json({ message: 'Swap not found' });
		}
		const swap = swaps[0];
		if (swap.status !== 'pending') {
			await conn.rollback();
			return res.status(400).json({ message: 'Swap not pending' });
		}
		const [offers] = await conn.query('SELECT * FROM offers WHERE id = ? FOR UPDATE', [swap.offer_id]);
		const offer = offers[0];
		if (offer.user_id !== req.user.id) {
			await conn.rollback();
			return res.status(403).json({ message: 'Forbidden' });
		}
		if (offer.portions_available <= 0) {
			await conn.rollback();
			return res.status(400).json({ message: 'No portions available' });
		}
		await conn.query('UPDATE offers SET portions_available = portions_available - 1 WHERE id = ?', [offer.id]);
		await conn.query("UPDATE swaps SET status = 'accepted' WHERE id = ?", [swapId]);
		await conn.commit();
		const [updated] = await pool.query('SELECT * FROM swaps WHERE id = ?', [swapId]);
		res.json(updated[0]);
	} catch (err) {
		await conn.rollback();
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	} finally {
		conn.release();
	}
};

exports.rejectSwap = async (req, res) => {
	try {
		const swapId = req.params.id;
		const [rows] = await pool.query(
			`UPDATE swaps s
			JOIN offers o ON o.id = s.offer_id
			SET s.status = 'rejected'
			WHERE s.id = ? AND o.user_id = ? AND s.status = 'pending'`,
			[swapId, req.user.id]
		);
		if (rows.affectedRows === 0) return res.status(404).json({ message: 'Not found or not allowed' });
		const [updated] = await pool.query('SELECT * FROM swaps WHERE id = ?', [swapId]);
		res.json(updated[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};

exports.listMySwaps = async (req, res) => {
	try {
		const userId = req.user.id;
		const [rows] = await pool.query(
			`SELECT s.*, o.title, o.user_id AS offer_owner_id
			 FROM swaps s JOIN offers o ON o.id = s.offer_id
			 WHERE s.requester_id = ? OR o.user_id = ?
			 ORDER BY s.created_at DESC`,
			[userId, userId]
		);
		res.json(rows);
	} catch (err) {
		console.error(err);
		res.status(500).json({ message: 'Server error' });
	}
};
