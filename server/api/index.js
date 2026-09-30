let main;
try {
  main = require('../dist/src/main.js');
} catch (e) {
  main = require('../dist/main.js');
}
const handler = main.default || main;

module.exports = async (req, res) => {
  try {
    return await handler(req, res);
  } catch (error) {
    console.error('VERCEL_FUNCTION_ERROR:', error);
    if (!res.headersSent) {
      res.status(500).json({
        statusCode: 500,
        error: 'Internal Server Error',
        message: error.message || String(error),
      });
    }
  }
};
