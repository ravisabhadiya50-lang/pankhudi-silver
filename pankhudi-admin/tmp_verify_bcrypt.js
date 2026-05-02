const bcrypt = require('bcryptjs');
const hash = '$2a$12$E3ClUZ8hc9FMEW4pUtC8Qe.urzwi9M37eKm2LdSleP5e871kz5RXu';
console.log('hash length', hash.length);
console.log('compare', bcrypt.compareSync('Admin@123', hash));
