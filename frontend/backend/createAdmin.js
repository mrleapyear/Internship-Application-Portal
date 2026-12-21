
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

dotenv.config();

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

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        if (!email || !password) {
            throw new Error("Admin email or password is missing in .env");
        }

        const existingAdmin = await Admin.findOne({ email });

        if (existingAdmin) {
            console.log("Admin account already exists!");
        } else {
            const hashedPassword = await bcrypt.hash(password, 10);

            await Admin.create({
                email,
                password: hashedPassword
            });

            console.log("Admin account created successfully!");
        }

    } catch (error) {
        console.error(error.message);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
