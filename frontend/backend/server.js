
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

dotenv.config();
// Gmail email configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
// Reusable email sending function
async function sendEmail(to, subject, message) {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: to,
            subject: subject,
            text: message
        });

        console.log("Email sent successfully to:", to);

    } catch (error) {
        console.error("Email sending failed:", error.message);
    }
}

const app = express();

app.use(cors());
app.use(express.json());

// Create resume folder automatically
const uploadFolder = path.join(__dirname, "uploads", "resumes");
fs.mkdirSync(uploadFolder, { recursive: true });


// Resume upload settings
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadFolder);
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + "-" +
            Math.round(Math.random() * 1E9) + ".pdf";
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
        const isPdf =
            file.mimetype === "application/pdf" &&
            path.extname(file.originalname).toLowerCase() === ".pdf";

        if (isPdf) {
            cb(null, true);
        } else {
            cb(new Error("Only PDF resumes are allowed."));
        }
    }
});

// Application database structure

const applicationSchema = new mongoose.Schema({
    applicationId: { type: String },
    fullName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    mobile: { type: String, required: true },
    college: { type: String, required: true },
    department: { type: String, required: true },
    year: { type: String, required: true },
    domain: { type: String, required: true },
    duration: { type: String, required: true },
    resume: { type: String, required: true },
    status: {
        type: String,
        enum: ["Pending", "Selected", "Rejected"],
        default: "Pending"
    },
    remarks: { type: String, default: "" },
    appliedAt: { type: Date, default: Date.now }
});

// Unique index only for documents with a string applicationId.
// This avoids conflicts with your existing applications.
applicationSchema.index(
    { applicationId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            applicationId: { $type: "string" }
        }
    }
);

const Application = mongoose.model(
    "Application",
    applicationSchema
);

// Application ID counter
const counterSchema = new mongoose.Schema({
    name: { type: String, unique: true },
    sequence: { type: Number, default: 0 }
});

const ApplicationCounter = mongoose.model(
    "ApplicationCounter",
    counterSchema
);

// Admin database schema
const adminSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true
    }
});

const Admin = mongoose.model("Admin", adminSchema);

// Admin authentication middleware
function verifyAdmin(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        req.admin = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired login session."
        });
    }
}


// Test route
app.get("/", (req, res) => {
    res.send("Internship Portal Backend is Running!");
});
// Get all student applications (Admin only)
app.get("/api/admin/applications", verifyAdmin, async (req, res) => {
    try {
        const applications = await Application.find()
            .sort({ appliedAt: -1 });

        res.status(200).json(applications);

    } catch (error) {
        console.error("Error fetching applications:", error);

        res.status(500).json({
            message: "Unable to fetch applications."
        });
    }
});
// Update student application status (Admin only)
app.patch("/api/admin/applications/:id/status", verifyAdmin, async (req, res) => {
    try {
        const { status, remarks } = req.body;
        const allowedStatuses = ["Pending", "Selected", "Rejected"];

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid application ID."
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid application status."
            });
        }

        const application = await Application.findByIdAndUpdate(
            req.params.id,
            {
                status: status,
                remarks: remarks || ""
            },
            { new: true, runValidators: true }
        );

        if (!application) {
            return res.status(404).json({
                message: "Application not found."
            });
        }

if (status === "Selected") {
    await sendEmail(
        application.email,
        "InternConnect - Congratulations! You are Selected",
        `Dear ${application.fullName},

Congratulations!

Your internship application has been selected.

Internship Domain: ${application.domain}

We wish you all the best!

Regards,
InternConnect Team`
    );
}

else if (status === "Rejected") {
    await sendEmail(
        application.email,
        "InternConnect - Application Status Update",
        `Dear ${application.fullName},

We regret to inform you that your internship application has been rejected.

Reason: ${application.remarks || "No additional remarks provided."}

Thank you for applying to InternConnect.

Regards,
InternConnect Team`
    );
}


        res.status(200).json({
            message: "Application status updated successfully!",
            application: application
        });

    } catch (error) {
        console.error("Status update error:", error);

        res.status(500).json({
            message: "Unable to update application status."
        });
    }
});
// Secure resume download (Admin only)
app.get("/api/admin/applications/:id/resume", verifyAdmin, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid application ID."
            });
        }

        const application = await Application.findById(req.params.id);

        if (!application || !application.resume) {
            return res.status(404).json({
                message: "Resume not found."
            });
        }

        const fileName = path.basename(application.resume);
        const filePath = path.join(uploadFolder, fileName);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "Resume file does not exist."
            });
        }

        res.download(filePath, fileName);

    } catch (error) {
        console.error("Resume download error:", error);

        res.status(500).json({
            message: "Unable to download resume."
        });
    }
});



