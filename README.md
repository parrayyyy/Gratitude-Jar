# Gratitude Jar 2027

Flask (backend) + HTML/CSS/JS (frontend) + MySQL (database), built on your artwork.

## Run it (Windows, VS Code, XAMPP)
1. XAMPP Control Panel: click **Start** next to **MySQL** (Apache is only needed for phpMyAdmin).
2. VS Code: **File > Open Folder** and pick `gratitude-jar`.
3. In the terminal (Ctrl + `):

        py -m venv .venv
        .venv\Scripts\python -m pip install -r requirements.txt
        .venv\Scripts\python app.py

4. Open http://127.0.0.1:5000

The database and table are created automatically. MySQL password or port different? Edit `config.py`.

## Before 1 January 2027
`DEMO_MODE` in `config.py` is **on**, so you can pick any 2027 date and try the jar now.
Change the line to `DEMO_MODE = False` when you start using it for real.
Test notes stay in the database, so empty it first (phpMyAdmin > SQL):

    TRUNCATE TABLE gratitude_jar.notes;

## How it works
| Your requirement | Where it lives |
|---|---|
| One note for each day | `UNIQUE` on `note_date` in `schema.sql`; checks in `app.py` |
| Sticky note pop-up | `#writeDialog` in `index.html`; `jar.js` section 4 |
| Put in Jar | `jar.js` section 5 (save, then animate) |
| Jar fills little by little | `jar.js` section 2: slips are drawn bottom to top; `MAX_SLIPS` sets how many |
| Click jar to read | `jar.js` section 6 |

Request flow: browser -> `POST /api/notes` -> `app.py` validates -> `db.py` inserts -> MySQL.

## Files
    app.py        routes and validation
    db.py         all SQL
    config.py     settings
    schema.sql    table definition
    templates/    index.html
    static/       css, js, images cut from your mockups

## Limits
* Single user, no login. Run it on your own PC only; do not host it publicly like this.
* The year is painted into `background.jpg`, so a 2028 jar needs new artwork and `JAR_YEAR = 2028`.
* Designed for landscape screens. On a phone held upright it gets very small.
