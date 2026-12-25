
const API_URL = "https://internship-application-portal-o8r3.onrender.com";
const token = sessionStorage.getItem("adminToken");

const applicationList = document.getElementById("applicationList");
const searchInput = document.getElementById("searchInput");
const domainFilter = document.getElementById("domainFilter");
const statusFilter = document.getElementById("statusFilter");
const startDate = document.getElementById("startDate");
const endDate = document.getElementById("endDate");

// Check admin login
if (!token) {
    window.location.href = "admin-login.html";
}

// Store all applications
let allApplications = [];

// Load applications from backend
async function loadApplications() {
    try {
        applicationList.textContent = "Loading applications...";

        const response = await fetch(
            `${API_URL}/api/admin/applications`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (response.status === 401) {
            sessionStorage.removeItem("adminToken");
            window.location.href = "admin-login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to load applications.");
        }

        allApplications = await response.json();

        updateCounts();
        displayApplications(allApplications);

    } catch (error) {
        applicationList.textContent =
            error.message + " Please check whether the backend server is running.";
    }
}

// Update dashboard counts
function updateCounts() {
    document.getElementById("totalCount").textContent =
        allApplications.length;

    document.getElementById("pendingCount").textContent =
        allApplications.filter(app => app.status === "Pending").length;

    document.getElementById("selectedCount").textContent =
        allApplications.filter(app => app.status === "Selected").length;

    document.getElementById("rejectedCount").textContent =
        allApplications.filter(app => app.status === "Rejected").length;
}

// Display applications
// Display student applications with status controls
function displayApplications(applications) {
    applicationList.innerHTML = "";

    if (applications.length === 0) {
        applicationList.textContent = "No applications found.";
        return;
    }

    applications.forEach(app => {
        const card = document.createElement("div");
        card.className = "application-card";

        const title = document.createElement("h3");
        title.textContent = app.fullName || "No name";

        const details = document.createElement("p");
        details.textContent = `Email: ${app.email || ""} | Mobile: ${app.mobile || ""}`;

        const college = document.createElement("p");
        college.textContent = `College: ${app.college || ""}`;

        const department = document.createElement("p");
        department.textContent = `Department: ${app.department || ""}`;

        const year = document.createElement("p");
        year.textContent = `Year: ${app.year || ""}`;

        const domain = document.createElement("p");
        domain.textContent = `Internship Domain: ${app.domain || ""}`;

        const duration = document.createElement("p");
        const applicationId = document.createElement("p");
applicationId.textContent =
    "Application ID: " + (app.applicationId || app._id);
        duration.textContent = `Duration: ${app.duration || ""}`;
    
// Application submission date
const date = document.createElement("p");

if (app.appliedAt) {
    date.textContent =
        "Application Submitted: " +
        new Date(app.appliedAt).toLocaleString("en-IN");
} else {
    date.textContent = "Application date not available";
}


        const statusLabel = document.createElement("label");
        statusLabel.textContent = "Application Status: ";

        const statusSelect = document.createElement("select");

        ["Pending", "Selected", "Rejected"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            statusSelect.appendChild(option);
        });

        statusSelect.value = app.status || "Pending";

        const remarksLabel = document.createElement("p");
        remarksLabel.textContent = "Admin Remarks:";

        const remarksInput = document.createElement("textarea");
        remarksInput.placeholder = "Enter remarks or rejection reason...";
        remarksInput.value = app.remarks || "";
        remarksInput.rows = 3;

        const saveButton = document.createElement("button");
        saveButton.textContent = "Save Changes";
        saveButton.className = "save-button";

        saveButton.addEventListener("click", async () => {
            await updateApplicationStatus(
                app._id,
                statusSelect.value,
                remarksInput.value,
                saveButton
            );
        });

        const resume = document.createElement("button");
resume.textContent = "Download Resume";
resume.className = "save-button";

resume.addEventListener("click", async () => {
    try {
        resume.disabled = true;
        resume.textContent = "Downloading...";

        const response = await fetch(
            `${API_URL}/api/admin/applications/${app._id}/resume`,
            {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to download resume.");
        }

        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = "Student_Resume.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(downloadUrl);

    } catch (error) {
        alert(error.message);
    } finally {
        resume.disabled = false;
        resume.textContent = "Download Resume";
    }
});


        card.append(
            title,
             applicationId,
            details,
            college,
            department,
            year,
            domain,
            duration,
            date,
            statusLabel,
            statusSelect,
            remarksLabel,
            remarksInput,
            saveButton,
            resume
        );

        applicationList.appendChild(card);
    });
}

// Save application status and remarks
async function updateApplicationStatus(id, status, remarks, button) {
    try {
        button.disabled = true;
        button.textContent = "Saving...";

        const response = await fetch(
            `${API_URL}/api/admin/applications/${id}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: status,
                    remarks: remarks
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to update status.");
        }

        alert("Application status updated successfully!");

        await loadApplications();

    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Save Changes";
    }
}
// Search and domain filter
// Search and filter applications
function filterApplications() {
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedDomain = domainFilter.value;
    const selectedStatus = statusFilter.value;
    const fromDate = startDate.value;
    const toDate = endDate.value;

    const filteredApplications = allApplications.filter(app => {

        const matchesSearch =
            (app.fullName || "").toLowerCase().includes(searchText) ||
            (app.email || "").toLowerCase().includes(searchText);

        const matchesDomain =
            !selectedDomain || app.domain === selectedDomain;

        const matchesStatus =
            !selectedStatus || app.status === selectedStatus;

        const applicationDate = app.appliedAt
            ? new Date(app.appliedAt)
            : null;

        const matchesStartDate =
            !fromDate || (
                applicationDate &&
                applicationDate >= new Date(fromDate + "T00:00:00")
            );

        const matchesEndDate =
            !toDate || (
                applicationDate &&
                applicationDate <= new Date(toDate + "T23:59:59.999")
            );

        return matchesSearch &&
            matchesDomain &&
            matchesStatus &&
            matchesStartDate &&
            matchesEndDate;
    });

    displayApplications(filteredApplications);
}

searchInput.addEventListener("input", filterApplications);
domainFilter.addEventListener("change", filterApplications);
statusFilter.addEventListener("change", filterApplications);
startDate.addEventListener("change", filterApplications);
endDate.addEventListener("change", filterApplications);

// Admin logout
document.getElementById("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("adminToken");
    window.location.href = "admin-login.html";
});

// Load dashboard
loadApplications();
