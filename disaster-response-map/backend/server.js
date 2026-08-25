// backend/server.js
require('dotenv').config(); // This line loads your .env file!
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose'); // Bring in Mongoose

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// --- 1. CONNECT TO MONGODB ---
// --- 1. CONNECT TO MONGODB ---
console.log("🕵️ Debug: Trying to connect with URI ->", process.env.MONGO_URI);

mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log("✅ Connected to MongoDB Cloud!"))
  .catch(err => console.error("❌ MongoDB connection error:", err.message));

// --- 2. DEFINE THE DATABASE SCHEMA ---
const incidentSchema = new mongoose.Schema({
  type: String,
  lat: Number,
  lng: Number,
  description: String,
  createdAt: { type: Date, default: Date.now }
});

const Incident = mongoose.model('Incident', incidentSchema);

// --- 3. UPDATED SOCKET.IO LOGIC ---
io.on('connection', async (socket) => {
  console.log('A user connected:', socket.id);
  
  // When a user connects, send all saved incidents from the database
  try {
    const incidents = await Incident.find();
    socket.emit('initialData', incidents);
  } catch (err) {
    console.error("Error fetching data:", err);
  }

  // Listen for new incidents, save them to the database, then broadcast
  socket.on('reportIncident', async (data) => {
    try {
      const newIncident = new Incident(data);
      await newIncident.save(); // Saves permanently to the cloud!
      io.emit('newIncident', newIncident);
    } catch (err) {
      console.error("Error saving incident:", err);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});