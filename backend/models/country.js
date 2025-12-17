const Crud = require('./crud');

class Country extends Crud {
    constructor() {
        super('Country');
    }
}

module.exports = new Country();