require('dotenv').config();
const app = require('./app');

// Local ekata witharai server eka start karanne
if (require.main === module) {
  const connectDB = require('./config/db');
  const PORT = process.env.PORT || 5000;

  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`A/L MCQ Platform Server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('DB connection failed:', err.message);
      process.exit(1);
    });
}

