const express = require("express");
const bcrypt = require("bcrypt");
const session = require("express-session");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = 3000;
const db = new Database(path.join(__dirname, "database", "recipes.db"));
db.pragma("foreign_keys = ON");

app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || require("crypto").randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax"
    }
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/signup", async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== "string" || !username.trim() ||
        typeof password !== "string" || !password) {
        return res.status(400).json({
            message: "Username and password are required."
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "Password must be at least 8 characters and at most 72 bytes."
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        db.prepare(`
            INSERT INTO users (username, password_hash)
            VALUES (?, ?)
        `).run(username.trim(), passwordHash);

        res.status(201).json({
            message: "Account created successfully!"
        });
    } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                message: "Username already exists."
            });
        }

        res.status(500).json({
            message: "Unable to create account."
        });
    }
});

app.post("/api/login", async (req, res) => {
    const { username, password } = req.body;

    if (typeof username !== "string" || !username.trim() ||
        typeof password !== "string" || !password ||
        Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "Enter a valid username and password."
        });
    }

    try {
        const user = db.prepare(`
            SELECT * FROM users WHERE username = ?
        `).get(username.trim());

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({
                message: "Incorrect username or password."
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    message: "Unable to log in."
                });
            }

            req.session.userId = user.id;
            req.session.username = user.username;

            res.json({
                message: "Login successful!"
            });
        });
    } catch (error) {
        res.status(500).json({
            message: "Unable to log in."
        });
    }
});

app.get("/api/current-user", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    res.json({
        id: req.session.userId,
        username: req.session.username
    });
});

app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Unable to log out."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Logout successful!"
        });
    });
});

app.post("/api/collections", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const name = req.body.name;

    if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
            message: "Please enter a collection name."
        });
    }

    const result = db.prepare(`
        INSERT INTO collections (user_id, name)
        VALUES (?, ?)
    `).run(req.session.userId, name.trim());

    res.status(201).json({
        message: "Collection created successfully!",
        collectionId: result.lastInsertRowid
    });
});

app.get("/api/collections", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const collections = db.prepare(`
        SELECT id, name, created_at
        FROM collections
        WHERE user_id = ?
        ORDER BY created_at DESC
    `).all(req.session.userId);

    res.json(collections);
});

app.post("/api/collections/:id/recipes", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const collectionId = req.params.id;
    const recipeId = req.body.recipeId;

    const collection = db.prepare(`
        SELECT id FROM collections
        WHERE id = ? AND user_id = ?
    `).get(collectionId, req.session.userId);

    if (!collection) {
        return res.status(404).json({
            message: "Collection not found."
        });
    }

    const recipe = db.prepare(`
        SELECT id FROM recipes WHERE id = ?
    `).get(recipeId);

    if (!recipe) {
        return res.status(404).json({
            message: "Recipe not found."
        });
    }

    db.prepare(`
        INSERT OR IGNORE INTO collection_recipes
        (collection_id, recipe_id)
        VALUES (?, ?)
    `).run(collectionId, recipeId);

    res.json({
        message: "Recipe added to collection!"
    });
});

app.get("/api/collections/:id/recipes", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const collectionId = req.params.id;

    const collection = db.prepare(`
        SELECT id FROM collections
        WHERE id = ? AND user_id = ?
    `).get(collectionId, req.session.userId);

    if (!collection) {
        return res.status(404).json({
            message: "Collection not found."
        });
    }

    const recipes = db.prepare(`
        SELECT recipes.id, recipes.title, recipes.image, recipes.rating
        FROM collection_recipes
        JOIN recipes
        ON collection_recipes.recipe_id = recipes.id
        WHERE collection_recipes.collection_id = ?
    `).all(collectionId);

    res.json(recipes);
});

app.get("/api/users/:id", (req, res) => {
    const userId = req.params.id;

    const user = db.prepare(`
        SELECT id, username
        FROM users
        WHERE id = ?
    `).get(userId);

    if (!user) {
        return res.status(404).json({
            message: "User not found."
        });
    }

    const recipes = db.prepare(`
        SELECT id, title, image, rating
        FROM recipes
        WHERE user_id = ?
        ORDER BY created_at DESC
    `).all(userId);

    res.json({
        user,
        recipes
    });
});



