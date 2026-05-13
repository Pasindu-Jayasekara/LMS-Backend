# GCBT LMS - Backend API

This is the Node.js/Express backend for the GCBT Learning Management System. It serves as the core API, handling role-based authentication, database transactions, file uploads, and AI assistant integration.

## 🚀 Tech Stack
* **Runtime:** Node.js
* **Framework:** Express.js
* **Database:** MySQL
* **Authentication:** JSON Web Tokens (JWT) & bcrypt
* **File Handling:** Multer (for assignments, materials, and payment receipts)
* **AI Integration:** Google Gemini SDK (`@google/genai`)

## 📋 Prerequisites
Before running this project, ensure you have the following installed:
* Node.js (v16 or higher)
* MySQL Server (or XAMPP/WAMP)

## 🛠️ Installation & Setup

**1. Clone the repository and navigate to the backend folder:**
```bash
git clone <your-repository-url>
cd lms-backend

2. Install dependencies:
npm install

3. Environment Variables:
Create a .env file in the root of the backend directory and add the following keys. (Note: Replace the placeholder values with your actual local configuration).
      PORT=5000
      DB_HOST=localhost
      DB_USER=root
      DB_PASSWORD=your_mysql_password
      DB_NAME=lms_database
      JWT_SECRET=your_super_secret_jwt_key
      GEMINI_API_KEY=your_google_ai_studio_key

4. Database Setup:
Ensure your MySQL server is running. Create a database named lms_database and execute your SQL schema to generate the required tables: Student, Teacher, Course, StudentEnrollment, Assignment, Submission, Payment, and Message.

5. Start the Server:

# For development with auto-restart
npm run dev

# For standard execution
node server.js

The server will start on http://localhost:5000.

📁 Folder Structure & Architecture
This project utilizes a structured architecture to ensure scalability and separation of concerns.

Plaintext
/lms-backend
│
├── /config             # Database connection setup (db.js)
├── /controllers        # Business logic (e.g., adminUserController.js)
├── /routes             # API Endpoint definitions
│   ├── aiRoutes.js
│   ├── authRoutes.js
│   ├── messageRoutes.js
│   ├── paymentRoutes.js
│   └── ...
├── /uploads            # Stored files (Generated automatically)
│   ├── /materials      # Teacher course notes
│   ├── /receipts       # Student payment slips
│   └── /submissions    # Student assignment uploads
├── .env                # Environment variables
├── package.json        # Dependencies and scripts
└── server.js           # Main application entry point

🔌 Core Features & API Overview
Authentication (/api/auth): Secure login and registration for Admins, Teachers, and Students using bcrypt password hashing and JWT role-based tokens.

User Management (/api/admin/users): Full CRUD operations for managing system users, demonstrating strict MVC controller patterns.

Course & Enrollment (/api/courses, /api/student/courses): Handles course creation, teacher assignment, and the pending/active enrollment approval workflow.

Live Messaging (/api/messages): A two-way chronologically ordered communication system between students and their assigned teachers.

Assignments & Grading (/api/student/assignments): Tracks pending coursework and handles secure file uploads via Multer.

Payments (/api/payments): A manual receipt-upload workflow allowing students to pay monthly fees and admins to verify and approve transactions.

AI Assistant (/api/ai): Integrates the Gemini Flash model, utilizing hidden system prompts to act as a secure, context-aware educational tutor for students.
