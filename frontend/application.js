
const API_BASE_URL =
    "https://internship-application-portal-o8r3.onrender.com";
const API_BASE_URL = "http://localhost:5000";
// For production, use your Render backend URL instead.

const form = document.getElementById("applicationForm");
const message = document.getElementById("message");
const submitButton = form.querySelector(".submit-btn");

if (form && message) {
    form.addEventListener("submit", async function (event) {
        event.preventDefault();
form.addEventListener("submit", async function (event) {
    event.preventDefault();

        const resume = form.elements["resume"]?.files[0];

        if (!resume || resume.type !== "application/pdf" ||
            !resume.name.toLowerCase().endsWith(".pdf")) {
            message.style.color = "red";
            message.textContent = "Please upload a PDF resume.";
            return;
        }

        if (resume.size > 5 * 1024 * 1024) {
            message.style.color = "red";
            message.textContent = "Resume must be less than 5 MB.";
            return;
        }

        const formData = new FormData(form);
        const submitButton = form.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        message.style.color = "#7957e8";
        message.textContent = "Submitting your application...";

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/applications`,
                {
                    method: "POST",
                    body: formData
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Application submission failed."
                );
            }

            message.style.color = "#008000";
            message.style.fontWeight = "bold";
            message.textContent =
                "✓ Application submitted successfully! Your Application ID: " +
                result.applicationId;

            form.reset();

        } catch (error) {
            console.error("Application error:", error);

            message.style.color = "red";
            message.textContent =
                error.message ||
                "Unable to connect to the server. Please try again.";

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}
    if (!resume || !resume.name.toLowerCase().endsWith(".pdf")) {
        message.style.color = "red";
        message.textContent = "Please upload a PDF resume.";
        return;
    }

    if (resume.size > 5 * 1024 * 1024) {
        message.style.color = "red";
        message.textContent = "Resume must be less than 5 MB.";
        return;
    }

    const formData = new FormData(form);

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    message.style.color = "#7957e8";
    message.textContent = "Submitting your application...";

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/applications`,
            {
                method: "POST",
                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Submission failed.");
        }

        message.style.color = "green";
        message.textContent =
            "✓ Application submitted successfully! Your Application ID: " +
            result.applicationId;

        form.reset();

    } catch (error) {
        console.error("Submission error:", error);

        message.style.color = "red";
        message.textContent = error.message ||
            "Unable to submit application. Please try again.";

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Application →";
    }
});
