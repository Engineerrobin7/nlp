# MySQL Setup for Neurons Backend

Since MySQL is not installed locally, you have several options:

## Option 1: Install MySQL Locally (Windows)

1. **Download MySQL Installer** from https://dev.mysql.com/downloads/installer/
2. **Run installer** and select "MySQL Server" and "MySQL Workbench" (optional)
3. **Set root password** during installation (recommended for production)
4. **Start MySQL service** - it should start automatically

## Option 2: Use Docker (Recommended for Development)

```bash
# Pull and run MySQL container
docker run -d \
  --name neurons-mysql \
  -e MYSQL_ROOT_PASSWORD=neurons123 \
  -e MYSQL_DATABASE=neurons \
  -p 3306:3306 \
  mysql:8.0

# Verify it's running
docker ps

# Check logs
docker logs neurons-mysql
```

Then update your `.env`:
```
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=neurons123
MYSQL_DATABASE=neurons
```

## Option 3: Use Cloud MySQL (Free Tier)

**PlanetScale** (Free tier - 5GB):
1. Sign up at https://planetscale.com
2. Create a database named "neurons"
3. Get connection details from "Connect" button
4. Update `.env` with provided credentials

**Railway** (Free tier - 500MB):
1. Sign up at https://railway.app
2. Create a new project → Add MySQL
3. Get connection string
4. Update `.env`

## Option 4: Quick SQLite Fallback (Development Only)

If you want to test without MySQL, we can add SQLite support as a fallback.

---

## After Setup

Once MySQL is running:

1. **Update `.env`** with your MySQL credentials
2. **Restart backend**:
   ```powershell
   $env:PORT=5002; & "C:\Program Files\nodejs\node.exe" C:\Users\ROBIN\OneDrive\Desktop\nlp\backend\server.js
   ```
3. **Test endpoints**:
   ```powershell
   Invoke-WebRequest -Uri "http://localhost:5002/ready" -UseBasicParsing
   ```

## Verify Database Tables

After successful connection, the backend will auto-create these tables:
- `users` - User accounts
- `threats` - Threat analysis history
- `community_reports` - Community threat reports

You can verify with:
```sql
USE neurons;
SHOW TABLES;
SELECT * FROM users;
```