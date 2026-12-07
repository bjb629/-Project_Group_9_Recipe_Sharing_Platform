let accountMode = "login";

const tabsLogin = document.getElementById("showLogin")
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

form.addEventListener("submit", (e) => {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const accounts = JSON.parse(
        localStorage.getItem("foodSwapAccounts") || "{}"
    );

    if (accountMode === "signup") {
        if (accounts[username]) {
            msg.textContent = "Username already exists.";
            return;
        }

        accounts[username] = { password };

        localStorage.setItem(
            "foodSwapAccounts",
            JSON.stringify(accounts)
        );
    } else if (
        !accounts[username] ||
        accounts[username].password !== password
    ) {
        msg.textContent =
            "Incorrect username or password. If new, choose Create Account.";
        return;
    }

    localStorage.setItem(
        "foodSwapCurrentUser",
        JSON.stringify({ username })
    );

    window.location.href = "community.html";
});