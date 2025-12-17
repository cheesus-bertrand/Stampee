const pool = require('../config/db.config');

async function query(sql, params) {
	try {
		const results = await pool.execute(sql, params);
		return results; 
	} catch (error) {
		console.error('query execution error', error);
		throw error;
	}
}

module.exports = {
	query
};