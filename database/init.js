const Database = require("better-sqlite3");
const path = require("path");
const express = require("express");
const bcrypt = require("bcrypt");
const session = require("express-session");

// Create or open the recipe database
const db = new Database(path.join(__dirname, "recipes.db"));

// Enable foreign key relationships
db.pragma("foreign_keys = ON");

// Users table
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// Main recipes table
db.exec(`
    CREATE TABLE IF NOT EXISTS recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        image TEXT,
        rating REAL DEFAULT 0,
        meal_type TEXT,
        cuisine TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Additional recipe information
    CREATE TABLE IF NOT EXISTS recipe_details (
        recipe_id INTEGER PRIMARY KEY,
        description TEXT,
        ingredients TEXT NOT NULL,
        instructions TEXT NOT NULL,
        cooking_time_minutes INTEGER,
        difficulty TEXT,
        FOREIGN KEY (recipe_id)
            REFERENCES recipes(id)
            ON DELETE CASCADE
    );

    -- Available dietary tags
    CREATE TABLE IF NOT EXISTS dietary_tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
    );

    -- Connect recipes with their dietary tags
    CREATE TABLE IF NOT EXISTS recipe_dietary_tags (
        recipe_id INTEGER,
        tag_id INTEGER,
        PRIMARY KEY (recipe_id, tag_id),
        FOREIGN KEY (recipe_id)
            REFERENCES recipes(id)
            ON DELETE CASCADE,
        FOREIGN KEY (tag_id)
            REFERENCES dietary_tags(id)
            ON DELETE CASCADE
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS recipe_ratings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recipe_id INTEGER NOT NULL,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        FOREIGN KEY (recipe_id)
            REFERENCES recipes(id)
            ON DELETE CASCADE
    );
`);


db.exec(`
    CREATE TABLE IF NOT EXISTS recipe_comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recipe_id INTEGER NOT NULL,
        parent_id INTEGER,
        comment TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (recipe_id)
            REFERENCES recipes(id)
            ON DELETE CASCADE,
        FOREIGN KEY (parent_id)
            REFERENCES recipe_comments(id)
            ON DELETE CASCADE
    );
`);


db.exec(`
    CREATE TABLE IF NOT EXISTS favorite_recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recipe_id INTEGER NOT NULL UNIQUE,
        FOREIGN KEY (recipe_id)
            REFERENCES recipes(id)
            ON DELETE CASCADE
    );
`);





db.exec(`
    CREATE INDEX IF NOT EXISTS idx_recipe_title
    ON recipes(title);
`);

console.log("Recipe database initialized successfully!");
console.log("Database tables created successfully.");


const recipeColumns = db.prepare("PRAGMA table_info(recipes)").all();

if (!recipeColumns.some(column => column.name === "user_id")) {
    db.exec(`
        ALTER TABLE recipes
        ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
    `);
}

db.exec(`
    CREATE TABLE IF NOT EXISTS collections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
`);


db.exec(`
    CREATE TABLE IF NOT EXISTS collection_recipes (
        collection_id INTEGER NOT NULL,
        recipe_id INTEGER NOT NULL,
        PRIMARY KEY (collection_id, recipe_id),
        FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
        FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
    );
`);

db.close();
