const auctionModel = require('../models/auction');
const stampModel = require('../models/stamp');
const Crud = require('../models/crud');
const countryModel = require('../models/country'); 
const stampConditionModel = require('../models/stampCondition'); 

const path = require('path');

async function getAuctionFormData(req, res) {
    try {
        let countries = await countryModel.readAll();
        let conditions = await stampConditionModel.readAll();

        countries = Array.isArray(countries) ? countries : [];
        conditions = Array.isArray(conditions) ? conditions : [];
        
        res.status(200).json({
            countries: countries,
            conditions: conditions
        });
    } catch (error) {
        console.error('get auction form data error:', error);
        res.status(500).json({ error: 'internal server error while fetching form data' });
    }
}

async function createAuction(req, res) {
    const memberId = req.memberId; 
    
    const uploadedFiles = req.files; 
    
    const { 
        name, creation_year, country_id, condition_id, 
        colors, print_run, dimensions, is_certified, 
        floor_price, end_date
    } = req.body;

    if (!name || !country_id || !condition_id || !floor_price || !end_date) {
        return res.status(400).json({ error: 'missing required stamp or auction fields.' });
    }
    
    const certifiedStatus = is_certified === 'true' || is_certified === true ? 1 : 0;
    const price = parseFloat(floor_price);

    try {
        const stampData = {
            member_id: memberId,
            country_id: country_id,
            condition_id: condition_id,
            name: name,
            creation_year: creation_year || null,
            colors: colors || null,
            print_run: print_run || null,
            dimensions: dimensions || null,
            is_certified: certifiedStatus
        };
        const stampInsertResult = await stampModel.create(stampData);
        const stampId = stampInsertResult; 
        
        if (uploadedFiles && uploadedFiles.length > 0) {
            const imageInsertPromises = uploadedFiles.map((file, index) => {
                const imageSql = `
                    INSERT INTO Image (stamp_id, image_url, is_main)
                    VALUES (?, ?, ?);
                `;
                const image_url = `/uploads/${file.filename}`;
                
                const is_main = index === 0 ? 1 : 0; 

                return Crud.query(imageSql, [stampId, image_url, is_main]);
            });
            await Promise.all(imageInsertPromises);
        }

        const auctionData = {
            stamp_id: stampId,
            start_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
            end_date: new Date(end_date).toISOString().slice(0, 19).replace('T', ' '),
            floor_price: price,
            current_bid: price,
        };
        const auctionInsertResult = await auctionModel.create(auctionData);
        const auctionId = auctionInsertResult;
        
        res.status(201).json({ 
            message: 'auction created successfully', 
            auctionId: auctionId 
        });

    } catch (error) {
        console.error('create auction error:', error);
        // todo: delete images on fail
        res.status(500).json({ error: 'internal server error during auction creation' });
    }
}

async function getAuctionDetails(req, res) {
    const auctionId = req.params.id;

    if (!auctionId) { return res.status(400).json({ error: 'missing auction id' }); }

    try {
        const auctionDetails = await auctionModel.readAuctionDetails(auctionId);

        if (!auctionDetails) { return res.status(404).json({ error: 'auction not found' }); }
        
        const images = await auctionModel.getStampImages(auctionDetails.stamp_id);
        
        const responseData = {
            ...auctionDetails,
            images: images
        };

        res.status(200).json(responseData);

    } catch (error) {
        console.error('get auction details error:', error);
        res.status(500).json({ error: 'internal server error while fetching auction details' });
    }
}

async function getAuctionBidHistory(req, res) {
    const auctionId = req.params.id;

    if (!auctionId) {
        return res.status(400).json({ error: 'missing auction id' });
    }

    try {
        const bidHistory = await auctionModel.getBidHistory(auctionId);

        if (bidHistory === null) {
            return res.status(404).json({ error: 'auction not found' });
        }
        
        res.status(200).json(bidHistory);

    } catch (error) {
        console.error('get auction bid history error:', error);
        res.status(500).json({ error: 'internal server error while fetching bid history' });
    }
}


async function placeBid(req, res) {
    const bidderId = req.memberId;
    const { auction_id, amount } = req.body; 
    const auctionId = auction_id;
    const bidValue = parseFloat(amount);

    if (!auctionId || !bidValue || isNaN(bidValue) || bidValue <= 0) {
        return res.status(400).json({ error: 'invalid auction or bid amount' });
    }
    if (!bidderId) {
        return res.status(401).json({ error: 'authentication required' });
    }

    try {
        const auction = await auctionModel.readAuctionDetails(auctionId);   
        if (!auction) { return res.status(404).json({ error: 'auction not found' }); }
        
        const currentPrice = auction.current_bid !== null ? parseFloat(auction.current_bid) : parseFloat(auction.floor_price);
        const sellerId = auction.seller_id;
        const endDate = new Date(auction.end_date);
        
        // seller check (disabled for testing)
        // if (bidderId === sellerId) {
        //  return res.status(400).json({ error: 'You cannot bid on your own auction.' });
        // }

        if (new Date() > endDate) {
            return res.status(400).json({ error: 'auction has ended' });
        }
        
        // minimum one dollar increment
        const minNextBidValue = Math.ceil(currentPrice) + 1;

        if (bidValue < minNextBidValue) {
            return res.status(400).json({ error: `bid must be at least ${minNextBidValue} to cover the minimum increment.` });
        }
        
        const updateSql = `
            UPDATE Auction 
            SET current_bid = ?, highest_bidder_id = ? 
            WHERE auction_id = ? AND current_bid = ?
        `;

        const updateParams = [bidValue, bidderId, auctionId, auction.current_bid];
        const [updateResult] = await Crud.query(updateSql, updateParams);
        
        // race condition check
        if (updateResult.affectedRows === 0) {
            const latestAuction = await auctionModel.readById(auctionId);
            return res.status(409).json({ 
                error: 'bid conflict', 
                message: `current price is now ${formatCurrency(latestAuction.current_bid)}. please bid higher.`,
                latest_bid: latestAuction.current_bid
            });
        }

        const insertSql = `
            INSERT INTO Bid (auction_id, member_id, amount, bid_date)
            VALUES (?, ?, ?, NOW())
        `;
        const insertParams = [auctionId, bidderId, bidValue];
        await Crud.query(insertSql, insertParams);
        
        res.status(200).json({ message: 'bid placed successfully', new_bid: bidValue });

    } catch (error) {
        console.error('place bid error:', error);
        res.status(500).json({ error: 'internal server error during bid placement' });
    }
}

async function getAuctionList(req, res) {
    try {
        const filters = req.query; 
        const auctions = await auctionModel.getActives(filters);
        res.status(200).json(auctions);
    } catch (error) {
        console.error('get auction list error:', error);
        res.status(500).json({ error: 'internal server error while fetching auction list' });
    }
}


module.exports = {
    getAuctionDetails,
    getAuctionBidHistory,
    placeBid,
    getAuctionList,
    createAuction,
    getAuctionFormData
};