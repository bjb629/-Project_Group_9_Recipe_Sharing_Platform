const currentUser = JSON.parse(
    localStorage.getItem("foodSwapCurrentUser") || "null"
);

const feed = document.getElementById("feed");

const recipes = JSON.parse(
    localStorage.getItem("foodSwapCommunityRecipes") || "[]"
);

const navAccount = document.getElementById("accountNav");

if (currentUser && navAccount) {
    navAccount.textContent = currentUser.username;
    navAccount.href = "profile.html";

    const logoutButton = document.createElement("button");
    logoutButton.textContent = "Log Out";
    logoutButton.className = "logout-btn";

    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("foodSwapCurrentUser");
        window.location.reload();
    });

    navAccount.parentElement.appendChild(logoutButton);
}

function esc(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    }[c]));
}

function avg(r) {
    const vals = Object.values(r.ratings || {});

    if (vals.length === 0) {
        return "No ratings yet";
    }

    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

function render() {
    feed.innerHTML = "";

    if (!recipes.length) {
        feed.innerHTML = '<div class="empty-feed">No community recipes yet. Log in and submit the first recipe to get started!</div>';
        return;
    }

    recipes.forEach((r, i) => {
        const own = currentUser && currentUser.username === r.author;
        const likes = r.favorites || [];
        const isFav = currentUser && likes.includes(currentUser.username);
        const rating = currentUser && r.ratings && r.ratings[currentUser.username];
        const comments = r.comments || [];

        const card = document.createElement("article");
        card.className = "post-card";

        card.innerHTML = `
            <div class="post-header">
                <div class="avatar">${esc((r.author || "?")[0].toUpperCase())}</div>
                <div>
                    <div class="post-username">${esc(r.author || "Food Swap cook")}</div>
                    <small>${esc(r.mealType || "")} · ${esc(r.difficulty || "")}</small>
                </div>
            </div>
        </div>

        ${r.photo ? `<img class="post-image" src="${r.photo}" alt="${esc(r.title)}">` : ''}

        <div class="post-content">
            <h2>${esc(r.title)}</h2>
            <p>${esc(r.description || r.caption || "")}</p>

            <div class="post-meta">
                ${esc(r.cookTime || "")} min ·
                ${esc(r.mealType || "")} ·
                ${esc(r.difficulty || "")} ·
                Community rating: ${avg(r) === "No ratings yet" ? "N/A" : `${avg(r)}/5`}
            </div>

            <div class="post-actions">
                ${currentUser ? `
                    <button class="favorite ${isFav ? 'saved' : ''}" data-action="favorite">
                        ${isFav ? '★ Saved' : '☆ Favorite'}
                    </button>

                    <label>
                        Rate:
                        <select data-action="rating">
                            <option value="">Select</option>
                            ${[1, 2, 3, 4, 5].map(n => `
                                <option ${rating == n ? 'selected' : ''} value="${n}">
                                    ${n} star${n > 1 ? 's' : ''}
                                </option>
                            `).join('')}
                        </select>
                    </label>
                ` : `
                    <a class="community-link" href="login.html">
                        No account detected. Did you want to Sign up?
                    </a>
                `}
            </div>

            ${own ? `
                <div class="photo-controls">
                    <p class="photo-owner-note">
                        Only you can add or change a photo on your recipe.
                    </p>
                    <input type="file" accept="image/*" data-action="photo">
                </div>
            ` : ''}

            <div class="recipe-info-grid">
                <div class="post-section">
                    <h3>Ingredients</h3>
                    <p>${esc(r.ingredients).replace(/\n/g, "<br>")}</p>
                </div>

                <div class="post-section">
                    <h3>Instructions</h3>
                    <p>${esc(r.instructions).replace(/\n/g, "<br>")}</p>
                </div>
            </div>

            <div class="post-section">
                <h3>Comments (${comments.length})</h3>

                <ul class="comment-list">
                    ${comments.map(c => `
                        <li>
                            <strong>${esc(c.username)}:</strong> ${esc(c.text)}
                        </li>
                    `).join('')}
                </ul>

                ${currentUser ? `
                    <form class="comment-form" data-action="comment">
                        <input placeholder="Add a comment..." maxlength="500" required>
                        <button class="community-link">Post</button>
                    </form>
                ` : `
                    <a href="login.html">No account detected. Did you want to Sign up?</a>
                `}
            </div>
        </div>
        `;

        feed.appendChild(card);

        card.querySelector('[data-action="favorite"]')
            ?.addEventListener('click', () => {
                r.favorites = r.favorites || [];

                const idx = r.favorites.indexOf(currentUser.username);

                idx >= 0
                    ? r.favorites.splice(idx, 1)
                    : r.favorites.push(currentUser.username);

                save();
            });

        card.querySelector('[data-action="rating"]')
            ?.addEventListener('change', e => {
                if (!e.target.value) return;

                r.ratings = r.ratings || {};
                r.ratings[currentUser.username] = Number(e.target.value);

                save();
            });

        card.querySelector('[data-action="photo"]')
            ?.addEventListener('change', e => {
                const file = e.target.files[0];

                if (!file) return;

                if (file.size > 2 * 1024 * 1024) {
                    alert('Please choose a photo under 2 MB.');
                    return;
                }

                const reader = new FileReader();

                reader.onload = () => {
                    r.photo = reader.result;
                    save();
                };

                reader.readAsDataURL(file);
            });

        card.querySelector('[data-action="comment"]')
            ?.addEventListener('submit', e => {
                e.preventDefault();

                const text = e.target.querySelector('input').value.trim();

                if (!text) return;

                r.comments = r.comments || [];
                r.comments.push({
                    username: currentUser.username,
                    text
                });

                save();
            });
    });
}

function save() {
    localStorage.setItem(
        "foodSwapCommunityRecipes",
        JSON.stringify(recipes)
    );

    render();
}

render();