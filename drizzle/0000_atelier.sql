CREATE TABLE sessions (token TEXT PRIMARY KEY, role TEXT NOT NULL, fingerprint TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE works (id TEXT PRIMARY KEY, title TEXT NOT NULL, fragment TEXT NOT NULL, author TEXT NOT NULL, edited TEXT NOT NULL, revision INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE journal (id INTEGER PRIMARY KEY AUTOINCREMENT, work TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL, kind TEXT NOT NULL, fragment TEXT);
--> statement-breakpoint
CREATE INDEX journal_work ON journal(work,id);
