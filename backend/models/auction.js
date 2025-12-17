const Crud = require('./crud');

class Auction extends Crud {
    constructor() {
        super('Auction');
    }

    async readAuctionDetails(auctionId) {
        const sql = `
            SELECT
                a.auction_id,
                a.start_date,
                a.end_date,
                a.floor_price,
                a.is_lord_favorite,
                a.current_bid,
                a.highest_bidder_id,
                
                s.stamp_id,
                s.name AS stamp_name,
                s.creation_year,
                s.colors,
                s.print_run,
                s.dimensions,
                s.is_certified,
                
                country.country_name,
                sc.condition_grade,
                
                seller.member_id AS seller_id,
                seller.first_name AS seller_first_name,
                seller.last_name AS seller_last_name
            FROM
                Auction a
            JOIN
                Stamp s ON a.stamp_id = s.stamp_id
            JOIN
                Country country ON s.country_id = country.country_id
            JOIN
                StampCondition sc ON s.condition_id = sc.condition_id
            JOIN
                Member seller ON s.member_id = seller.member_id
            WHERE
                a.auction_id = ?;
        `;
        
        const [rows] = await Crud.query(sql, [auctionId]);
        return rows[0] || null;
    }
    
    async getStampImages(stampId) {
        const sql = `
            SELECT
                image_url,
                is_main
            FROM
                Image
            WHERE
                stamp_id = ?
            ORDER BY
                is_main DESC;
        `;
        
        const [rows] = await Crud.query(sql, [stampId]);
        return rows;
    }

    async getBidHistory(auctionId) {
        const sql = `
            SELECT
                b.bid_id,
                b.amount,
                b.bid_date,
                m.member_id AS bidder_id,
                m.first_name AS bidder_first_name,
                m.last_name AS bidder_last_name
            FROM
                Bid b
            JOIN
                Member m ON b.member_id = m.member_id
            WHERE
                b.auction_id = ?
            ORDER BY
                b.bid_date DESC;
        `;
        
        const [rows] = await Crud.query(sql, [auctionId]);
        return rows;
    }
    
    async getActives(filters = {}) {
        let sql = `
            SELECT
                a.auction_id,
                a.end_date,
                a.floor_price,
                a.current_bid,
                s.name AS stamp_name,
                s.creation_year,
                c.country_name,
                sc.condition_grade,
                (SELECT image_url FROM Image WHERE stamp_id = s.stamp_id AND is_main = 1 LIMIT 1) AS main_image_url
            FROM
                Auction a
            JOIN
                Stamp s ON a.stamp_id = s.stamp_id
            JOIN
                Country c ON s.country_id = c.country_id
            JOIN
                StampCondition sc ON s.condition_id = sc.condition_id
            WHERE
                a.end_date > NOW()
        `;
        
        const params = [];
        
		if (filters.country_id) {
			sql += " AND s.country_id = ?";
			params.push(filters.country_id);
		}

		if (filters.condition_id) {
			sql += " AND s.condition_id = ?";
			params.push(filters.condition_id);
		}

		if (filters.creation_year) {
			sql += " AND s.creation_year = ?";
			params.push(filters.creation_year);
		}

		if (filters.keyword) {
			sql += " AND s.name LIKE ?";
			params.push(`%${filters.keyword}%`);
		}

		sql += " ORDER BY a.end_date ASC;";
        
        const [rows] = await Crud.query(sql, params);
        return rows;
    }
}

module.exports = new Auction();