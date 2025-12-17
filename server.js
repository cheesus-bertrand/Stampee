const express = require('express');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3010;


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));


const apiRoutes = require('./backend/routes/api');
app.use('/api', apiRoutes);


app.get(/.*/, (req, res) => { 
    if (req.path.includes('.')) {
        res.status(404).send('404 File Not Found');
        return;
    }
    
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// start server
app.listen(PORT, () => {
    console.log(`server online`);
    console.log(`http://localhost:${PORT}`);
});