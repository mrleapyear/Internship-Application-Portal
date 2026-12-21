
const form = document.getElementById("applicationForm");
const message = document.getElementById("message");

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const resume = form.elements["resume"].files[0];

    // Check PDF file
    if (!resume || resume.type !== "application/pdf" ||
        !resume.name.toLowerCase().endsWith(".pdf")) {
        message.style.color = "red";
        message.textContent = "Please upload a PDF resume.";
        return;
    }

    // Check file size
    if (resume.size > 5 * 1024 * 1024) {
        message.style.color = "red";
        message.textContent = "Resume must be less than 5 MB.";
        return;
    }

    // Collect all form details
    const formData = new FormData(form);

    message.style.color = "#7957e8";
    message.textContent = "Submitting your application...";

    try {
        const response = await fetch(
            "http://localhost:5000/api/applications",
            {
                method: "POST",
                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Submission failed.");
        }

        message.style.color = "#008000";
message.style.fontWeight = "bold";
message.textContent =
    "✓ Application submitted successfully! Your Application ID: " +
    result.applicationId;

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message ||
            "Unable to connect to the server. Please try again.";
        console.error(error);
    }
});
