const urlParams = new URLSearchParams(window.location.search);
const recipeId = urlParams.get("id");
let selectedRating = 0;


const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");
const recipeDetails = document.getElementById("recipeDetails");


async function loadRecipe() {

    if (!recipeId || !/^\d+$/.test(recipeId)) {
        loadingMessage.hidden = true;
        errorMessage.textContent = "Invalid recipe ID.";
        return;
    }

    try {

        const response = await fetch(`/api/recipes/${recipeId}`);

        if (!response.ok) {
            throw new Error("Recipe not found.");
        }

        const recipe = await response.json();

        document.getElementById("recipeTitle").textContent =
            recipe.title;

        await loadRatings();

        const recipeImage = document.getElementById("recipeImage");

        recipeImage.src = recipe.image;
        recipeImage.alt = recipe.title;

        document.getElementById("recipeMealType").textContent =
            recipe.meal_type || "Not specified";

        document.getElementById("recipeCookingTime").textContent =
            `${recipe.cooking_time_minutes} minutes`;

        document.getElementById("recipeDifficulty").textContent =
            recipe.difficulty;

        const ingredientList =
            document.getElementById("recipeIngredients");

        ingredientList.innerHTML = "";

        recipe.ingredients.split(",").forEach(function(ingredient) {

            const listItem = document.createElement("li");

            listItem.textContent = ingredient.trim();

            ingredientList.appendChild(listItem);

        });

        document.getElementById("recipeInstructions").textContent =
            recipe.instructions;

        loadingMessage.hidden = true;
        recipeDetails.hidden = false;

    } catch (error) {

        loadingMessage.hidden = true;
        errorMessage.textContent =
            "Unable to load recipe. Please try again.";

        console.error(error);

    }

}


async function loadRatings() {
    const response = await fetch(`/api/recipes/${recipeId}/ratings`);
    const ratings = await response.json();

    const average = ratings.average_rating || 0;

    document.getElementById("recipeRating").textContent =
        `Rating: ${average.toFixed(1)}/5 (${ratings.review_count} reviews)`;
}


const stars = document.querySelectorAll(".star");

stars.forEach(function(star) {
    star.addEventListener("click", function() {
        selectedRating = Number(star.dataset.rating);

        stars.forEach(function(s) {
            s.classList.toggle(
                "selected",
                Number(s.dataset.rating) <= selectedRating
            );
        });
    });
});


document.getElementById("submitRating").addEventListener("click", async function() {
    const ratingMessage = document.getElementById("ratingMessage");

    if (selectedRating === 0) {
        ratingMessage.textContent = "Please select a rating.";
        return;
    }

    try {
        const response = await fetch(`/api/recipes/${recipeId}/ratings`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                rating: selectedRating
            })
        });

        if (!response.ok) {
            throw new Error("Unable to submit rating.");
        }

        ratingMessage.textContent = "Rating submitted successfully!";

        selectedRating = 0;

        stars.forEach(function(star) {
            star.classList.remove("selected");
        });

        await loadRatings();
        await loadComments();

    } catch (error) {
        ratingMessage.textContent = "Unable to submit rating.";
    }
});


async function loadComments() {
    const response = await fetch(`/api/recipes/${recipeId}/comments`);
    const commentsList = document.getElementById("commentsList");

    if (!response.ok) {
        commentsList.textContent = "Unable to load comments.";
        return;
    }

    const comments = await response.json();

    commentsList.innerHTML = "";

    comments.filter(function(comment) {
        return comment.parent_id === null;
    }).forEach(function(comment) {
        displayComment(comment, comments, commentsList);
    });
}


function displayComment(comment, comments, container) {
    const commentDiv = document.createElement("div");
    commentDiv.className = "comment";

    const commentText = document.createElement("p");
    commentText.textContent = comment.comment;
    commentDiv.appendChild(commentText);

    const replyButton = document.createElement("button");
    replyButton.textContent = "Reply";
    replyButton.className = "reply-button";

    replyButton.addEventListener("click", function() {
        const reply = prompt("Enter your reply:");

        if (reply && reply.trim()) {
            postComment(reply, comment.id);
        }
    });

    commentDiv.appendChild(replyButton);

    const replies = document.createElement("div");
    replies.className = "replies";

    comments.filter(function(reply) {
        return reply.parent_id === comment.id;
    }).forEach(function(reply) {
        displayComment(reply, comments, replies);
    });

    commentDiv.appendChild(replies);
    container.appendChild(commentDiv);
}


async function postComment(comment, parentId = null) {
    const commentMessage = document.getElementById("commentMessage");

    try {
        const response = await fetch(`/api/recipes/${recipeId}/comments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                comment: comment,
                parent_id: parentId
            })
        });

        if (!response.ok) {
            throw new Error("Unable to post comment.");
        }

        commentMessage.textContent = "Comment posted successfully!";

        document.getElementById("commentInput").value = "";

        await loadComments();

    } catch (error) {
        commentMessage.textContent = "Unable to post comment.";
    }
}


document.getElementById("submitComment").addEventListener("click", function() {
    const comment = document.getElementById("commentInput").value;

    if (!comment.trim()) {
        document.getElementById("commentMessage").textContent =
            "Please enter a comment.";
        return;
    }

    postComment(comment);
});


document.getElementById("saveFavorite").addEventListener("click", async function() {
    const favoriteMessage = document.getElementById("favoriteMessage");

    try {
        const response = await fetch(`/api/favorites/${recipeId}`, {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error("Unable to save recipe.");
        }

        favoriteMessage.textContent = "Recipe saved to favorites!";

    } catch (error) {
        favoriteMessage.textContent = "Unable to save recipe.";
    }
});

loadRecipe();
