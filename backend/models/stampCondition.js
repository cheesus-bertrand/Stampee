const Crud = require('./crud');

class StampCondition extends Crud {
    constructor() {
        super('StampCondition');
    }
}

module.exports = new StampCondition();