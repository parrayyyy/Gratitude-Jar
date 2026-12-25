"""All settings in one place. Edit here, nowhere else."""
import os

# MySQL (XAMPP defaults: user "root", empty password, port 3306)
DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "gratitude_jar")

JAR_YEAR = 2027          # must match the year painted on background.jpg
MAX_LENGTH = 280         # characters per note

# True  = test mode: you may pick ANY date in JAR_YEAR (to try the jar before 2027).
# False = real mode: only dates from 1 Jan JAR_YEAR up to today.
DEMO_MODE = os.getenv("DEMO_MODE", "1") == "1"
