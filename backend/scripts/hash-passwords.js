// Prints a bcrypt hash of "password123" (for manually seeding Lab accounts).
// Usage: node scripts/hash-passwords.js
const bcrypt = require('bcryptjs');

bcrypt.hash('password123', 10).then((hash) => console.log(hash));
