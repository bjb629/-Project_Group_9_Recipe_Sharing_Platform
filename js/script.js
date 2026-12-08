let recipes = [];

let currentCategory = "All";

async function loadRecipes() {
    try {
        const response = await fetch("/api/recipes");

        if (!response.ok) {
            throw new Error("Unable to load recipes.");
        }

        const allRecipes = await response.json();

        const isHomePage =
            window.location.pathname.endsWith("index.html") ||
            window.location.pathname === "/";

        if (isHomePage) {
            const popularTitles = [
                "Pancakes",
                "Fettuccine Alfredo",
                "Chocolate Chip Cookies",
                "Chicken Salad",
                "French Toast",
                "Chicken Burgers"
            ];

            recipes = allRecipes.filter(function(recipe) {
                return popularTitles.includes(recipe.title);
            });
        } else {
            recipes = allRecipes;
        }

        displayRecipes(recipes);
    } catch (error) {
        console.error(error);
    }
}

function displayRecipes(recipeList) {
    const recipeContainer =
        document.getElementById("recipeContainer");

  const searchMessage =
    document.getElementById("searchMessage");

const recipeCount =
    document.getElementById("recipeCount");

recipeContainer.innerHTML = "";

recipeCount.textContent = `Showing ${recipeList.length} recipe${recipeList.length === 1 ? "" : "s"}.`;

    if (recipeList.length === 0) {
        searchMessage.textContent = "No recipes found.";
        return;
    }

    searchMessage.textContent = "";

    recipeList.forEach(function(recipe) {
        const card = document.createElement("div");

        card.className = "recipe-card";

        card.innerHTML = `
            <a href="recipe-details.html?id=${recipe.id}">
                <img src="${recipe.image || 'images/default-recipe.jpg'}"
                    alt="${recipe.title}">
                <h3>${recipe.title}</h3>
            </a>
            <p>Rating: ${recipe.rating}/5</p>
        `;

        recipeContainer.appendChild(card);
    });
}

function searchRecipes() {
    filterRecipes();
}

function filterCategory(category) {
    currentCategory = category;

    updateCategoryButtons();

    filterRecipes();
}

function updateCategoryButtons() {
    document.querySelectorAll(".category-button").forEach(function(button) {
        const isActive = button.dataset.category === currentCategory;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", isActive);
    });
}

function filterRecipes() {
    const searchInput =
        document.getElementById("searchInput").value.toLowerCase().trim();

    const ingredient =
        document.getElementById("ingredientFilter").value.toLowerCase().trim();

    const cuisine =
        document.getElementById("cuisineFilter").value;

    const mealType =
        document.getElementById("mealTypeFilter").value;

    const dietary =
        document.getElementById("dietaryFilter").value;

    const difficulty =
        document.getElementById("difficultyFilter").value;

    const cookingTime =
        document.getElementById("cookingTimeFilter").value;

    const rating =
        document.getElementById("ratingFilter").value;

    const filteredRecipes = recipes.filter(function(recipe) {

        const matchesSearch =
            recipe.title.toLowerCase().includes(searchInput) ||
            recipe.ingredients.toLowerCase().includes(searchInput);

        const matchesIngredient =
            recipe.ingredients.toLowerCase().includes(ingredient);

        const matchesCuisine =
            cuisine === "" || recipe.cuisine === cuisine;

        const matchesMealType =
            (mealType === "" || recipe.mealType === mealType) &&
            (currentCategory === "All" ||
                recipe.mealType === currentCategory);

        const matchesDietary =
            dietary === "" ||
            recipe.dietary.includes(dietary);

        const matchesDifficulty =
            difficulty === "" || recipe.difficulty === difficulty;

        const matchesCookingTime =
            cookingTime === "" ||
            recipe.cookTime <= Number(cookingTime);

        const matchesRating =
            rating === "" || recipe.rating >= Number(rating);

        return matchesSearch &&
            matchesIngredient &&
            matchesCuisine &&
            matchesMealType &&
            matchesDietary &&
            matchesDifficulty &&
            matchesCookingTime &&
            matchesRating;
    });

    displayRecipes(filteredRecipes);
}

function updateSuggestions() {
    const searchInput =
        document.getElementById("searchInput").value.toLowerCase().trim();

    const suggestions =
        document.getElementById("recipeSuggestions");

    suggestions.innerHTML = "";

    if (searchInput === "") {
        return;
    }

    recipes.forEach(function(recipe) {
        if (recipe.title.toLowerCase().includes(searchInput)) {
            const option = document.createElement("option");

            option.value = recipe.title;

            suggestions.appendChild(option);
        }
    });
}

function clearFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("ingredientFilter").value = "";
    document.getElementById("cuisineFilter").value = "";
    document.getElementById("mealTypeFilter").value = "";
    document.getElementById("dietaryFilter").value = "";
    document.getElementById("difficultyFilter").value = "";
    document.getElementById("cookingTimeFilter").value = "";
    document.getElementById("ratingFilter").value = "";

    currentCategory = "All";

updateCategoryButtons();

filterRecipes();
}

document.getElementById("searchInput").addEventListener(
    "input",
    updateSuggestions
);

document.getElementById("searchInput").addEventListener(
    "keydown",
    function(event) {
        if (event.key === "Enter") {
            searchRecipes();
        }
    }
);

document.getElementById("ingredientFilter").addEventListener(
    "input",
    filterRecipes
);

document.querySelectorAll(".filter-group select").forEach(
    function(filter) {
        filter.addEventListener("change", filterRecipes);
    }
);

loadRecipes();