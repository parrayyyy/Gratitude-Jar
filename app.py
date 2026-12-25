"""Gratitude Jar - Flask backend.  Run:  python app.py"""
from datetime import date

import pymysql
from flask import Flask, jsonify, render_template, request

import config
import db

app = Flask(__name__)
COLORS = {"sage", "blue", "pink", "yellow"}


def to_json(row):
    return {"id": row["id"], "date": row["note_date"].isoformat(),
            "text": row["content"], "color": row["color"]}


def error(message, status=400):
    return jsonify(error=message), status


@app.get("/")
def home():
    return render_template("index.html", max_length=config.MAX_LENGTH)


@app.get("/api/notes")
def list_notes():
    year = config.JAR_YEAR
    return jsonify(
        year=year,
        days=(date(year + 1, 1, 1) - date(year, 1, 1)).days,  # 365 or 366
        today=date.today().isoformat(),
        demo=config.DEMO_MODE,
        notes=[to_json(r) for r in db.all_notes()],
    )


@app.post("/api/notes")
def create_note():
    # The browser is never trusted: every field is checked again here.
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Send the note as JSON.")

    text = str(data.get("text", "")).strip()
    color = data.get("color")
    if not text:
        return error("Write something before putting it in the jar.")
    if len(text) > config.MAX_LENGTH:
        return error(f"Keep it under {config.MAX_LENGTH} characters.")
    if not isinstance(color, str) or color not in COLORS:
        return error("Pick one of the four sticky notes.")
    try:
        note_date = date.fromisoformat(str(data.get("date", "")))
    except ValueError:
        return error("Pick a valid date.")
    if note_date.year != config.JAR_YEAR:
        return error(f"This jar only holds notes from {config.JAR_YEAR}.")
    if not config.DEMO_MODE and note_date > date.today():
        return error("That day has not happened yet.")

    try:
        note_id = db.add_note(note_date, text, color)
    except pymysql.err.IntegrityError:   # UNIQUE(note_date) rejected it
        return error("That day already has a note in the jar.", 409)

    return jsonify(id=note_id, date=note_date.isoformat(),
                   text=text, color=color), 201


@app.delete("/api/notes/<int:note_id>")
def remove_note(note_id):
    if not db.delete_note(note_id):
        return error("Note not found.", 404)
    return "", 204


@app.errorhandler(pymysql.err.OperationalError)
def database_down(exc):
    app.logger.error("Database error: %s", exc)
    return error("Cannot reach MySQL. Is it running in XAMPP?", 503)


if __name__ == "__main__":
    try:
        db.init_db()
    except pymysql.err.OperationalError as exc:
        raise SystemExit(f"Cannot connect to MySQL: {exc}\n"
                         "Start MySQL in the XAMPP Control Panel, or check config.py.")
    app.run(debug=False, port=5000)
