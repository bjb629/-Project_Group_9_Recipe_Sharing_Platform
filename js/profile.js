async function loadProfile() {
    try {
        const response = await fetch("/api/current-user");

        if (response.status === 401) {
            window.location.href = "account.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load profile.");
        }

        const user = await response.json();

        document.getElementById("profileUsername").textContent = user.username;

        const recipesResponse = await fetch("/api/my-recipes");

        if (!recipesResponse.ok) {
            throw new Error("Unable to load recipes.");
        }

        const recipes = await recipesResponse.json();
        const myRecipes = document.getElementById("myRecipes");

        myRecipes.replaceChildren();

        if (recipes.length === 0) {
            myRecipes.textContent = "You haven't submitted any recipes yet.";
        } else {
            recipes.forEach(recipe => {
                const link = document.createElement("a");
                link.href = `recipe-details.html?id=${recipe.id}`;
                link.textContent = recipe.title;

                const item = document.createElement("p");
                item.appendChild(link);
                myRecipes.appendChild(item);
            });
        }

        const ratingsResponse = await fetch("/api/my-ratings");

        if (!ratingsResponse.ok) {
            throw new Error("Unable to load ratings.");
        }

        const ratings = await ratingsResponse.json();
        const myRatings = document.getElementById("myRatings");

        myRatings.replaceChildren();

        if (ratings.length === 0) {
            myRatings.textContent = "No ratings received yet.";
        } else {
            ratings.forEach(recipe => {
                const item = document.createElement("p");

                if (recipe.review_count === 0) {
                    item.textContent = `${recipe.title}: No ratings yet`;
                } else {
                    item.textContent = `${recipe.title}: ${recipe.average_rating.toFixed(1)}/5 (${recipe.review_count} ratings)`;
                }

                myRatings.appendChild(item);
            });
        }

    } catch (error) {
        console.error(error);
        alert("Unable to load profile.");
    }
}

loadProfile();

document.getElementById("logoutButton").addEventListener("click", async function() {
    try {
        const response = await fetch("/api/logout", {
            method: "POST"
        });

        if (response.ok) {
            window.location.href = "account.html";
        } else {
            alert("Unable to log out.");
        }
    } catch (error) {
        alert("Unable to log out.");
    }
});


document.getElementById("collectionForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("collectionName").value.trim();

    try {
        const response = await fetch("/api/collections", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert("Collection created successfully!");
        document.getElementById("collectionForm").reset();

        loadCollections();

    } catch (error) {
        alert("Unable to create collection.");
    }
});

async function loadCollections() {
    try {
        const response = await fetch("/api/collections");

        if (!response.ok) {
            throw new Error("Unable to load collections.");
        }

        const collections = await response.json();
        const myCollections = document.getElementById("myCollections");

        myCollections.replaceChildren();

        if (collections.length === 0) {
            myCollections.textContent = "You haven't created any collections yet.";
        } else {
            for (const collection of collections) {
    const item = document.createElement("div");

    const heading = document.createElement("h3");
    heading.textContent = collection.name;
    item.appendChild(heading);

    const response = await fetch(`/api/collections/${collection.id}/recipes`);

    if (!response.ok) {
        throw new Error("Unable to load collection recipes.");
    }

    const recipes = await response.json();

    if (recipes.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No recipes in this collection yet.";
        item.appendChild(message);
    } else {
        recipes.forEach(recipe => {
            const link = document.createElement("a");
            link.href = `recipe-details.html?id=${recipe.id}`;
            link.textContent = recipe.title;

            const paragraph = document.createElement("p");
            paragraph.appendChild(link);
            item.appendChild(paragraph);
        });
    }

    myCollections.appendChild(item);
}
        }

    } catch (error) {
        console.error(error);
    }
}

loadCollections();