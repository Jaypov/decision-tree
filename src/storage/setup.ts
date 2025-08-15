import { Database, defaultConfig } from './database';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Setup script to initialize the database schema
 * Run this once to create all the necessary tables
 */
export async function setupDatabase(config = defaultConfig): Promise<void> {
  const db = new Database(config);
  
  try {
    // Check connection
    const isConnected = await db.isConnected();
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }
    
    console.log('✅ Connected to database successfully');
    
    // Read and execute schema
    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf8');
    
    // Split schema into individual statements and execute each
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await db.query(statement);
          console.log('✅ Executed:', statement.substring(0, 50) + '...');
        } catch (error) {
          // Ignore "already exists" errors
          if (!error.message.includes('already exists')) {
            console.error('❌ Error executing statement:', error.message);
            throw error;
          }
        }
      }
    }
    
    console.log('✅ Database schema setup completed successfully');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  } finally {
    await db.close();
  }
}

/**
 * Create a database instance with the default configuration
 */
export function createDatabase(config = defaultConfig): Database {
  return new Database(config);
}

/**
 * Example usage and testing
 */
if (require.main === module) {
  // This will run if the file is executed directly
  setupDatabase()
    .then(() => {
      console.log('Setup completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Setup failed:', error);
      process.exit(1);
    });
}
