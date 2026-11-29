const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Backend server running on http://127.0.0.1:${PORT}`);
      console.log(`Swagger UI available at http://127.0.0.1:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error('Server startup aborted:', error.message);
    process.exit(1);
  }
}

startServer();