app.get("/api/my-ratings", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const ratings = db.prepare(`
        SELECT recipes.id, recipes.title,
               AVG(recipe_ratings.rating) AS average_rating,
               COUNT(recipe_ratings.id) AS review_count
        FROM recipes
        LEFT JOIN recipe_ratings
        ON recipes.id = recipe_ratings.recipe_id
        WHERE recipes.user_id = ?
        GROUP BY recipes.id, recipes.title
    `).all(req.session.userId);

    res.json(ratings);
});


app.get("/api/my-recipes", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const recipes = db.prepare(`
        SELECT id, title, image, rating, meal_type, cuisine
        FROM recipes
        WHERE user_id = ?
        ORDER BY created_at DESC
    `).all(req.session.userId);

    res.json(recipes);
});


app.post("/api/recipes", (req, res) => {
    const recipe = req.body;

    if (!recipe.title || !recipe.ingredients || !recipe.instructions ||
    !recipe.cookTime || !recipe.difficulty || !recipe.mealType || !recipe.cuisine) {
        return res.status(400).json({
            message: "Please fill out all required fields."
        });
    }

    if (!Number.isInteger(recipe.cookTime) || recipe.cookTime <= 0) {
        return res.status(400).json({
            message: "Cooking time must be greater than 0."
        });
    }

    try {
    const saveRecipe = db.transaction(function() {
        const result = db.prepare(`
    INSERT INTO recipes (title, meal_type, cuisine, user_id)
    VALUES (?, ?, ?, ?)
`).run(recipe.title, recipe.mealType, recipe.cuisine, req.session.userId || null);

            const recipeId = result.lastInsertRowid;

            db.prepare(`
                INSERT INTO recipe_details
                (recipe_id, ingredients, instructions,
                cooking_time_minutes, difficulty)
                VALUES (?, ?, ?, ?, ?)
            `).run(
                recipeId,
                recipe.ingredients,
                recipe.instructions,
                recipe.cookTime,
                recipe.difficulty
            );

            if (Array.isArray(recipe.dietary)) {
                recipe.dietary.forEach(function(tag) {
                    db.prepare(`
                        INSERT OR IGNORE INTO dietary_tags (name)
                        VALUES (?)
                    `).run(tag);

                    const dietaryTag = db.prepare(`
                        SELECT id FROM dietary_tags WHERE name = ?
                    `).get(tag);

                    db.prepare(`
                        INSERT OR IGNORE INTO recipe_dietary_tags
                        (recipe_id, tag_id)
                        VALUES (?, ?)
                    `).run(recipeId, dietaryTag.id);
                });
            }

            return recipeId;
        });

        const recipeId = saveRecipe();

        res.status(201).json({
            message: "Recipe submitted successfully!",
            recipeId: recipeId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Unable to save recipe."
        });
    }
});

app.get("/api/recipes", (req, res) => {
    const recipes = db.prepare(`
        SELECT
            recipes.id,
            recipes.title,
            recipes.image,
            recipes.rating,
            recipes.meal_type AS mealType,
            COALESCE(recipes.cuisine, '') AS cuisine,
            recipe_details.ingredients,
            recipe_details.cooking_time_minutes AS cookTime,
            recipe_details.difficulty
        FROM recipes
        JOIN recipe_details
        ON recipes.id = recipe_details.recipe_id
    `).all();

    recipes.forEach(function(recipe) {
        recipe.dietary = db.prepare(`
            SELECT dietary_tags.name
            FROM recipe_dietary_tags
            JOIN dietary_tags
            ON recipe_dietary_tags.tag_id = dietary_tags.id
            WHERE recipe_dietary_tags.recipe_id = ?
        `).all(recipe.id).map(function(tag) {
            return tag.name;
        });
    });

    res.json(recipes);
});

