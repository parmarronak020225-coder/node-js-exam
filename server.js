const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Faculty = require("./models/Faculty");
const Attendance = require("./models/Attendance");
const auth = require("./middleware/auth");

dotenv.config();

const app = express();

app.use(express.json());

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Home Route
app.get("/", (req, res) => {
  res.send("Attendance API Running");
});


// =======================
// Register Faculty
// =======================

app.post("/api/faculty/register", async (req, res) => {
  try {
    const { name, email, password } =
      req.body;

    const facultyExists =
      await Faculty.findOne({ email });

    if (facultyExists) {
      return res.status(400).json({
        message: "Faculty already exists",
      });
    }

    const hashedPassword =
      await bcrypt.hash(password, 10);

    const faculty = await Faculty.create({
      name,
      email,
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Faculty Registered",
      faculty,
    });
  } catch (error) {
    res.status(500).json(error);
  }
});


// =======================
// Login Faculty
// =======================

app.post("/api/faculty/login", async (req, res) => {
  try {
    const { email, password } =
      req.body;

    const faculty =
      await Faculty.findOne({ email });

    if (!faculty) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    const isMatch =
      await bcrypt.compare(
        password,
        faculty.password
      );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid Credentials",
      });
    }

    const token = jwt.sign(
      {
        id: faculty._id,
        email: faculty.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    res.json({
      message: "Login Successful",
      token,
    });
  } catch (error) {
    res.status(500).json(error);
  }
});


// =======================
// Mark Attendance
// =======================

app.post(
  "/api/attendance/mark",
  auth,
  async (req, res) => {
    try {
      const {
        employeeId,
        employeeName,
        status,
      } = req.body;

      const attendance =
        await Attendance.create({
          facultyId: req.user.id,
          employeeId,
          employeeName,
          status,
          date: new Date(),
        });

      res.status(201).json({
        message: "Attendance Marked",
        attendance,
      });
    } catch (error) {
      res.status(500).json(error);
    }
  }
);


// =======================
// Get Today Attendance
// =======================

app.get(
  "/api/attendance/today",
  auth,
  async (req, res) => {
    try {
      const today = new Date();

      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);

      tomorrow.setDate(
        tomorrow.getDate() + 1
      );

      const attendance =
        await Attendance.find({
          date: {
            $gte: today,
            $lt: tomorrow,
          },
        });

      res.json(attendance);
    } catch (error) {
      res.status(500).json(error);
    }
  }
);


// =======================
// Date Filtering
// =======================

app.get(
  "/api/attendance",
  auth,
  async (req, res) => {
    try {
      const { date } = req.query;

      const selectedDate =
        new Date(date);

      selectedDate.setHours(
        0,
        0,
        0,
        0
      );

      const nextDate =
        new Date(selectedDate);

      nextDate.setDate(
        nextDate.getDate() + 1
      );

      const attendance =
        await Attendance.find({
          date: {
            $gte: selectedDate,
            $lt: nextDate,
          },
        });

      res.json(attendance);
    } catch (error) {
      res.status(500).json(error);
    }
  }
);


const PORT =
  process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Server Running On Port ${PORT}`
  );
});