// Admin login API
app.post("/api/admin/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const admin = await Admin.findOne({
            email: email.toLowerCase()
        });

        if (!admin) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing.");
        }

        const token = jwt.sign(
            { id: admin._id, role: "admin" },
            process.env.JWT_SECRET,
            { expiresIn: "2h" }
        );

        res.json({
            message: "Login successful!",
            token: token
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Login failed."
        });
    }
});

// Submit student application



app.post(
    "/api/applications",
    upload.single("resume"),
    async (req, res) => {
        try {
            const {
                fullName, email, mobile, college,
                department, year, domain, duration
            } = req.body;

            if (
                !fullName || !email || !mobile ||
                !college || !department || !year ||
                !domain || !duration || !req.file
            ) {
                if (req.file) fs.unlinkSync(req.file.path);

                return res.status(400).json({
                    message: "Please complete all required fields."
                });
            }

            const emailValid =
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

            const mobileValid = /^[6-9][0-9]{9}$/.test(mobile);

            if (!emailValid || !mobileValid) {
                fs.unlinkSync(req.file.path);

                return res.status(400).json({
                    message: "Invalid email or mobile number."
                });
            }

            const counter = await ApplicationCounter.findOneAndUpdate(
                { name: "applicationId" },
                { $inc: { sequence: 1 } },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            );

            const customApplicationId =
                "YADHRONICS-" +
                String(counter.sequence).padStart(3, "0");

            const application = new Application({
                applicationId: customApplicationId,
                fullName,
                email,
                mobile,
                college,
                department,
                year,
                domain,
                duration,
                resume: req.file.filename
            });

            await application.save();

            // Send exactly ONE HTTP success response
            res.status(201).json({
                message: "Application submitted successfully!",
                applicationId: application.applicationId
            });

            // Send emails in the background
            sendEmail(
                application.email,
                "YADHRONICS - Application Submitted",
                `Dear ${application.fullName},

Your internship application has been submitted successfully!

Application ID: ${application.applicationId}
Domain: ${application.domain}
Status: Pending

Thank you for applying to YADHRONICS.

Regards,
YADHRONICS Team`
            ).catch(error => {
                console.error("Student email failed:", error);
            });

            sendEmail(
                process.env.ADMIN_EMAIL,
                "YADHRONICS - New Application Received",
                `A new internship application has been received.

Student Name: ${application.fullName}
Student Email: ${application.email}
Domain: ${application.domain}
Application ID: ${application.applicationId}`
            ).catch(error => {
                console.error("Admin email failed:", error);
            });

        } catch (error) {
            console.error("Application submission error:", error);

            if (!res.headersSent) {
                return res.status(500).json({
                    message: "Unable to submit application."
                });
            }
        }
    }
);


// Connect database and start server

// Connect database and start server
async function startServer() {
    try {
        const mongoUri = (
            process.env.MONGODB_URI ||
            process.env.MONGO_URI ||
            ""
        ).trim();

        if (!mongoUri) {
            throw new Error("MONGODB_URI or MONGO_URI is missing");
        }

        // Validate URI without exposing credentials
        let parsed;

        try {
            parsed = new URL(mongoUri);
        } catch {
            throw new Error("MongoDB URI is not a valid URL");
        }

        console.log("MongoDB URI diagnostic:", {
            protocol: parsed.protocol,
            hostname: parsed.hostname,
            usernamePresent: Boolean(parsed.username),
            passwordPresent: Boolean(parsed.password)
        });

        if (
            !["mongodb:", "mongodb+srv:"].includes(parsed.protocol) ||
            !parsed.hostname
        ) {
            throw new Error("MongoDB protocol or hostname is invalid");
        }

        await mongoose.connect(mongoUri);

        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Startup error:", error.message);
        process.exit(1);
    }
}

startServer();

