let accountMode = "login";

const tabsLogin = document.getElementById("showLogin");
const tabsSignup = document.getElementById("showSignup");
const form = document.getElementById("accountForm");
const msg = document.getElementById("accountMessage");

function setMode(mode) {
    accountMode = mode;

    tabsLogin.classList.toggle("active", mode === "login");
    tabsSignup.classList.toggle("active", mode === "signup");

    msg.textContent = "";
}

tabsLogin.onclick = () => setMode("login");
tabsSignup.onclick = () => setMode("signup");

if (new URLSearchParams(window.location.search).get("mode") === "signup") {
    setMode("signup");
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

        try {
        const endpoint = accountMode === "signup"
            ? "/api/signup"
            : "/api/login";

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            msg.textContent = data.message;
            return;
        }

        if (accountMode === "signup") {
            setMode("login");
            msg.textContent = "Account created! Please log in.";
            form.reset();
        } else {
            window.location.href = "profile.html";
        }
    } catch (error) {
        msg.textContent = "Unable to connect to the server.";
    }
});