// Catch any startup errors
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED REJECTION:', reason);
});

console.log('Starting EQ-T server...');
console.log('Environment check:');
console.log('- MYSQL_URL:', process.env.MYSQL_URL ? 'SET' : 'NOT SET');
console.log('- SESSION_SECRET:', process.env.SESSION_SECRET ? 'SET' : 'NOT SET');
console.log('- NODE_ENV:', process.env.NODE_ENV);
console.log('- PORT:', process.env.PORT);

try {
  require('./dist/index.js');
} catch (err) {
  console.error('FAILED TO START:', err);
  process.exit(1);
}
