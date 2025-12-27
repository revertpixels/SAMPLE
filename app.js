const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const session = require('express-session');
require('dotenv').config();

const User = require('./models/User');

const app = express();

// Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.log('❌ MongoDB Error:', err));

// Routes

// Home Page
app.get('/', async (req, res) => {
    const interestedUsers = await User.find({ isInterested: true });
    res.render('home', {
        user: req.session.user,
        interestedUsers: interestedUsers
    });
});

// Signup Page
app.get('/signup', (req, res) => {
    res.render('signup', { error: null });
});

// Signup Submit
app.post('/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.render('signup', { error: 'Email already registered!' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = new User({
            name,
            email,
            password: hashedPassword
        });
        await user.save();

        res.redirect('/login');
    } catch (error) {
        res.render('signup', { error: 'Something went wrong!' });
    }
});

// Login Page
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Login Submit
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.render('login', { error: 'User not found!' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('login', { error: 'Wrong password!' });
        }

        req.session.user = {
            id: user._id,
            name: user.name,
            email: user.email,
            isInterested: user.isInterested
        };

        res.redirect('/dashboard');
    } catch (error) {
        res.render('login', { error: 'Something went wrong!' });
    }
});

// Dashboard (protected)
app.get('/dashboard', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    const user = await User.findById(req.session.user.id);
    const interestedUsers = await User.find({ isInterested: true });

    res.render('dashboard', {
        user: user,
        interestedUsers: interestedUsers
    });
});

// Join Program
app.post('/join', async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    await User.findByIdAndUpdate(req.session.user.id, {
        isInterested: true,
        joinedAt: new Date()
    });

    req.session.user.isInterested = true;
    res.redirect('/dashboard');
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});