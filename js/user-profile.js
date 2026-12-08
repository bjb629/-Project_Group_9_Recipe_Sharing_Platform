async function loadUserProfile() {
    const userId = new URLSearchParams(window.location.search).get("id");
    const message = document.getElementById("profileMessage");

    if (!userId) {
        message.textContent = "User not found.";
        return;
    }

    try {
        const response = await fetch(`/api/users/${userId}`);

        if (!response.ok) {
            message.textContent = "Unable to load user profile.";
            return;
        }

        const data = await response.json();

        document.getElementById("publicUsername").textContent =
            data.user.username + "'s Profile";

        const publicRecipes = document.getElementById("publicRecipes");

        publicRecipes.replaceChildren();

        if (data.recipes.length === 0) {
            publicRecipes.textContent = "This user hasn't submitted any recipes yet.";
        } else {
            data.recipes.forEach(recipe => {
                const item = document.createElement("p");

                const link = document.createElement("a");
                link.href = `recipe-details.html?id=${recipe.id}`;
                link.textContent = recipe.title;

                item.appendChild(link);
                item.appendChild(document.createTextNode(
                    ` - Rating: ${Number(recipe.rating || 0).toFixed(1)}/5`
                ));

                publicRecipes.appendChild(item);
            });
        }

    } catch (error) {
        console.error(error);
        message.textContent = "Unable to load user profile.";
    }
}

loadUserProfile();