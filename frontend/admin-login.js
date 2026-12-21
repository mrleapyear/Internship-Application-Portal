
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {
        const response = await fetch(
            "http://localhost:5000/api/admin/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        sessionStorage.setItem("adminToken", result.token);

        message.style.color = "green";
        message.textContent = "Login successful!";

        window.location.href = "admin-dashboard.html";

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message ||
            "Unable to connect to the server.";

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Login to Dashboard →";
    }
});
