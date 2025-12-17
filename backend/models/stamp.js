const Crud = require('./crud');

class Stamp extends Crud {
	constructor() {
		super('Stamp');
	}

	async findAvailableByMemberId(memberId) {
		const sql = `
			SELECT
				s.stamp_id,
				s.name,
				s.creation_year,
				c.country_name,
				sc.condition_grade
			FROM
				Stamp s
			JOIN
				Country c ON s.country_id = c.country_id
			JOIN
				StampCondition sc ON s.condition_id = sc.condition_id
			LEFT JOIN
				Auction a ON s.stamp_id = a.stamp_id
			WHERE
				s.member_id = ?
				AND a.stamp_id IS NULL;
		`;
		
		const [rows] = await Crud.query(sql, [memberId]);
		return rows;
	}
}

module.exports = new Stamp();