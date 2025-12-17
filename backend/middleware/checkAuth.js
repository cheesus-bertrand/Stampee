const jwt = require('jsonwebtoken');

function checkAuth(req, res, next) {
	const authHeader = req.headers.authorization;

	if (!authHeader) {
		return res.status(401).json({ message: 'access denied. token missing.' });
	}

	const token = authHeader.split(' ')[1];

	if (!token) {
		return res.status(401).json({ message: 'access denied. invalid token format.' });
	}

	try {
		const decoded = jwt.verify(token, process.env.SECRET_KEY);
		req.memberId = decoded.memberId;
		next();
	} 
    catch (error) {
		return res.status(401).json({ message: 'invalid token or token expired.' });
	}
}

module.exports = checkAuth;