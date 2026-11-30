document.getElementById("recipeForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentUser = JSON.parse(localStorage.getItem("foodSwapCurrentUser") || "null");
    if (!currentUser) {
        alert("Please log in before submitting a recipe.");
        window.location.href = "login.html";
        return;
    }

    const title = document.getElementById("title").value.trim();
    const ingredients = document.getElementById("ingredients").value.trim();
    const instructions = document.getElementById("instructions").value.trim();
    const cookTime = document.getElementById("cookTime").value;
    const difficulty = document.getElementById("difficulty").value;
    const mealType = document.getElementById("mealType").value;

    const dietary = Array.from(document.querySelectorAll('input[name="dietary"]:checked')).map(function(checkbox) {
        return checkbox.value;
    });

    if (!title || !ingredients || !instructions || !cookTime || !difficulty || !mealType) {
        alert("Please fill out all required fields.");
        return;
    }

    if (Number(cookTime) <= 0) {
        alert("Cooking time must be greater than 0.");
        return;
    }

    const photoInput = document.getElementById("recipePhoto");
    const recipe = {
        id: Date.now(),
        author: currentUser.username,
        title,
        ingredients,
        instructions,
        cookTime: Number(cookTime),
        difficulty,
        mealType,
        dietary,
        photo: "",
        createdAt: new Date().toISOString(),
        comments: [],
        ratings: {},
        favorites: []
    };

    if (photoInput && photoInput.files && photoInput.files[0]) {
        recipe.photo = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(photoInput.files[0]);
        });
    }

    try {
        const response = await fetch("/api/recipes", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(recipe)
        });

        const data = await response.json();

        if (response.ok) {
            alert("Recipe submitted successfully!");
            const communityRecipes = JSON.parse(localStorage.getItem("foodSwapCommunityRecipes") || "[]");
            communityRecipes.unshift(recipe);
            localStorage.setItem("foodSwapCommunityRecipes", JSON.stringify(communityRecipes));
            document.getElementById("recipeForm").reset();
            window.location.href = "community.html";
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert("Error occured when submitting recipe");
    }
});