const main = require('../dist/main.js');
const handler = main.default || main;
module.exports = handler;
