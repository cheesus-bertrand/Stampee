const db = require('./db');

class Crud {
	constructor(tableName) {
		this.tableName = tableName;
	}

	static async query(sql, params) {
		return db.query(sql, params); 
	}

	async create(data) {
		const keys = Object.keys(data).join(', ');
		const values = Object.values(data);
		const placeholders = new Array(values.length).fill('?').join(', ');
		
		const sql = `INSERT INTO ${this.tableName} (${keys}) VALUES (${placeholders})`;
		const [result] = await db.query(sql, values);
		
		return result.insertId; 
	}

	async readAll() {
		const sql = `SELECT * FROM ${this.tableName}`;
		const [rows, fields] = await db.query(sql); 	
		return Array.isArray(rows) ? rows : [];
	}

	async readById(id) {
		const sql = `SELECT * FROM ${this.tableName} WHERE ${this.tableName}_id = ?`;
		const [rows] = await db.query(sql, [id]); 
		
		return rows[0] || null;
	}

	async update(id, data) {
		const setClauses = Object.keys(data).map(key => `${key} = ?`).join(', ');
		const values = Object.values(data);
		
		values.push(id);
		
		const sql = `UPDATE ${this.tableName} SET ${setClauses} WHERE ${this.tableName}_id = ?`;
		const [result] = await db.query(sql, values);
		
		return result.changedRows;
	}

	async delete(id) {
		const sql = `DELETE FROM ${this.tableName} WHERE ${this.tableName}_id = ?`;
		const [result] = await db.query(sql, [id]);
		
		return result.affectedRows;
	}
}

module.exports = Crud;