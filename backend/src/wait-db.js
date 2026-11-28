const { pool } = require('./db');
(async () => {
  for (let attempt = 1; attempt <= 35; attempt++) {
    try {
      await pool.query('SELECT 1');
      console.log('PostgreSQL disponible');
      await pool.end();
      return;
    } catch (error) {
      if (attempt === 35) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
})().catch(error => { console.error('No se pudo conectar a PostgreSQL:', error.message); process.exit(1); });
