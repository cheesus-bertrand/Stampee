const Crud = require('./crud');

class Member extends Crud {
	constructor() {
		super('Member');
	}

	async findByEmail(email) {
		const sql = 'SELECT member_id, first_name, email, password_hash FROM Member WHERE email = ?';
		
		const [rows] = await Crud.query(sql, [email]); 
		return rows[0] || null;
	}

	async create(data) {
		const insertId = await super.create(data); 
		
		if (insertId) {
			const sql = `
				SELECT 
					member_id, 
					first_name, 
					last_name, 
					email
				FROM 
					${this.tableName} 
				WHERE 
					member_id = ?
			`;
			
			const [newMemberResult] = await Crud.query(sql, [insertId]);

			return newMemberResult[0] || null;
		}
		return null;
	}
}

module.exports = new Member();