// Get recipe details
app.get("/api/recipes/:id", (req, res) => {
    const recipeId = req.params.id;

    const recipe = db.prepare(`
    SELECT recipes.*, recipe_details.*, users.username AS author
    FROM recipes
    JOIN recipe_details
    ON recipes.id = recipe_details.recipe_id
    LEFT JOIN users
    ON recipes.user_id = users.id
    WHERE recipes.id = ?
`).get(recipeId);

    if (!recipe) {
        return res.status(404).json({
            message: "Recipe not found."
        });
    }

    res.json(recipe);
});



// Submit a recipe rating
app.post("/api/recipes/:id/ratings", (req, res) => {
    const recipeId = req.params.id;
    const rating = req.body.rating;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({
            message: "Rating must be between 1 and 5."
        });
    }

    const recipe = db.prepare(
        "SELECT id FROM recipes WHERE id = ?"
    ).get(recipeId);

    if (!recipe) {
        return res.status(404).json({
            message: "Recipe not found."
        });
    }

    db.prepare(
        "INSERT INTO recipe_ratings (recipe_id, rating) VALUES (?, ?)"
    ).run(recipeId, rating);

    db.prepare(`
        UPDATE recipes
        SET rating = (
            SELECT AVG(rating)
            FROM recipe_ratings
            WHERE recipe_id = ?
        )
        WHERE id = ?
    `).run(recipeId, recipeId);

    res.status(201).json({
        message: "Rating submitted successfully!"
    });
});


// Get recipe ratings
app.get("/api/recipes/:id/ratings", (req, res) => {
    const recipeId = req.params.id;

    const ratings = db.prepare(`
        SELECT AVG(rating) AS average_rating,
               COUNT(*) AS review_count
        FROM recipe_ratings
        WHERE recipe_id = ?
    `).get(recipeId);

    res.json(ratings);
});


app.get("/api/recipes/:id/comments", (req, res) => {
    const recipeId = req.params.id;

    const comments = db.prepare(`
        SELECT *
        FROM recipe_comments
        WHERE recipe_id = ?
        ORDER BY id ASC
    `).all(recipeId);

    res.json(comments);
});


app.post("/api/recipes/:id/comments", (req, res) => {
    const recipeId = req.params.id;
    const comment = req.body.comment;
    const parentId = req.body.parent_id || null;

    if (typeof comment !== "string" || !comment.trim()) {
        return res.status(400).json({
            message: "Please enter a comment."
        });
    }

    const recipe = db.prepare(
        "SELECT id FROM recipes WHERE id = ?"
    ).get(recipeId);

    if (!recipe) {
        return res.status(404).json({
            message: "Recipe not found."
        });
    }

    if (parentId !== null) {
        const parent = db.prepare(`
            SELECT id FROM recipe_comments
            WHERE id = ? AND recipe_id = ?
        `).get(parentId, recipeId);

        if (!parent) {
            return res.status(400).json({
                message: "Comment not found."
            });
        }
    }

    db.prepare(`
        INSERT INTO recipe_comments
        (recipe_id, parent_id, comment)
        VALUES (?, ?, ?)
    `).run(recipeId, parentId, comment.trim());

    res.status(201).json({
        message: "Comment posted successfully!"
    });
});


app.get("/api/favorites", (req, res) => {
    const favorites = db.prepare(`
        SELECT recipes.*
        FROM favorite_recipes
        JOIN recipes
        ON favorite_recipes.recipe_id = recipes.id
    `).all();

    res.json(favorites);
});


app.post("/api/favorites/:id", (req, res) => {
    const recipeId = req.params.id;

    const recipe = db.prepare(
        "SELECT id FROM recipes WHERE id = ?"
    ).get(recipeId);

    if (!recipe) {
        return res.status(404).json({
            message: "Recipe not found."
        });
    }

    db.prepare(`
        INSERT OR IGNORE INTO favorite_recipes (recipe_id)
        VALUES (?)
    `).run(recipeId);

    res.json({
        message: "Recipe saved to favorites!"
    });
});


app.delete("/api/favorites/:id", (req, res) => {
    const recipeId = req.params.id;

    db.prepare(`
        DELETE FROM favorite_recipes
        WHERE recipe_id = ?
    `).run(recipeId);

    res.json({
        message: "Recipe removed from favorites."
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
