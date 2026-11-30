const favoritesList = document.getElementById("favoritesList");
const favoritesMessage = document.getElementById("favoritesMessage");


async function loadFavorites() {
    try {
        const response = await fetch("/api/favorites");

        if (!response.ok) {
            throw new Error("Unable to load favorites.");
        }

        const favorites = await response.json();

        favoritesList.innerHTML = "";
        favoritesMessage.textContent = "";

        if (favorites.length === 0) {
            favoritesMessage.textContent = "You have no saved recipes yet.";
            return;
        }

        favorites.forEach(function(recipe) {
            const card = document.createElement("div");
            card.className = "favorite-card";

            const image = document.createElement("img");
            image.src = recipe.image;
            image.alt = recipe.title;

            const title = document.createElement("h2");
            title.textContent = recipe.title;

            const mealType = document.createElement("p");
            mealType.textContent = recipe.meal_type;

            const viewRecipe = document.createElement("a");
            viewRecipe.href = `recipe-details.html?id=${recipe.id}`;
            viewRecipe.textContent = "View Recipe";
            viewRecipe.className = "view-recipe";

            const removeButton = document.createElement("button");
            removeButton.textContent = "Remove Favorite";
            removeButton.className = "remove-favorite";

            removeButton.addEventListener("click", function() {
                removeFavorite(recipe.id);
            });

            card.appendChild(image);
            card.appendChild(title);
            card.appendChild(mealType);
            card.appendChild(viewRecipe);
            card.appendChild(removeButton);

            favoritesList.appendChild(card);
        });

    } catch (error) {
        favoritesMessage.textContent = "Unable to load favorites.";
    }
}


async function removeFavorite(recipeId) {
    try {
        const response = await fetch(`/api/favorites/${recipeId}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to remove favorite.");
        }

        await loadFavorites();

    } catch (error) {
        favoritesMessage.textContent = "Unable to remove favorite.";
    }
}

loadFavorites();