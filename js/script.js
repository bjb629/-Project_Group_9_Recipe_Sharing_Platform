const recipes = [
    {
        id: 1,
        title: "Pancakes",
        image: "images/pancakes.jpg",
        rating: 4.8,
        mealType: "Breakfast",
        cuisine: "American",
        cookTime: 20,
        difficulty: "Easy",
        dietary: ["Vegetarian"],
        ingredients: "eggs, milk, flour, sugar"
    },
    {
        id: 2,
        title: "Fettuccine Alfredo",
        image: "images/pasta.jpg",
        rating: 4.9,
        mealType: "Dinner",
        cuisine: "Italian",
        cookTime: 30,
        difficulty: "Medium",
        dietary: ["Vegetarian"],
        ingredients: "pasta, garlic, cream, cheese, salt, pepper"
    },
    {
        id: 3,
        title: "Chocolate Chip Cookies",
        image: "images/cookies.jpeg",
        rating: 4.7,
        mealType: "Dessert",
        cuisine: "American",
        cookTime: 25,
        difficulty: "Easy",
        dietary: ["Vegetarian"],
        ingredients: "chocolate chips, flour, eggs, sugar"
    },
    {
        id: 4,
        title: "Chicken Salad",
        image: "images/salad.jpg",
        rating: 4.6,
        mealType: "Lunch",
        cuisine: "American",
        cookTime: 15,
        difficulty: "Easy",
        dietary: ["Gluten-Free"],
        ingredients: "chicken, celery, mayonnaise, almonds"
    },
    {
        id: 5,
        title: "French Toast",
        image: "images/french-toast.jpg",
        rating: 4.8,
        mealType: "Breakfast",
        cuisine: "American",
        cookTime: 15,
        difficulty: "Easy",
        dietary: ["Vegetarian"],
        ingredients: "bread, eggs, milk, cinnamon"
    },
    {
        id: 6,
        title: "Chicken Burgers",
        image: "images/chicken-burger.jpg",
        rating: 4.5,
        mealType: "Dinner",
        cuisine: "American",
        cookTime: 35,
        difficulty: "Medium",
        dietary: [],
        ingredients: "buns, chicken, mayo, pickles, lettuce"
    }
];

let currentCategory = "All";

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
                <img src="${recipe.image}"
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

displayRecipes(recipes);