const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = 3000;
const db = new Database(path.join(__dirname, "database", "recipes.db"));
db.pragma("foreign_keys = ON");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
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
            INSERT INTO recipes (title, meal_type, cuisine)
            VALUES (?, ?, ?)
        `).run(recipe.title, recipe.mealType, recipe.cuisine);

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
        SELECT recipes.*, recipe_details.*
        FROM recipes
        JOIN recipe_details
        ON recipes.id = recipe_details.recipe_id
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
