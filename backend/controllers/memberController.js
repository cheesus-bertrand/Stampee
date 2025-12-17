const Member = require('../models/Member');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const saltRounds = 10;

async function register(req, res) {
    const { firstName, lastName, email, password } = req.body;

    if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({ error: 'missing required fields' });
    }

    try {
        const existingMember = await Member.findByEmail(email);
        if (existingMember) {
            return res.status(409).json({ error: 'member already exists with this email' });
        }

        const passwordHash = await bcrypt.hash(password, saltRounds);

        const newMember = await Member.create({
            first_name: firstName,
            last_name: lastName,
            email: email,
            password_hash: passwordHash,
            creation_date: new Date()
        });

        if (!newMember || !newMember.member_id) {
            console.error("Registration failed, member object not returned.");
            return res.status(500).json({ error: 'Failed to retrieve created member details.' });
        }
        
        res.status(201).json({ 
            message: 'member registered successfully',
            member: newMember
        });

    } catch (error) {
        console.error('registration error:', error);
        res.status(500).json({ error: 'internal server error during registration' });
    }
}

async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'missing email or password' });
    }

    try {
        const member = await Member.findByEmail(email);
        if (!member) {
            return res.status(401).json({ error: 'invalid credentials' });
        }

        const match = await bcrypt.compare(password, member.password_hash);
        
        if (match) {
            const token = jwt.sign(
                { memberId: member.member_id, email: member.email },
                process.env.SECRET_KEY,
                { expiresIn: '1d' }
            );

            res.status(200).json({ 
                message: 'login successful',
                token: token,
                member_id: member.member_id 
            });
        } else {
            res.status(401).json({ error: 'invalid credentials' });
        }

    } catch (error) {
        console.error('login error:', error);
        res.status(500).json({ error: 'internal server error during login' });
    }
}

module.exports = {
    register,
    login
};