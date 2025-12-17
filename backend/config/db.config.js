
const mysql = require('mysql2');

const pool = mysql.createPool({
	host: process.env.DB_HOST,
	user: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_DATABASE,
	waitForConnections: true,
	connectionLimit: 10,
	queueLimit: 0
});

module.exports = pool.promise();

async function testConnection() {
	try {
		const	connection	= await module.exports.getConnection();
		console.log('db connected successfully');
		connection.release();
	} catch (error) {
		console.error('db connection error', error.message);
		process.exit(1); 
	}
}

testConnection();